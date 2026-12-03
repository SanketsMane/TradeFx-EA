import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, VpsStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CryptoService } from '../common/crypto/crypto.service';
import { AuditService } from '../common/audit/audit.service';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Actor } from '../common/scope';
import { ProvisionVpsDto, VpsStatusDto } from './dto/provision-vps.dto';

@Injectable()
export class VpsService {
  private readonly logger = new Logger(VpsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly mail: MailService,
    private readonly notifications: NotificationsService,
  ) {}

  private safeDecrypt(enc: string | null): string | null {
    if (!enc) return null;
    try {
      return this.crypto.decrypt(enc);
    } catch (e) {
      this.logger.error(`Failed to decrypt VPS credential: ${String(e)}`);
      return null;
    }
  }

  // -------------------------------------------------------------------------
  // Customer
  // -------------------------------------------------------------------------

  /** The customer's own VPS subscriptions (credentials revealed once ACTIVE). */
  async listForCustomer(actor: Actor) {
    const rows = await this.prisma.vpsService.findMany({
      where: { userId: actor.sub },
      orderBy: { createdAt: 'desc' },
      include: { order: { select: { reference: true, total: true, currency: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      plan: r.plan,
      planName: r.planName,
      cycle: r.cycle,
      status: r.status,
      dueBy: r.dueBy.toISOString(),
      host: r.status === VpsStatus.ACTIVE ? r.host : null,
      port: r.status === VpsStatus.ACTIVE ? r.port : null,
      username: r.status === VpsStatus.ACTIVE ? r.username : null,
      password: r.status === VpsStatus.ACTIVE ? this.safeDecrypt(r.passwordEnc) : null,
      notes: r.status === VpsStatus.ACTIVE ? r.notes : null,
      provisionedAt: r.provisionedAt ? r.provisionedAt.toISOString() : null,
      expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
      reference: r.order?.reference ?? null,
      amount: r.order ? new Prisma.Decimal(r.order.total).toFixed(2) : null,
      currency: r.order?.currency ?? 'USD',
    }));
  }

  // -------------------------------------------------------------------------
  // Admin
  // -------------------------------------------------------------------------

  /** Every VPS order, newest first; optionally filtered by status. */
  async listAdmin(status?: string) {
    const where: Prisma.VpsServiceWhereInput = {};
    if (status && status in VpsStatus) where.status = status as VpsStatus;
    const rows = await this.prisma.vpsService.findMany({
      where,
      orderBy: [{ status: 'asc' }, { dueBy: 'asc' }],
      include: {
        order: { select: { reference: true, total: true, currency: true } },
        user: { select: { email: true, fullName: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      plan: r.plan,
      planName: r.planName,
      cycle: r.cycle,
      status: r.status,
      dueBy: r.dueBy.toISOString(),
      overdue: r.status === VpsStatus.PENDING_SETUP && r.dueBy.getTime() < Date.now(),
      provisioned: r.provisionedAt != null,
      host: r.host,
      port: r.port,
      username: r.username,
      // Password is decrypted for admins so they can view/re-send it.
      password: this.safeDecrypt(r.passwordEnc),
      notes: r.notes,
      provisionedAt: r.provisionedAt ? r.provisionedAt.toISOString() : null,
      expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
      customer: r.user ? { email: r.user.email, name: r.user.fullName } : null,
      reference: r.order?.reference ?? null,
      amount: r.order ? new Prisma.Decimal(r.order.total).toFixed(2) : null,
      currency: r.order?.currency ?? 'USD',
    }));
  }

  /** Deliver the VPS login: store credentials (password encrypted), mark ACTIVE,
   * notify + email the customer. */
  async provision(id: string, dto: ProvisionVpsDto, actorId?: string) {
    const vps = await this.prisma.vpsService.findUnique({
      where: { id },
      include: { user: { select: { id: true, email: true } } },
    });
    if (!vps) throw new NotFoundException('VPS order not found');

    const updated = await this.prisma.vpsService.update({
      where: { id },
      data: {
        host: dto.host.trim(),
        port: dto.port,
        username: dto.username.trim(),
        passwordEnc: this.crypto.encrypt(dto.password),
        notes: dto.notes?.trim() || null,
        status: VpsStatus.ACTIVE,
        provisionedAt: vps.provisionedAt ?? new Date(),
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : vps.expiresAt,
      },
    });

    await this.audit.log({
      userId: actorId,
      action: 'VPS_PROVISIONED',
      entityType: 'VpsService',
      entityId: id,
      // Never log credentials.
      meta: { plan: vps.plan, host: dto.host, port: dto.port },
    });

    await this.notifications.createForUsers([vps.userId], {
      type: 'INFO',
      title: 'Your VPS is ready',
      body: `Your ${vps.planName} VPS is active. Open Forex VPS to see your login details.`,
      meta: { kind: 'vps_active', vpsId: id },
    });

    if (vps.user?.email) {
      void this.mail.sendVpsProvisioned(vps.user.email, {
        planName: vps.planName,
        host: dto.host.trim(),
        port: dto.port,
        username: dto.username.trim(),
        password: dto.password,
        notes: dto.notes?.trim() || null,
        expiresAt: updated.expiresAt ? updated.expiresAt.toISOString().slice(0, 10) : null,
      });
    }

    return { id, status: updated.status };
  }

  /** Change a VPS status (suspend / cancel / reactivate / expire). */
  async setStatus(id: string, dto: VpsStatusDto, actorId?: string) {
    const vps = await this.prisma.vpsService.findUnique({ where: { id } });
    if (!vps) throw new NotFoundException('VPS order not found');
    await this.prisma.vpsService.update({
      where: { id },
      data: { status: dto.status as VpsStatus },
    });
    await this.audit.log({
      userId: actorId,
      action: 'VPS_STATUS_CHANGED',
      entityType: 'VpsService',
      entityId: id,
      meta: { from: vps.status, to: dto.status },
    });
    return { id, status: dto.status };
  }
}

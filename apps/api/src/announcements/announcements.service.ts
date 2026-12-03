import { Injectable, NotFoundException } from '@nestjs/common';
import { AnnouncementLevel, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { CreateAnnouncementDto, UpdateAnnouncementDto } from './dto/announcement.dto';

@Injectable()
export class AnnouncementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Live banners: active and within their optional time window. Public read. */
  listActive() {
    const now = new Date();
    return this.prisma.announcement.findMany({
      where: {
        active: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, body: true, level: true, createdAt: true },
    });
  }

  /** Every announcement, for the admin console. */
  listAll() {
    return this.prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
      include: { createdBy: { select: { email: true, fullName: true } } },
    });
  }

  async create(dto: CreateAnnouncementDto, actorId?: string) {
    const row = await this.prisma.announcement.create({
      data: {
        title: dto.title.trim(),
        body: dto.body?.trim() || null,
        level: (dto.level as AnnouncementLevel) ?? AnnouncementLevel.INFO,
        active: dto.active ?? true,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
        createdById: actorId ?? null,
      },
    });
    await this.audit.log({
      userId: actorId,
      action: 'ANNOUNCEMENT_CREATED',
      entityType: 'Announcement',
      entityId: row.id,
      meta: { title: row.title, level: row.level },
    });
    return row;
  }

  async update(id: string, dto: UpdateAnnouncementDto, actorId?: string) {
    const existing = await this.prisma.announcement.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Announcement not found');

    const data: Prisma.AnnouncementUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.body !== undefined) data.body = dto.body?.trim() || null;
    if (dto.level !== undefined) data.level = dto.level as AnnouncementLevel;
    if (dto.active !== undefined) data.active = dto.active;
    if (dto.startsAt !== undefined) data.startsAt = dto.startsAt ? new Date(dto.startsAt) : null;
    if (dto.endsAt !== undefined) data.endsAt = dto.endsAt ? new Date(dto.endsAt) : null;

    const row = await this.prisma.announcement.update({ where: { id }, data });
    await this.audit.log({
      userId: actorId,
      action: 'ANNOUNCEMENT_UPDATED',
      entityType: 'Announcement',
      entityId: id,
      meta: { active: row.active, level: row.level },
    });
    return row;
  }

  async remove(id: string, actorId?: string) {
    const existing = await this.prisma.announcement.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Announcement not found');
    await this.prisma.announcement.delete({ where: { id } });
    await this.audit.log({
      userId: actorId,
      action: 'ANNOUNCEMENT_DELETED',
      entityType: 'Announcement',
      entityId: id,
    });
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { AGREEMENT_VERSION, AGREEMENT_TITLE, AGREEMENT_CLAUSES } from '../common/agreement';

@Injectable()
export class AgreementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Has this user accepted the CURRENT agreement version? (download gate) */
  async hasAccepted(userId: string): Promise<boolean> {
    const row = await this.prisma.agreementAcceptance.findUnique({
      where: { userId_version: { userId, version: AGREEMENT_VERSION } },
      select: { id: true },
    });
    return Boolean(row);
  }

  /** Current agreement text + whether the caller has accepted it. */
  async status(userId: string) {
    const row = await this.prisma.agreementAcceptance.findUnique({
      where: { userId_version: { userId, version: AGREEMENT_VERSION } },
      select: { acceptedAt: true },
    });
    return {
      version: AGREEMENT_VERSION,
      title: AGREEMENT_TITLE,
      clauses: AGREEMENT_CLAUSES,
      accepted: Boolean(row),
      acceptedAt: row?.acceptedAt ?? null,
    };
  }

  /** Record acceptance of the current version. Idempotent (keeps first timestamp). */
  async accept(userId: string, ip?: string, userAgent?: string) {
    const row = await this.prisma.agreementAcceptance.upsert({
      where: { userId_version: { userId, version: AGREEMENT_VERSION } },
      update: {}, // already accepted — never overwrite the original record
      create: {
        userId,
        version: AGREEMENT_VERSION,
        ip: ip ?? null,
        userAgent: userAgent ?? null,
      },
    });
    await this.audit.log({
      userId,
      action: 'AGREEMENT_ACCEPTED',
      entityType: 'AgreementAcceptance',
      entityId: row.id,
      meta: { version: AGREEMENT_VERSION },
    });
    return { accepted: true, version: AGREEMENT_VERSION, acceptedAt: row.acceptedAt };
  }

  /** Staff: every signed agreement, newest first. */
  listAll() {
    return this.prisma.agreementAcceptance.findMany({
      orderBy: { acceptedAt: 'desc' },
      select: {
        id: true,
        version: true,
        acceptedAt: true,
        ip: true,
        user: { select: { id: true, email: true, fullName: true } },
      },
    });
  }
}

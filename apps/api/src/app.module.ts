import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './common/audit/audit.module';
import { CryptoModule } from './common/crypto/crypto.module';
import { SettingsModule } from './settings/settings.module';
import { MailModule } from './mail/mail.module';
import { SmsModule } from './sms/sms.module';
import { CopierModule } from './copier/copier.module';
import { AuthModule } from './auth/auth.module';
import { AdminsModule } from './admins/admins.module';
import { AccountsModule } from './accounts/accounts.module';
import { CopiersModule } from './copiers/copiers.module';
import { MonitoringModule } from './monitoring/monitoring.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ReportsModule } from './reports/reports.module';
import { QuotesModule } from './quotes/quotes.module';
import { LicensesModule } from './licenses/licenses.module';
import { UsersModule } from './users/users.module';
import { BrokersModule } from './brokers/brokers.module';
import { PortalModule } from './portal/portal.module';
import { PricingModule } from './pricing/pricing.module';
import { CouponsModule } from './coupons/coupons.module';
import { OxapayModule } from './oxapay/oxapay.module';
import { CheckoutModule } from './checkout/checkout.module';
import { VpsModule } from './vps/vps.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { AgreementsModule } from './agreements/agreements.module';
import { ShowcaseModule } from './showcase/showcase.module';
import { HealthModule } from './health/health.module';
import { EaModule } from './ea/ea.module';
import { SeedModule } from './seed/seed.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { ImpersonationReadOnlyGuard } from './common/guards/impersonation.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Registered here too so the global JwtAuthGuard can resolve JwtService.
    JwtModule.register({}),
    // Global rate limiting: 300 req/min/IP by default (login is stricter, see controller).
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    PrismaModule,
    AuditModule,
    CryptoModule,
    SettingsModule,
    MailModule,
    SmsModule,
    CopierModule,
    AuthModule,
    AdminsModule,
    AccountsModule,
    CopiersModule,
    MonitoringModule,
    NotificationsModule,
    ReportsModule,
    QuotesModule,
    LicensesModule,
    UsersModule,
    BrokersModule,
    PortalModule,
    PricingModule,
    CouponsModule,
    OxapayModule,
    CheckoutModule,
    VpsModule,
    AnnouncementsModule,
    AgreementsModule,
    ShowcaseModule,
    HealthModule,
    EaModule,
    SeedModule,
  ],
  providers: [
    // Rate limit first, then authenticate, then authorize.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    // Read-only lock for admin "view as user" sessions. After the auth guards
    // so req.user (and its `imp` claim) is populated.
    { provide: APP_GUARD, useClass: ImpersonationReadOnlyGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}

import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express';
import { createReadStream } from 'node:fs';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPayload, CurrentUser } from '../common/decorators/current-user.decorator';
import { PortalService } from './portal.service';
import { LinkAccountDto } from './dto/link-account.dto';
import { ActivateEaDto } from './dto/activate-ea.dto';
import { StatementQueryDto } from './dto/statement-query.dto';

/**
 * Everything the customer portal calls. Customer-only by design: staff use
 * the admin dashboard, and every query here is scoped to the caller's own id,
 * so one client can never read another's licences, accounts or trades.
 */
@Roles(Role.CUSTOMER)
@Controller('portal')
export class PortalController {
  constructor(private readonly portal: PortalService) {}

  @Get('overview')
  overview(@CurrentUser() user: AuthPayload) {
    return this.portal.overview(user);
  }

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthPayload) {
    return this.portal.dashboard(user);
  }

  @Get('licenses')
  licenses(@CurrentUser() user: AuthPayload) {
    return this.portal.listLicenses(user);
  }

  @Get('licenses/:id')
  license(@Param('id') id: string, @CurrentUser() user: AuthPayload) {
    return this.portal.getLicense(id, user);
  }

  @Get('licenses/:id/files')
  files(@Param('id') id: string, @CurrentUser() user: AuthPayload) {
    return this.portal.licenseFiles(id, user);
  }

  @Get('licenses/:id/download/:filename')
  @Header('Cache-Control', 'no-store')
  async download(
    @Param('id') id: string,
    @Param('filename') filename: string,
    @CurrentUser() user: AuthPayload,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const file = await this.portal.licenseFilePath(id, filename, user);
    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${file.filename}"`,
      'Content-Length': String(file.size),
    });
    return new StreamableFile(createReadStream(file.absPath));
  }

  @Get('licenses/:id/performance')
  performance(@Param('id') id: string, @CurrentUser() user: AuthPayload) {
    return this.portal.performance(id, user);
  }

  @Get('licenses/:id/live')
  liveTrades(@Param('id') id: string, @CurrentUser() user: AuthPayload) {
    return this.portal.liveTrades(id, user);
  }

  @Get('licenses/:id/statement')
  statement(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Query() q: StatementQueryDto,
  ) {
    return this.portal.statement(id, user, q.limit ?? 100, q.offset ?? 0);
  }

  // --- Expert Advisor activation (self-installed, the real activation flow) ---

  @Get('activation')
  activationOverview(@CurrentUser() user: AuthPayload) {
    return this.portal.activationOverview(user);
  }

  @Post('activate')
  @HttpCode(HttpStatus.CREATED)
  activate(@Body() dto: ActivateEaDto, @CurrentUser() user: AuthPayload) {
    return this.portal.activateAccount(dto, user);
  }

  @Delete('activations/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeActivation(@Param('id') id: string, @CurrentUser() user: AuthPayload) {
    return this.portal.removeActivation(id, user);
  }

  // --- Legacy copier-model account linking (kept for any copier products) ---

  @Get('accounts')
  accounts(@CurrentUser() user: AuthPayload) {
    return this.portal.listAccounts(user);
  }

  @Post('accounts')
  @HttpCode(HttpStatus.CREATED)
  linkAccount(@Body() dto: LinkAccountDto, @CurrentUser() user: AuthPayload) {
    return this.portal.linkAccount(dto, user);
  }

  @Delete('accounts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  unlinkAccount(@Param('id') id: string, @CurrentUser() user: AuthPayload) {
    return this.portal.unlinkAccount(id, user);
  }

  // --- Invoices (customer's own; rendered/printed to PDF in the web app) ---

  @Get('invoices')
  invoices(@CurrentUser() user: AuthPayload) {
    return this.portal.listInvoices(user);
  }

  @Get('invoices/:id')
  invoice(@Param('id') id: string, @CurrentUser() user: AuthPayload) {
    return this.portal.getInvoice(id, user);
  }

  @Get('brokers')
  brokers() {
    return this.portal.listBrokers();
  }
}

import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPayload, CurrentUser } from '../common/decorators/current-user.decorator';
import { VpsService } from './vps.service';
import { ProvisionVpsDto, VpsStatusDto } from './dto/provision-vps.dto';

/** Customer's own Forex VPS subscriptions + their live status/credentials. */
@Roles(Role.CUSTOMER)
@Controller('portal/vps')
export class VpsPortalController {
  constructor(private readonly vps: VpsService) {}

  @Get()
  list(@CurrentUser() user: AuthPayload) {
    return this.vps.listForCustomer(user);
  }
}

/** Admin management: see VPS orders, deliver credentials, change status. */
@Roles(Role.ADMIN, Role.SUPER_ADMIN)
@Controller('vps')
export class VpsAdminController {
  constructor(private readonly vps: VpsService) {}

  @Get()
  list(@Query('status') status?: string) {
    return this.vps.listAdmin(status);
  }

  @Post(':id/provision')
  provision(
    @Param('id') id: string,
    @Body() dto: ProvisionVpsDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.vps.provision(id, dto, actorId);
  }

  @Patch(':id/status')
  setStatus(
    @Param('id') id: string,
    @Body() dto: VpsStatusDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.vps.setStatus(id, dto, actorId);
  }
}

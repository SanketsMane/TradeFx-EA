import { Controller, Get, Headers, Ip, Post } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPayload, CurrentUser } from '../common/decorators/current-user.decorator';
import { AgreementsService } from './agreements.service';

/**
 * Staff-only by default (the global RolesGuard denies CUSTOMER). The customer
 * routes opt in explicitly with @Roles(Role.CUSTOMER).
 */
@Controller('agreements')
export class AgreementsController {
  constructor(private readonly agreements: AgreementsService) {}

  /** Staff: all signed agreements. */
  @Get()
  listAll() {
    return this.agreements.listAll();
  }

  /** Customer: the current agreement text + whether they have accepted it. */
  @Roles(Role.CUSTOMER)
  @Get('me')
  me(@CurrentUser() user: AuthPayload) {
    return this.agreements.status(user.sub);
  }

  /** Customer: accept the current agreement version. */
  @Roles(Role.CUSTOMER)
  @Post('accept')
  accept(
    @CurrentUser() user: AuthPayload,
    @Ip() ip: string,
    @Headers('user-agent') ua?: string,
  ) {
    return this.agreements.accept(user.sub, ip, ua);
  }
}

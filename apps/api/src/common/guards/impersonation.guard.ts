import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthPayload } from '../decorators/current-user.decorator';
import { ALLOW_DURING_IMPERSONATION_KEY } from '../decorators/allow-during-impersonation.decorator';

/**
 * Makes an admin "view as user" session read-only.
 *
 * When the request carries an impersonation token (an `imp` claim), every
 * state-changing HTTP method is refused so the admin can look at exactly what
 * the customer sees but cannot act as them — no password change, no checkout,
 * no account edits. Safe (GET/HEAD/OPTIONS) methods pass, and a route may opt
 * out with @AllowDuringImpersonation() (only the exit and logout actions do).
 *
 * Runs after JwtAuthGuard so req.user is populated. A normal (non-impersonated)
 * session is never affected.
 */
@Injectable()
export class ImpersonationReadOnlyGuard implements CanActivate {
  private static readonly SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    if (ctx.getType() !== 'http') return true;

    const req = ctx
      .switchToHttp()
      .getRequest<{ method: string; user?: AuthPayload }>();

    // Only impersonation sessions are restricted.
    if (!req.user?.imp) return true;
    if (ImpersonationReadOnlyGuard.SAFE_METHODS.has(req.method)) return true;

    const allowed = this.reflector.getAllAndOverride<boolean>(
      ALLOW_DURING_IMPERSONATION_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );
    if (allowed) return true;

    throw new ForbiddenException(
      'This action is disabled while viewing a customer account. Exit the view to make changes.',
    );
  }
}

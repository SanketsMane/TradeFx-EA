import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from '@prisma/client';

/**
 * The admin behind an impersonation session. Present only on tokens issued by
 * the "view as user" flow; lets the UI show a banner and "exit" without a
 * re-login, and lets the read-only guard recognise an impersonated request.
 */
export interface Impersonator {
  id: string;
  email: string;
}

/** Shape of the JWT access-token payload attached to the request. */
export interface AuthPayload {
  sub: string;
  email: string;
  role: Role;
  /** Session id (present on tokens issued by the session-backed flow). */
  sid?: string;
  /** Set only while an admin is impersonating this user (read-only session). */
  imp?: Impersonator;
}

export const CurrentUser = createParamDecorator(
  (data: keyof AuthPayload | undefined, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthPayload }>();
    if (!req.user) return undefined;
    return data ? req.user[data] : req.user;
  },
);

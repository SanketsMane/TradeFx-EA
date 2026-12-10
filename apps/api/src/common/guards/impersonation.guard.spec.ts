import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ImpersonationReadOnlyGuard } from './impersonation.guard';
import { ALLOW_DURING_IMPERSONATION_KEY } from '../decorators/allow-during-impersonation.decorator';
import { AuthPayload } from '../decorators/current-user.decorator';

/**
 * The invariant these protect: an admin "view as user" session can read but
 * never write. A regression here would let an admin act as a customer (change
 * their password, check out, edit accounts) — the whole point of the feature
 * is that it cannot.
 */
function contextFor(method: string, user?: AuthPayload): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => ({ method, user }) }),
    getHandler: () => () => undefined,
    getClass: () => class {},
  } as unknown as ExecutionContext;
}

function reflectorWith(allowed: boolean): Reflector {
  return {
    getAllAndOverride: (key: string) =>
      key === ALLOW_DURING_IMPERSONATION_KEY ? allowed : undefined,
  } as unknown as Reflector;
}

const admin: AuthPayload = { sub: 'a1', email: 'a@b.com', role: Role.SUPER_ADMIN };
const impersonated: AuthPayload = {
  sub: 'c1',
  email: 'c@b.com',
  role: Role.CUSTOMER,
  imp: { id: 'a1', email: 'a@b.com' },
};

describe('ImpersonationReadOnlyGuard', () => {
  const guard = new ImpersonationReadOnlyGuard(reflectorWith(false));

  it('lets a normal (non-impersonated) session do anything', () => {
    for (const m of ['GET', 'POST', 'PATCH', 'DELETE']) {
      expect(guard.canActivate(contextFor(m, admin))).toBe(true);
    }
  });

  it('allows safe reads while impersonating', () => {
    for (const m of ['GET', 'HEAD', 'OPTIONS']) {
      expect(guard.canActivate(contextFor(m, impersonated))).toBe(true);
    }
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    'blocks %s while impersonating',
    (m) => {
      expect(() => guard.canActivate(contextFor(m, impersonated))).toThrow(ForbiddenException);
    },
  );

  it('allows a mutating route that opts out (exit / logout)', () => {
    const optOut = new ImpersonationReadOnlyGuard(reflectorWith(true));
    expect(optOut.canActivate(contextFor('POST', impersonated))).toBe(true);
  });

  it('ignores non-http contexts', () => {
    const ws = { getType: () => 'ws' } as unknown as ExecutionContext;
    expect(guard.canActivate(ws)).toBe(true);
  });
});

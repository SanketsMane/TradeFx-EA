import { SetMetadata } from '@nestjs/common';

export const ALLOW_DURING_IMPERSONATION_KEY = 'allowDuringImpersonation';

/**
 * Opt a mutating route out of the read-only impersonation lock. Only the exit
 * action and logout need this — everything else stays read-only while an admin
 * is viewing a customer account.
 */
export const AllowDuringImpersonation = () =>
  SetMetadata(ALLOW_DURING_IMPERSONATION_KEY, true);

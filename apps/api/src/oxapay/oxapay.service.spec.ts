import { createHmac } from 'node:crypto';
import { OxapayService } from './oxapay.service';

function withKey(merchantKey: string | null, enabled = true) {
  const settings = {
    isOxapayReady: () => enabled && !!merchantKey,
    getOxapayConfig: () => (merchantKey ? { merchantKey, enabled } : null),
  };
  return new OxapayService(settings as never);
}

describe('OxapayService.verifyWebhook (HMAC-SHA512)', () => {
  const key = 'MERCHANT-KEY-123';
  const body = '{"track_id":"777","status":"paid","type":"invoice"}';
  const good = createHmac('sha512', key).update(body, 'utf8').digest('hex');

  it('accepts a correct signature over the raw body', () => {
    expect(withKey(key).verifyWebhook(body, good)).toBe(true);
  });

  it('rejects a tampered body', () => {
    const tampered = body.replace('777', '888');
    expect(withKey(key).verifyWebhook(tampered, good)).toBe(false);
  });

  it('rejects a wrong signature', () => {
    expect(withKey(key).verifyWebhook(body, 'deadbeef')).toBe(false);
  });

  it('rejects a missing header', () => {
    expect(withKey(key).verifyWebhook(body, undefined)).toBe(false);
  });

  it('rejects when no merchant key is configured', () => {
    expect(withKey(null).verifyWebhook(body, good)).toBe(false);
  });
});

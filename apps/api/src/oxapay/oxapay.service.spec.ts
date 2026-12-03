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

describe('OxapayService.createInvoice (envelope handling)', () => {
  function svc() {
    const settings = {
      isOxapayReady: () => true,
      getOxapayConfig: () => ({
        merchantKey: 'MK',
        enabled: true,
        sandbox: false,
        feePaidByPayer: true,
      }),
    };
    return new OxapayService(settings as never);
  }

  const input = { amount: '1600.00', currency: 'USD', orderId: 'TFX-1' };

  afterEach(() => jest.restoreAllMocks());

  function mockFetch(payload: unknown, ok = true, httpStatus = 200) {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok,
      status: httpStatus,
      json: async () => payload,
    } as never);
  }

  it('treats a success envelope with error:{} as success (regression)', async () => {
    mockFetch({
      status: 200,
      message: 'Operation completed successfully!',
      error: {},
      data: { track_id: 'T123', payment_url: 'https://pay.oxapay.com/T123', expired_at: null },
    });
    const inv = await svc().createInvoice(input);
    expect(inv.trackId).toBe('T123');
    expect(inv.paymentUrl).toBe('https://pay.oxapay.com/T123');
  });

  it('throws when the envelope carries a non-empty error', async () => {
    mockFetch({ status: 400, message: 'Bad amount', error: { amount: 'invalid' } }, true, 200);
    await expect(svc().createInvoice(input)).rejects.toThrow(/Payment gateway error/);
  });

  it('throws on a non-OK HTTP response', async () => {
    mockFetch({ message: 'Unauthorized' }, false, 401);
    await expect(svc().createInvoice(input)).rejects.toThrow(/Payment gateway error/);
  });
});

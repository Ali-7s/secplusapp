import { AppCheckService } from './app-check.service';

/** Answers for reCAPTCHA without Google's script, with a made-up app so the real config does not matter. */
class TestAppCheck extends AppCheckService {
  readonly answer = jasmine.createSpy('recaptchaAnswer').and.resolveTo('recaptcha-answer');
  constructor(appId = '1:123:web:abc') {
    super();
    this.config = { projectId: 'test-project', apiKey: 'test-key', appId, recaptchaKey: 'test-site-key' };
  }
  protected override recaptchaAnswer(): Promise<string> { return this.answer(); }
}

describe('AppCheckService', () => {
  const KEY = 'sp-appcheck';
  let saved: string | null;
  let exchange: jasmine.Spy;
  let issued: number;

  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  beforeEach(() => {
    saved = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    issued = 0;
    exchange = spyOn(window, 'fetch').and.callFake(async () => reply({ token: `token-${++issued}`, ttl: '86400s' }));
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(2026, 11, 30, 12));
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    if (saved === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, saved);
  });

  it('stays off, loading nothing, without an app id', async () => {
    const appCheck = new TestAppCheck('');
    expect(await appCheck.token()).toBeNull();
    expect(appCheck.answer).not.toHaveBeenCalled();
    expect(exchange).not.toHaveBeenCalled();
  });

  it('trades one reCAPTCHA answer for a token and keeps it, across visits too', async () => {
    const appCheck = new TestAppCheck();
    const [a, b] = await Promise.all([appCheck.token(), appCheck.token()]);
    expect([a, b]).withContext('two requests at once share one exchange').toEqual(['token-1', 'token-1']);
    expect(await appCheck.token()).toBe('token-1');
    expect(exchange).toHaveBeenCalledTimes(1);
    const [url, init] = exchange.calls.first().args as [string, RequestInit];
    expect(url).toBe('https://content-firebaseappcheck.googleapis.com/v1/projects/test-project/apps/1:123:web:abc:exchangeRecaptchaEnterpriseToken?key=test-key');
    expect(JSON.parse(String(init.body))).toEqual({ recaptchaEnterpriseToken: 'recaptcha-answer' });

    const nextVisit = new TestAppCheck();
    expect(await nextVisit.token()).toBe('token-1');
    expect(nextVisit.answer).not.toHaveBeenCalled();
  });

  it('gets a new token shortly before the old one runs out, or after it was refused', async () => {
    const appCheck = new TestAppCheck();
    await appCheck.token();
    jasmine.clock().tick(23 * 3600_000 + 50 * 60_000);
    expect(await appCheck.token()).withContext('ten minutes left: still good').toBe('token-1');
    jasmine.clock().tick(6 * 60_000);
    expect(await appCheck.token()).withContext('four minutes left: renewed').toBe('token-2');
    appCheck.forget();
    expect(await appCheck.token()).toBe('token-3');
  });

  it('waits ten minutes after a failure before asking reCAPTCHA again', async () => {
    exchange.and.callFake(async () => reply({ error: { status: 'PERMISSION_DENIED' } }, 403));
    const appCheck = new TestAppCheck();
    expect(await appCheck.token()).toBeNull();
    jasmine.clock().tick(9 * 60_000);
    expect(await appCheck.token()).toBeNull();
    expect(appCheck.answer).toHaveBeenCalledTimes(1);
    jasmine.clock().tick(2 * 60_000);
    await appCheck.token();
    expect(appCheck.answer).toHaveBeenCalledTimes(2);
  });
});

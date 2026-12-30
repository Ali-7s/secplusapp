import { TestBed } from '@angular/core/testing';
import { AppCheckService } from './app-check.service';
import { ProgressService } from './progress.service';
import { SyncService } from './sync.service';

/** A stand-in for the one Firestore document, so no request leaves the test. */
interface Doc { fields: Record<string, unknown>; updateTime: string }

describe('SyncService data use', () => {
  const KEYS = ['sp-progress', 'sp-sync'];
  let saved: (string | null)[];
  /** `race`: another device saves just before this one's next save. */
  const cloud: { doc: Doc | null; saves: number; race: boolean } = { doc: null, saves: 0, race: false };
  /** Each request: its method, and "stamp" when it asked for the version stamp alone. */
  let calls: string[];
  /** The App Check header each request carried, or null. */
  let tokens: (string | null)[];
  /** What the App Check stand-in hands out: a token, or null when none can be had. */
  let appToken: string | null;
  let appCheck: { configured: boolean; token: jasmine.Spy; forget: jasmine.Spy };
  let sync: SyncService;
  let progress: ProgressService;

  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  beforeEach(() => {
    saved = KEYS.map(k => localStorage.getItem(k));
    KEYS.forEach(k => localStorage.removeItem(k));
    cloud.doc = null;
    cloud.saves = 0;
    cloud.race = false;
    calls = [];
    tokens = [];
    appToken = null;
    appCheck = { configured: true, token: jasmine.createSpy('token').and.callFake(async () => appToken), forget: jasmine.createSpy('forget') };
    TestBed.configureTestingModule({ providers: [{ provide: AppCheckService, useValue: appCheck }] });
    spyOn(window, 'fetch').and.callFake(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const stamp = url.searchParams.get('mask.fieldPaths') === 'v';
      const method = init?.method ?? 'GET';
      calls.push(stamp ? `${method} stamp` : method);
      tokens.push((init?.headers as Record<string, string> | undefined)?.['X-Firebase-AppCheck'] ?? null);
      const answer = (doc: Doc) => reply(stamp ? { updateTime: doc.updateTime, fields: { v: doc.fields['v'] } } : doc);
      if (method === 'GET') return cloud.doc ? answer(cloud.doc) : reply({ error: { status: 'NOT_FOUND' } }, 404);
      if (cloud.race && cloud.doc) {
        cloud.race = false;
        cloud.doc = { ...cloud.doc, updateTime: '2026-11-12T12:00:00.000000Z' };
      }
      const at = url.searchParams.get('currentDocument.updateTime');
      const mustBeNew = url.searchParams.get('currentDocument.exists') === 'false';
      if (mustBeNew ? cloud.doc : at !== cloud.doc?.updateTime) return reply({ error: { status: 'FAILED_PRECONDITION' } }, 400);
      cloud.doc = { fields: JSON.parse(String(init!.body)).fields, updateTime: `2026-11-12T10:00:0${++cloud.saves}.000000Z` };
      return answer(cloud.doc);
    });
    sync = TestBed.inject(SyncService);
    progress = TestBed.inject(ProgressService);
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    sync.turnOff();
    KEYS.forEach((k, i) => saved[i] === null ? localStorage.removeItem(k) : localStorage.setItem(k, saved[i]!));
  });

  it('downloads the synced copy only when another device has saved since the last sync', async () => {
    expect(sync.configured).toBeTrue();
    await sync.turnOn();
    expect(calls).withContext('first sync: look for a copy, then save one').toEqual(['GET', 'PATCH stamp']);
    expect(sync.state()).toBe('synced');

    calls = [];
    await sync.syncNow();
    expect(calls).withContext('nothing new anywhere: the stamp alone').toEqual(['GET stamp']);

    calls = [];
    progress.setExamDate('2026-12-15');
    TestBed.flushEffects();
    await sync.syncNow();
    expect(calls).withContext('a change here: the stamp, then a save').toEqual(['GET stamp', 'PATCH stamp']);

    calls = [];
    cloud.doc!.updateTime = '2026-11-12T11:00:00.000000Z';
    await sync.syncNow();
    expect(calls).withContext('another device saved: download the copy').toEqual(['GET stamp', 'GET']);
    expect(sync.state()).toBe('synced');

    calls = [];
    await sync.syncNow();
    expect(calls).withContext('and remember it').toEqual(['GET stamp']);
  });

  it('downloads the copy again when another device saves between the check and the save', async () => {
    await sync.turnOn();
    progress.setExamDate('2026-12-15');
    TestBed.flushEffects();
    calls = [];
    cloud.race = true;
    await sync.syncNow();
    expect(calls).toEqual(['GET stamp', 'PATCH stamp', 'GET stamp', 'GET', 'PATCH stamp']);
    expect(sync.state()).toBe('synced');
  });

  it('wipes this device only after its latest progress has been sent', async () => {
    // Stands in for the wipe, which would clear every saved key of the test browser.
    const wipe = spyOn(progress, 'forgetThisDevice');
    await sync.turnOn();
    progress.setExamDate('2026-12-15');
    TestBed.flushEffects();
    (window.fetch as jasmine.Spy).and.callFake(async () => { throw new TypeError('Failed to fetch'); });
    expect(await sync.turnOffAndForget()).withContext('offline: nothing is wiped').toBeFalse();
    expect(wipe).not.toHaveBeenCalled();
    expect(sync.code()).not.toBeNull();
  });

  it('wipes this device once everything is sent', async () => {
    const wipe = spyOn(progress, 'forgetThisDevice');
    await sync.turnOn();
    progress.setExamDate('2026-12-15');
    TestBed.flushEffects();
    calls = [];
    expect(await sync.turnOffAndForget()).toBeTrue();
    expect(calls).withContext('the change is sent before the wipe').toEqual(['GET stamp', 'PATCH stamp']);
    expect(wipe).toHaveBeenCalled();
    expect(sync.code()).toBeNull();
  });

  /** Waits for the sync under way, if any. */
  const settle = () => (sync as unknown as { current: Promise<void> | null }).current ?? Promise.resolve();

  it('saves at most once a minute while changes keep coming, and at once when the page is hidden', async () => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(2026, 11, 30, 12));
    await sync.turnOn();
    calls = [];
    progress.setExamDate('2026-12-15');
    TestBed.flushEffects();
    jasmine.clock().tick(3000);
    await settle();
    expect(calls).withContext('a change straight after a sync waits for the minute').toEqual([]);
    progress.setExamDate('2026-12-16');
    TestBed.flushEffects();
    jasmine.clock().tick(57_000);
    await settle();
    expect(calls).withContext('both changes go up as one save, and the minute check skips its turn').toEqual(['GET stamp', 'PATCH stamp']);

    calls = [];
    progress.setExamDate('2026-12-17');
    TestBed.flushEffects();
    spyOnProperty(document, 'visibilityState').and.returnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(calls).withContext('hidden: sent without waiting').toEqual(['GET stamp', 'PATCH stamp']);
    jasmine.clock().tick(60_000);
    await settle();
    expect(calls).withContext('and not sent again').toEqual(['GET stamp', 'PATCH stamp']);
  });

  it('sends the App Check token with every request', async () => {
    appToken = 'app-check-token';
    await sync.turnOn();
    progress.setExamDate('2026-12-15');
    TestBed.flushEffects();
    await sync.syncNow();
    expect(calls).toEqual(['GET', 'PATCH stamp', 'GET stamp', 'PATCH stamp']);
    expect(tokens).toEqual(calls.map(() => 'app-check-token'));
  });

  it('syncs without a token while none can be had', async () => {
    await sync.turnOn();
    expect(tokens).toEqual([null, null]);
    expect(sync.state()).toBe('synced');
  });

  it('drops a refused token, and explains a refusal when the browser could not be checked', async () => {
    (window.fetch as jasmine.Spy).and.callFake(async () => reply({ error: { status: 'PERMISSION_DENIED' } }, 403));
    appToken = 'revoked-token';
    await sync.turnOn();
    expect(appCheck.forget).toHaveBeenCalled();
    expect(sync.state()).toBe('error');

    appToken = null;
    await sync.syncNow();
    expect(sync.error()).toContain('reCAPTCHA');
  });
});

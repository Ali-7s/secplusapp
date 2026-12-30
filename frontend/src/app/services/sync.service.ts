import { DestroyRef, Injectable, effect, inject, signal, untracked } from '@angular/core';
import { AppCheckService } from './app-check.service';
import { ProgressService } from './progress.service';
import { SYNC_CONFIG } from '../sync-config';
import {
  Sealed, SyncKeys, SyncPayload, deriveSyncKeys, formatSyncCode, mergeSynced, newSyncCode, normalizeSyncCode, seal,
  stableStringify, unseal,
} from '../utils/sync';

/** This device's sync code. Removed when sync is turned off here. */
const SYNC_KEY = 'sp-sync';
/** Wait at least this long after a change before sending, so a burst of answers goes up as one save. */
const SEND_DELAY = 3000;
/**
 * While changes keep coming, save at most this often. Every save is one Firestore write, and the free plan allows
 * 20,000 a day for everyone, so a save after each answer would run out at about 50 hours of study a day. Changes not
 * yet sent go up at once when the page is hidden (another tab, another app, the screen locks), before a switch to
 * another device.
 */
const SEND_EVERY = 60_000;
/** How often to look for changes made on other devices while the page is open and visible. */
const CHECK_EVERY = 60_000;

export type SyncState = 'off' | 'syncing' | 'synced' | 'offline' | 'error';

/** A copy fetched from the cloud, with the version stamp used to avoid overwriting a newer one. */
interface Remote { payload: SyncPayload; updateTime: string }

class SyncError extends Error {}

/**
 * Keeps progress the same on every device that has the sync code. Each device works from its own localStorage as
 * before; this service sends an encrypted copy to Firestore after changes and takes in changes from other devices
 * when the page opens, comes back into view, reconnects, and every minute while it is open.
 *
 * Every save first fetches the cloud copy, combines it with this device's (see mergeSynced) and writes only if
 * the cloud copy has not changed in the meantime, so two devices saving at once never lose each other's work.
 * To use little data, each check first asks only for the copy's version stamp, and downloads the copy itself only
 * when another device has saved since this one last synced.
 */
@Injectable({ providedIn: 'root' })
export class SyncService {
  private progress = inject(ProgressService);
  private appCheck = inject(AppCheckService);

  readonly state = signal<SyncState>('off');
  readonly lastSynced = signal<number | null>(null);
  readonly error = signal<string | null>(null);
  /** The code formatted for display ("K7P2-9XMA-QR4T"), or null when sync is off. */
  readonly code = signal<string | null>(null);

  private keys: SyncKeys | null = null;
  /** The sync under way, if any, so a caller can wait for it to finish. */
  private current: Promise<void> | null = null;
  private again = false;
  /** This device's change count (ProgressService.changes) that the last finished sync sent, or -1 before one has. */
  private sentChanges = -1;
  private sendTimer?: ReturnType<typeof setTimeout>;
  private checkTimer?: ReturnType<typeof setInterval>;
  /** When the last sync started, so saves and checks keep their distance. */
  private lastRun = 0;
  /** The cloud copy as of the last sync, so a check that finds the same version stamp needs no download. */
  private known: Remote | null = null;

  constructor() {
    // Any change on this device schedules a send.
    effect(() => {
      this.progress.changes();
      untracked(() => this.scheduleSend());
    });
    const saved = this.readCode();
    if (saved) void this.start(saved);
    // Another tab turned sync on or off, or forgot this device: follow it, so this tab neither keeps syncing nor
    // brings forgotten progress back down from the cloud.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== SYNC_KEY && e.key !== null) return;
      const code = this.readCode();
      if (!code) { if (this.code()) this.stop(); }
      else if (formatSyncCode(code) !== this.code()) void this.start(code);
    };
    window.addEventListener('storage', onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
  }

  get configured(): boolean { return !!SYNC_CONFIG.apiKey && !!SYNC_CONFIG.projectId; }

  /** Sync requests are checked with reCAPTCHA (App Check), which the sync card has to say. */
  get usesRecaptcha(): boolean { return this.configured && this.appCheck.configured; }

  // ── Turning sync on and off ───────────────────────────────────────────

  /** Starts syncing with a new code, uploading this device's progress. Returns the code to show. */
  async turnOn(): Promise<string> {
    const code = newSyncCode();
    await this.start(code);
    return formatSyncCode(code);
  }

  /**
   * Joins an existing code typed on this device. This device's progress, if any, is combined with the cloud copy.
   * Returns an error message, or null when it worked.
   */
  async connect(input: string): Promise<string | null> {
    const code = normalizeSyncCode(input);
    if (!code) return 'That is not a sync code. It has 12 letters and numbers, like K7P2-9XMA-QR4T.';
    try {
      const keys = await deriveSyncKeys(code);
      const remote = await this.fetch(keys);
      if (!remote) return 'No progress was found for that code. Check it for typos.';
    } catch (e) {
      return e instanceof SyncError ? e.message : 'Could not reach the sync service. Check your connection and try again.';
    }
    await this.start(code);
    return this.state() === 'error' ? this.error() : null;
  }

  /** Stops syncing on this device. Progress stays here and in the cloud. */
  turnOff() {
    this.stop();
    try { localStorage.removeItem(SYNC_KEY); } catch { /* storage unavailable */ }
  }

  /**
   * Stops syncing and wipes this device's copy, for leaving a borrowed computer clean. The cloud copy is kept.
   * Everything made here is sent first; if that cannot be confirmed (offline, an error), nothing is wiped and the
   * answer is false.
   */
  async turnOffAndForget(): Promise<boolean> {
    if (this.code()) {
      if (!this.keys) return false;
      await this.syncNow();
      if (!this.keys || this.state() !== 'synced' || this.sentChanges !== this.progress.changes()) return false;
    }
    this.stop();
    this.progress.forgetThisDevice();
    return true;
  }

  /** Runs a sync now instead of waiting for the next one, and waits for it (and any sync under way) to finish. */
  async syncNow() {
    this.cancelSend();
    await this.run();
  }

  // ── The sync loop ─────────────────────────────────────────────────────

  private async start(code: string) {
    this.stop();
    if (!this.configured) return;
    this.code.set(formatSyncCode(code));
    this.state.set('syncing');
    try { localStorage.setItem(SYNC_KEY, code); } catch { /* storage unavailable: sync lasts until the page closes */ }
    this.keys = await deriveSyncKeys(code);
    document.addEventListener('visibilitychange', this.onVisible);
    window.addEventListener('online', this.onVisible);
    // A sync in the last minute, or a save about to go, checks too, so the timer skips its turn.
    this.checkTimer = setInterval(() => {
      if (document.visibilityState !== 'visible' || this.sendTimer !== undefined) return;
      if (Date.now() - this.lastRun >= CHECK_EVERY - 5000) void this.run();
    }, CHECK_EVERY);
    await this.run();
  }

  private stop() {
    this.cancelSend();
    clearInterval(this.checkTimer);
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('online', this.onVisible);
    this.keys = null;
    this.known = null;
    this.sentChanges = -1;
    this.lastRun = 0;
    this.code.set(null);
    this.state.set('off');
    this.error.set(null);
    this.lastSynced.set(null);
  }

  /** Back in view: look for changes made elsewhere. Hidden: send what this device has not sent yet. */
  private onVisible = () => {
    if (document.visibilityState === 'visible') void this.run();
    else if (this.keys && this.sentChanges !== this.progress.changes()) { this.cancelSend(); void this.run(); }
  };

  /** A change here: send it a few seconds from now, or a minute after the last sync if that is later. */
  private scheduleSend() {
    if (!this.keys || this.sendTimer !== undefined) return;
    const wait = Math.max(SEND_DELAY, this.lastRun + SEND_EVERY - Date.now());
    this.sendTimer = setTimeout(() => { this.sendTimer = undefined; void this.run(); }, wait);
  }

  private cancelSend() {
    clearTimeout(this.sendTimer);
    this.sendTimer = undefined;
  }

  /** One sync at a time; a request during a sync runs another one straight after, and shares its finish. */
  private run(): Promise<void> {
    if (!this.keys) return Promise.resolve();
    if (this.current) { this.again = true; return this.current; }
    return (this.current = this.loop());
  }

  private async loop() {
    try {
      do {
        this.again = false;
        this.lastRun = Date.now();
        this.state.set('syncing');
        await this.syncOnce(this.keys!);
      } while (this.again && this.keys);
      if (this.keys) {
        this.state.set('synced');
        this.error.set(null);
        this.lastSynced.set(Date.now());
      }
    } catch (e) {
      if (!this.keys) return;
      const offline = e instanceof TypeError || !navigator.onLine;
      this.state.set(offline ? 'offline' : 'error');
      this.error.set(offline ? null : e instanceof SyncError ? e.message : 'Sync failed. It will try again shortly.');
    } finally {
      this.current = null;
    }
  }

  /** Fetch, combine, keep the result here, and send it if the cloud copy differs. Retries if another device saved first. */
  private async syncOnce(keys: SyncKeys) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await this.fetchIfChanged(keys);
      if (keys !== this.keys) return;
      const changes = this.progress.changes();
      const local = this.localPayload();
      const merged = remote ? mergeSynced(local, remote.payload) : local;
      const mergedText = stableStringify(merged);
      if (mergedText !== stableStringify(local)) this.applyLocal(merged);
      if (remote && mergedText === stableStringify(remote.payload)) { this.known = remote; this.sentChanges = changes; return; }
      const updateTime = await this.write(keys, merged, remote?.updateTime);
      if (updateTime) {
        if (keys === this.keys) { this.known = { payload: merged, updateTime }; this.sentChanges = changes; }
        return;
      }
    }
    throw new SyncError('Another device kept saving at the same moment. Sync will try again shortly.');
  }

  private localPayload(): SyncPayload {
    return { progress: this.progress.data() };
  }

  private applyLocal(payload: SyncPayload) {
    this.progress.replaceFromSync(payload.progress);
  }

  // ── Firestore (REST, so the app needs no Firebase library) ─────────────

  private url(keys: SyncKeys, params = ''): string {
    const { projectId, apiKey } = SYNC_CONFIG;
    return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/sync/${keys.id}?key=${apiKey}${params}`;
  }

  /** The cloud copy: the one kept from the last sync if its version stamp has not moved, else downloaded. */
  private async fetchIfChanged(keys: SyncKeys): Promise<Remote | null> {
    const known = this.known;
    if (!known) return this.fetch(keys);
    const res = await this.request(this.url(keys, '&mask.fieldPaths=v'), { cache: 'no-store' });
    if (res.status === 404) return null;
    if (!res.ok) throw await this.failure(res);
    const { updateTime } = await res.json() as { updateTime: string };
    return updateTime === known.updateTime ? known : this.fetch(keys);
  }

  private async fetch(keys: SyncKeys): Promise<Remote | null> {
    const res = await this.request(this.url(keys), { cache: 'no-store' });
    if (res.status === 404) return null;
    if (!res.ok) throw await this.failure(res);
    const doc = await res.json() as { updateTime: string; fields: Record<string, { stringValue?: string; booleanValue?: boolean }> };
    const sealed: Sealed = { iv: doc.fields['iv']?.stringValue ?? '', data: doc.fields['data']?.stringValue ?? '', z: !!doc.fields['z']?.booleanValue };
    try {
      return { payload: await unseal(keys, sealed), updateTime: doc.updateTime };
    } catch {
      throw new SyncError('The synced copy could not be unlocked with this code.');
    }
  }

  /**
   * Writes only if the cloud copy is still the one combined with. Returns the new copy's version stamp, or null when
   * another device saved first.
   */
  private async write(keys: SyncKeys, payload: SyncPayload, updateTime?: string): Promise<string | null> {
    const sealed = await seal(keys, payload);
    const precondition = updateTime
      ? `&currentDocument.updateTime=${encodeURIComponent(updateTime)}`
      : '&currentDocument.exists=false';
    // The reply carries only the version stamp (`mask`), not the copy just sent.
    const res = await this.request(this.url(keys, precondition + '&mask.fieldPaths=v'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: {
        v: { integerValue: '1' },
        iv: { stringValue: sealed.iv },
        data: { stringValue: sealed.data },
        z: { booleanValue: sealed.z },
      } }),
    });
    if (res.ok) return (await res.json() as { updateTime: string }).updateTime;
    if (res.status === 400 || res.status === 409) {
      const body = await res.clone().json().catch(() => null) as { error?: { status?: string } } | null;
      const status = body?.error?.status;
      if (status === 'FAILED_PRECONDITION' || status === 'ALREADY_EXISTS' || status === 'ABORTED') return null;
    }
    throw await this.failure(res);
  }

  /** A Firestore request with this site's App Check token, when there is one. */
  private async request(url: string, init: RequestInit): Promise<Response> {
    const token = await this.appCheck.token();
    const res = await fetch(url, token ? { ...init, headers: { ...init.headers as Record<string, string>, 'X-Firebase-AppCheck': token } } : init);
    if (res.status === 401 || res.status === 403) this.refusedWithoutToken = !token;
    // A refused token may have been revoked: the next request gets a new one.
    if ((res.status === 401 || res.status === 403) && token) this.appCheck.forget();
    return res;
  }

  /** The last refused request had no App Check token, so the browser could not be checked. */
  private refusedWithoutToken = false;

  private async failure(res: Response): Promise<SyncError> {
    if ((res.status === 401 || res.status === 403) && this.refusedWithoutToken && this.appCheck.configured) {
      return new SyncError('Sync could not check this browser with reCAPTCHA, so the sync service refused it. A content blocker may be stopping reCAPTCHA. Sync will try again later.');
    }
    if (res.status === 401 || res.status === 403) return new SyncError('The sync service refused the request. Its setup may not be finished yet.');
    if (res.status === 429) return new SyncError('The sync service is busy (its free daily limit may be used up). It will try again later.');
    return new SyncError(`The sync service had a problem (error ${res.status}). It will try again shortly.`);
  }

  private readCode(): string | null {
    try { return normalizeSyncCode(localStorage.getItem(SYNC_KEY) ?? ''); } catch { return null; }
  }
}

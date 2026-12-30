import { Injectable } from '@angular/core';
import { SYNC_CONFIG } from '../sync-config';

/** The App Check token kept between visits, so opening the site again needs no new reCAPTCHA check. */
const TOKEN_KEY = 'sp-appcheck';
/** Get a new token when the one held has less than this long left. */
const RENEW_BEFORE = 5 * 60_000;
/** After a failure while online (a blocked script, a refused exchange), wait this long before asking again. */
const RETRY_AFTER = 10 * 60_000;

interface Held { token: string; expires: number }

interface Recaptcha {
  enterprise: { ready(done: () => void): void; execute(key: string, options: { action: string }): Promise<string> };
}

/**
 * Proves to Firestore that a sync request comes from this site in a real browser (Firebase App Check), so a script
 * elsewhere cannot use up the free daily quota. It asks invisible reCAPTCHA for a score, trades the answer for an App
 * Check token over REST (no Firebase library) and keeps the token until shortly before it runs out.
 *
 * Google's script loads only when the first sync request needs a token, so people who never turn on sync never load
 * it. When no token can be had, the answer is null and sync sends its request without one.
 */
@Injectable({ providedIn: 'root' })
export class AppCheckService {
  /** Replaced in tests. */
  protected config: { projectId: string; apiKey: string; appId: string; recaptchaKey: string } = SYNC_CONFIG;
  private held: Held | null = this.read();
  private pending: Promise<string | null> | null = null;
  private failedAt = 0;
  private script: Promise<Recaptcha> | null = null;

  get configured(): boolean { return !!this.config.appId && !!this.config.recaptchaKey; }

  /** A token for the X-Firebase-AppCheck header, or null when App Check is off or no token can be had. */
  token(): Promise<string | null> {
    if (!this.configured) return Promise.resolve(null);
    const held = this.held, now = Date.now();
    if (held && held.expires - now > RENEW_BEFORE) return Promise.resolve(held.token);
    if (now - this.failedAt < RETRY_AFTER) return Promise.resolve(held && held.expires > now ? held.token : null);
    return this.pending ??= this.renew().finally(() => { this.pending = null; });
  }

  /** Drops the token held, after Firestore refused it, so the next request gets a new one. */
  forget() {
    this.held = null;
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
  }

  private async renew(): Promise<string | null> {
    try {
      const answer = await this.recaptchaAnswer();
      const { projectId, appId, apiKey } = this.config;
      const res = await fetch(
        `https://content-firebaseappcheck.googleapis.com/v1/projects/${projectId}/apps/${appId}:exchangeRecaptchaEnterpriseToken?key=${apiKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recaptchaEnterpriseToken: answer }) },
      );
      if (!res.ok) throw new Error(`App Check refused the exchange (${res.status})`);
      const { token, ttl } = await res.json() as { token?: string; ttl?: string };
      const seconds = parseFloat(ttl ?? '');
      if (!token || !(seconds > 0)) throw new Error('App Check sent no token');
      this.held = { token, expires: Date.now() + seconds * 1000 };
      try { localStorage.setItem(TOKEN_KEY, JSON.stringify(this.held)); } catch { /* storage unavailable */ }
      return token;
    } catch {
      // Offline is not a failure worth waiting out: the next request once back online tries again.
      if (navigator.onLine) this.failedAt = Date.now();
      return null;
    }
  }

  /** reCAPTCHA's answer for this page, which App Check scores. A separate method so tests need no Google script. */
  protected async recaptchaAnswer(): Promise<string> {
    // A script that failed to load is tried again next time.
    const recaptcha = await (this.script ??= this.loadScript().catch(e => { this.script = null; throw e; }));
    await new Promise<void>(done => recaptcha.enterprise.ready(done));
    return recaptcha.enterprise.execute(this.config.recaptchaKey, { action: 'fire_app_check' });
  }

  private loadScript(): Promise<Recaptcha> {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = `https://www.google.com/recaptcha/enterprise.js?render=${encodeURIComponent(this.config.recaptchaKey)}`;
      el.async = true;
      el.onload = () => {
        const recaptcha = (window as unknown as { grecaptcha?: Recaptcha }).grecaptcha;
        if (recaptcha?.enterprise) resolve(recaptcha); else reject(new Error('reCAPTCHA did not start'));
      };
      el.onerror = () => { el.remove(); reject(new Error('reCAPTCHA did not load')); };
      document.head.appendChild(el);
    });
  }

  private read(): Held | null {
    try {
      const held = JSON.parse(localStorage.getItem(TOKEN_KEY) ?? 'null') as Held | null;
      return held && typeof held.token === 'string' && typeof held.expires === 'number' ? held : null;
    } catch { return null; }
  }
}

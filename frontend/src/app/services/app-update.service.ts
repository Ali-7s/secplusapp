import { Injectable, inject, signal } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { coverIsOn } from '../components/cover/cover.component';

/** When the tab comes back into view, look for a new version if this long has passed since the last look. */
const CHECK_EVERY = 30 * 60_000;

/**
 * Moves to a new version of the site once the service worker has downloaded it, at a moment that interrupts
 * nothing: straight away if nothing has been tapped, typed or scrolled since the page opened or came back into
 * view, otherwise at the next page change. Never while the cover screen is up. Work is saved as it happens, so
 * the reload loses none of it.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private ready = false;
  private untouched = true;
  private checked = Date.now();
  private sw = inject(SwUpdate, { optional: true });
  /** A page this version does not know, to open as soon as a newer version is ready. */
  private wanted?: string;
  /** True while looking for a newer version because this one did not know a page. */
  readonly looking = signal(false);

  constructor() {
    const sw = this.sw;
    if (!sw?.isEnabled) return;
    const touched = () => (this.untouched = false);
    for (const type of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(type, touched, { capture: true, passive: true });

    sw.versionUpdates.subscribe(e => {
      if (e.type === 'VERSION_INSTALLATION_FAILED') this.looking.set(false);
      if (e.type !== 'VERSION_READY') return;
      this.ready = true;
      if (this.wanted && !coverIsOn()) this.open(this.wanted);
      else if (this.untouched) this.reload();
    });
    // Part of the saved copy is gone (the browser cleared it to free space): load the site afresh.
    sw.unrecoverable.subscribe(() => this.reload());
    inject(Router).events.subscribe(e => {
      if (!(e instanceof NavigationStart)) return;
      // Moving on from a dead end drops it: the newer version should not pull you back there later.
      this.wanted = undefined;
      this.looking.set(false);
      if (this.ready && !coverIsOn()) this.open(e.url);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      this.untouched = true;
      if (this.ready) this.reload();
      else if (Date.now() - this.checked >= CHECK_EVERY && navigator.onLine) {
        this.checked = Date.now();
        sw.checkForUpdate().catch(() => { /* the check failed (connection dropped): the next one will do */ });
      }
    });
  }

  /**
   * This version does not know the page at `url`. A new tab can be given the copy of the site the browser saved
   * earlier, which may be older than the link, so look for a newer version now and open `url` in it once it is
   * ready, whether or not the page has been touched: a dead end has nothing to interrupt.
   */
  lookForNewer(url: string) {
    const sw = this.sw;
    if (!sw?.isEnabled) return;
    this.wanted = url;
    if (this.ready) {
      if (!coverIsOn()) this.open(url);
      return;
    }
    this.looking.set(true);
    sw.checkForUpdate().then(
      found => { if (!found) this.looking.set(false); },
      () => this.looking.set(false),
    );
  }

  private reload() {
    if (!coverIsOn()) this.load();
  }

  /** Full page loads, which the newest version the service worker has then serves. Kept apart for the spec. */
  protected open(url: string) { location.assign(url); }
  protected load() { location.reload(); }
}

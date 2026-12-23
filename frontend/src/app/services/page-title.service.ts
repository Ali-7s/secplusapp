import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { coverIsOn } from '../components/cover/cover-state';

/** The tab title when no page has asked for its own. */
export const APP_TITLE = 'Security+ SY0-701';

/**
 * The browser tab's title. A page names itself here (a lesson shows "Lesson 4: The ports and protocols to know") and
 * hands the title back when it closes. While the Escape cover is up the tab keeps its cover title, and the cover puts
 * up the latest title asked for when it comes down.
 */
@Injectable({ providedIn: 'root' })
export class PageTitleService {
  private doc = inject(DOCUMENT);
  /** The title the app wants shown, or null if no page has set one yet. */
  private wanted: string | null = null;

  get current(): string | null { return this.wanted; }

  /** Shows `title` in the tab, or the app's name when it is empty. */
  set(title?: string | null) {
    this.wanted = title || APP_TITLE;
    if (!coverIsOn()) this.doc.title = this.wanted;
  }
}

import { Component, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavContent, MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { THEMES, ThemeService } from './services/theme.service';
import { CoverComponent } from './components/cover/cover.component';
import { SyncService } from './services/sync.service';
import { AppUpdateService } from './services/app-update.service';
import { BackToTopComponent } from './components/back-to-top/back-to-top.component';
import { entryKey, holdPosition, keyOf, savePosition, savedPosition, setRestoring } from './utils/scroll-memory';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, BackToTopComponent, CoverComponent,
    MatToolbarModule, MatButtonModule, MatIconModule, MatSidenavModule, MatListModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  theme = inject(ThemeService);
  readonly themes = THEMES;
  private content = viewChild(MatSidenavContent);

  constructor() {
    // Starts syncing on page load when this device has a sync code.
    inject(SyncService);
    // Moves to a new version of the site when one has downloaded.
    inject(AppUpdateService);
    // The page scrolls inside the side-nav content, not the window, so neither the browser nor the router keeps
    // its place. Back, Forward and a refresh return to where that page was scrolled to (scroll-memory.ts); any
    // other new page starts at the top, and a query change on the same page (a search box) keeps its place.
    let lastPath = '';
    let entry = '';
    let back: number | undefined;
    let first = true;
    const scroller = () => this.content()?.getElementRef().nativeElement as HTMLElement | undefined;
    inject(Router).events.pipe(filter(e => e instanceof NavigationStart || e instanceof NavigationEnd
      || e instanceof NavigationCancel || e instanceof NavigationError), takeUntilDestroyed()).subscribe(e => {
      const el = scroller();
      if (e instanceof NavigationStart) {
        // The page on screen is still the one being left, even when Back has already moved the history.
        if (entry && el) savePosition(entry, el.scrollTop);
        // Decided now, before the new page opens, so it can leave the scrolling to this (isRestoring).
        const key = e.navigationTrigger === 'popstate' ? keyOf(e.restoredState) : first ? keyOf(history.state) : undefined;
        back = key ? savedPosition(key) : undefined;
        setRestoring(back !== undefined);
        first = false;
        return;
      }
      if (!(e instanceof NavigationEnd)) {
        setRestoring(false);
        return;
      }
      const path = e.urlAfterRedirects.split(/[?#]/)[0];
      entry = entryKey();
      if (back !== undefined && el) holdPosition(el, back);
      else {
        setRestoring(false);
        if (lastPath && path !== lastPath) el?.scrollTo({ top: 0 });
      }
      back = undefined;
      lastPath = path;
    });
    window.addEventListener('pagehide', () => {
      const el = scroller();
      if (entry && el) savePosition(entry, el.scrollTop);
    });
  }

  /** `short` is the label in the top bar on wide screens, where all six must fit; the side menu uses `label`. */
  /** The menu in three groups: what to study, what to memorize, and how to test yourself. Today, the home page, is first. */
  navGroups = [
    { label: 'Study', items: [
      { path: '/today', icon: 'today', label: 'Today', short: 'Today' },
      { path: '/lessons', icon: 'school', label: 'Lessons', short: 'Lessons' },
      { path: '/soc', icon: 'terminal', label: 'SOC Lab', short: 'SOC Lab' },
    ] },
    { label: 'Memorize', items: [
      { path: '/acronyms', icon: 'abc', label: 'Acronym Glossary', short: 'Acronyms' },
      { path: '/terms', icon: 'menu_book', label: 'Key Terms', short: 'Key Terms' },
      { path: '/reference', icon: 'table_chart', label: 'Reference Sheet', short: 'Reference' },
      { path: '/ports', icon: 'settings_ethernet', label: 'Ports trainer', short: 'Ports' },
    ] },
    { label: 'Test', items: [
      { path: '/exam', icon: 'assignment', label: 'Practice Exam', short: 'Exam' },
      { path: '/objectives', icon: 'checklist', label: 'Exam Objectives', short: 'Objectives' },
    ] },
  ];
  navItems = this.navGroups.flatMap(g => g.items);
}

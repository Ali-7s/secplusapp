import { AfterViewInit, Directive, ElementRef, OnDestroy, inject } from '@angular/core';

/**
 * Gives every body cell of a table a `data-label` with its column's heading, so on a phone the table can stack each
 * row into a card that still says what each value is (see `.ref-table` in reference.component.scss). Rows come and go
 * with the search, so new ones are labelled as they appear.
 */
@Directive({ selector: 'table[appStackLabels]', standalone: true })
export class StackLabelsDirective implements AfterViewInit, OnDestroy {
  private readonly table = inject<ElementRef<HTMLTableElement>>(ElementRef).nativeElement;
  private observer?: MutationObserver;

  ngAfterViewInit() {
    this.label();
    this.observer = new MutationObserver(() => this.label());
    this.observer.observe(this.table, { childList: true, subtree: true });
  }

  ngOnDestroy() { this.observer?.disconnect(); }

  private label() {
    const heads = [...this.table.querySelectorAll('thead th')].map(th => th.textContent?.trim() ?? '');
    for (const row of this.table.querySelectorAll('tbody tr')) {
      const cells = [...row.children] as HTMLElement[];
      // A full-width message row ("No ports match …") has no column to name.
      if (cells.length !== heads.length) continue;
      cells.forEach((cell, i) => { if (cell.dataset['label'] !== heads[i]) cell.dataset['label'] = heads[i]; });
    }
  }
}

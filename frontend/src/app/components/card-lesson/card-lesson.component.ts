import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import type { CardRef } from '../networking/networking.model';

type Teach = typeof import('../networking/lessons/teach');

/** Loaded with the first card that shows its link, since it brings every lesson with it, then shared by all of them. */
const teach = signal<Teach | null>(null);
let asked = false;
function loadTeach() {
  if (asked) return;
  asked = true;
  import('../networking/lessons/teach').then(m => teach.set(m), () => (asked = false));
}

/** A glossary card's link to the lesson part that explains it: a book icon, named on hover ("Module 4: Kinds of certificates"). */
@Component({
  selector: 'app-card-lesson',
  standalone: true,
  imports: [RouterLink, MatIconModule, MatTooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (link(); as l) {
      <a [routerLink]="['/lessons', l.slug]" [queryParams]="{ part: l.part }" (click)="$event.stopPropagation()"
        [matTooltip]="l.label + ': ' + l.partTitle" matTooltipPosition="left" [attr.aria-label]="l.label + ': ' + l.partTitle">
        <mat-icon aria-hidden="true">menu_book</mat-icon>
      </a>
    }
  `,
  styleUrl: './card-lesson.component.scss',
})
export class CardLessonComponent {
  readonly kind = input.required<CardRef['kind']>();
  readonly name = input.required<string>();
  readonly link = computed(() => teach()?.teachCard({ kind: this.kind(), name: this.name() }) ?? null);

  constructor() { loadTeach(); }
}

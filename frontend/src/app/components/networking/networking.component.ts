import { Component, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TRACKS, TRACK_ORDER, trackLessons } from './lessons/lesson-index';
import { CIA_GOALS, CIA_NAME, CiaGoal, LessonMeta } from './networking.model';
import { ProgressService } from '../../services/progress.service';
import { formatMinutes } from '../../utils/budget';
import { pacedMinutes } from '../../utils/pace';

/**
 * The lesson list: Networking Basics, a guided path through the networking Security+ takes for granted, then the
 * Security+ Modules, one per objective, each with the hands-on labs for what it teaches placed where it is taught.
 */
@Component({
  selector: 'app-networking',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet, MatIconModule],
  templateUrl: './networking.component.html',
  styleUrl: './networking.component.scss',
})
export class NetworkingComponent {
  /** Each section with its lessons, in page order. */
  readonly sections = TRACK_ORDER.map(id => ({ id, ...TRACKS[id], lessons: trackLessons(id) }));
  readonly ciaGoals = CIA_GOALS;
  ciaLabel(goals: CiaGoal[]) { return goals.map(g => CIA_NAME[g].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1'); }
  private progress = inject(ProgressService);

  /** Template outlets pass untyped context; this restores the type. */
  lessonsOf(list: unknown): LessonMeta[] { return list as LessonMeta[]; }

  /** The page scrolls inside the side-nav content, so jump links scroll that instead of changing the URL. */
  jump(event: Event, id: string) {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** A track's total time, fitted to your pace, to the nearest ten minutes: "about 7 h 10 min". */
  minutes(lessons: { minutes: number }[]): string {
    return formatMinutes(Math.round(lessons.reduce((sum, l) => sum + l.minutes, 0) * this.progress.pace() / 10) * 10);
  }
  /** A lesson's estimate fitted to how long lessons take you. */
  mins(minutes: number): number { return pacedMinutes(minutes, this.progress.pace()); }
  done(slug: string): boolean { return !!this.progress.lessonRecord(slug)?.completedAt; }
  doneCount(lessons: { slug: string }[]): number { return lessons.filter(l => this.done(l.slug)).length; }
}

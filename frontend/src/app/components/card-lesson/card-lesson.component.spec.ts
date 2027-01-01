import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CardLessonComponent } from './card-lesson.component';

describe('a card\'s link to its lesson part', () => {
  async function linkFor(name: string) {
    TestBed.configureTestingModule({ imports: [CardLessonComponent], providers: [provideRouter([])] });
    const f = TestBed.createComponent(CardLessonComponent);
    f.componentRef.setInput('kind', 'acr');
    f.componentRef.setInput('name', name);
    f.detectChanges();
    await import('../networking/lessons/teach');
    await f.whenStable();
    f.detectChanges();
    return (f.nativeElement as HTMLElement).querySelector('a');
  }

  it('is an icon that opens the part, with the title for hover and screen readers', async () => {
    const a = (await linkFor('CBC'))!;
    expect(a.getAttribute('href')).toMatch(/^\/lessons\/cryptography\?part=\d+$/);
    expect(a.getAttribute('aria-label')).toBe('Module 4: Symmetric and asymmetric encryption');
    expect(a.textContent?.trim()).withContext('the title shows on hover only').toBe('menu_book');
  });

  it('shows nothing for a card no lesson teaches', async () => {
    expect(await linkFor('NOT-A-CARD')).toBeNull();
  });
});

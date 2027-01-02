import { TestBed } from '@angular/core/testing';
import { routes } from './app.routes';

describe('routes', () => {
  it('sends the home page and unknown URLs to the Today plan', () => {
    expect(routes.find(r => r.path === '')?.redirectTo).toBe('/today');
    // Unknown URLs go to Today through a function, which also looks for a newer version that knows the page.
    const unknown = routes.find(r => r.path === '**')?.redirectTo as () => string;
    expect(TestBed.runInInjectionContext(() => unknown())).toBe('/today');
    expect(routes.find(r => r.path === 'progress')?.redirectTo).toBe('/today');
    // The SOC Lab was taken out.
    for (const path of ['soc', 'soc/:id']) expect(routes.find(r => r.path === path)?.redirectTo).withContext(path).toBe('/today');
  });

  it('sends the old networking lesson links to the lessons page', () => {
    expect(routes.find(r => r.path === 'networking')?.redirectTo).toBe('/lessons');
    expect(routes.find(r => r.path === 'networking/:slug')?.redirectTo).toBe('/lessons/:slug');
  });

  it('has the study pages, the lessons and the practice exam', () => {
    expect(routes.map(r => r.path)).toEqual(['', 'lessons', 'lessons/:slug', 'networking', 'networking/:slug', 'acronyms', 'terms', 'exam', 'exam/drills/:family', 'objectives', 'today', 'progress', 'soc', 'soc/:id', 'ports', 'reference', '**']);
  });
});

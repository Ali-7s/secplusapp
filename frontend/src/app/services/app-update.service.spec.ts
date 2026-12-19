import { TestBed } from '@angular/core/testing';
import { NavigationStart, Router, RouterEvent } from '@angular/router';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdateService } from './app-update.service';

/** A new tab can be given an older saved copy of the site; a link that copy does not know must reach the newer one. */
describe('AppUpdateService: a page this version does not know', () => {
  let versions: Subject<VersionEvent>;
  let routerEvents: Subject<RouterEvent>;
  let found: (newer: boolean) => void;
  let service: AppUpdateService;
  let opened: string[];
  let loads: number;

  const ready = () => versions.next({ type: 'VERSION_READY', currentVersion: { hash: 'a' }, latestVersion: { hash: 'b' } });
  const tap = () => window.dispatchEvent(new PointerEvent('pointerdown'));
  const settle = () => new Promise(r => setTimeout(r));

  beforeEach(() => {
    versions = new Subject();
    routerEvents = new Subject();
    const sw = {
      isEnabled: true,
      versionUpdates: versions,
      unrecoverable: new Subject(),
      checkForUpdate: jasmine.createSpy('checkForUpdate').and.callFake(() => new Promise<boolean>(r => (found = r))),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: sw }, { provide: Router, useValue: { events: routerEvents } }],
    });
    service = TestBed.inject(AppUpdateService);
    opened = [];
    loads = 0;
    spyOn(service as unknown as { open(url: string): void }, 'open').and.callFake((url: string) => opened.push(url));
    spyOn(service as unknown as { load(): void }, 'load').and.callFake(() => loads++);
  });

  it('looks for a newer version and opens the link there, even after a tap', () => {
    tap();
    service.lookForNewer('/lessons/cryptography?part=3');
    expect(service.looking()).toBeTrue();
    ready();
    expect(opened).toEqual(['/lessons/cryptography?part=3']);
    expect(loads).toBe(0);
  });

  it('stops looking when there is no newer version, and opens nothing', async () => {
    service.lookForNewer('/lessons/not-a-lesson');
    found(false);
    await settle();
    expect(service.looking()).toBeFalse();
    expect(opened).toEqual([]);
  });

  it('stops looking when the newer version fails to install', () => {
    service.lookForNewer('/lessons/cryptography');
    versions.next({ type: 'VERSION_INSTALLATION_FAILED', version: { hash: 'b' }, error: 'hash mismatch' });
    expect(service.looking()).toBeFalse();
  });

  it('drops the link once you move to another page', () => {
    tap();
    service.lookForNewer('/lessons/cryptography');
    routerEvents.next(new NavigationStart(1, '/lessons'));
    expect(service.looking()).toBeFalse();
    ready();
    expect(opened).toEqual([]);
  });

  it('opens the link at once when a newer version is already waiting', () => {
    tap();
    ready();
    service.lookForNewer('/lessons/cryptography');
    expect(opened).toEqual(['/lessons/cryptography']);
  });

  it('still reloads an untouched page on a new version, as before', () => {
    ready();
    expect(loads).toBe(1);
  });
});

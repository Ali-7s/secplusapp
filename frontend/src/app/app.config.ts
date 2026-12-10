import { ApplicationConfig, isDevMode, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // No scroll restoration here: the page scrolls inside the side-nav content, which AppComponent resets on navigation.
    provideRouter(routes),
    provideHttpClient(),
    provideAnimationsAsync(),
    // Keeps a copy of the whole site on the device, so it opens offline and repeat visits download only what changed.
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode(), registrationStrategy: 'registerWhenStable:5000' }),
  ]
};

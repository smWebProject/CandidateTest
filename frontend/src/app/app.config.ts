import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter }      from '@angular/router';
import { provideHttpClient }  from '@angular/common/http';
import { provideAnimations }  from '@angular/platform-browser/animations';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    // Use Zone.js-based change detection (the classic Angular model).
    // Angular Material components (mat-select, mat-table, mat-paginator)
    // are designed and tested with Zone.js — it detects async changes
    // (HTTP responses, form valueChanges) automatically without needing
    // manual markForCheck() calls everywhere.
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(),
    provideAnimations(),
  ],
};

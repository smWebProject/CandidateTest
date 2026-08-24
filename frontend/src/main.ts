// Zone.js must be imported before Angular bootstraps.
// It enables automatic change detection so Angular Material components
// (mat-select, mat-table, mat-paginator) update the UI immediately
// after async operations without needing manual markForCheck() calls.
import 'zone.js';

import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App }       from './app/app';

bootstrapApplication(App, appConfig)
  .catch(err => console.error(err));

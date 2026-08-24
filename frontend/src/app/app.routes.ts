import { Routes } from '@angular/router';
import { RequestsPageComponent } from './features/requests/requests-page/requests-page.component';

export const routes: Routes = [
  // Redirect root to /requests
  { path: '',        redirectTo: 'requests', pathMatch: 'full' },
  { path: 'requests', component: RequestsPageComponent },
  // Catch-all
  { path: '**',      redirectTo: 'requests' },
];

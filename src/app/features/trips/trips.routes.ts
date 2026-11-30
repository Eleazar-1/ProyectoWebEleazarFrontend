import { Routes } from '@angular/router';
import { TripsListPage } from './pages/trips-list-page/trips-list-page';
import { TripDetailPage } from './pages/trip-detail-page/trip-detail-page';

export const tripsRoutes: Routes = [
  { path: 'trips', component: TripsListPage },
  { path: 'trips/:nombre', component: TripDetailPage },
];

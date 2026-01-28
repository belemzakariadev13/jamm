import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../../core/guards/auth.guard';

const routes: Routes = [
  { path: '', canActivateChild: [AuthGuard], children: [
    { path: '', loadComponent: () => import('./offers.component').then(m => m.OffersComponent) },
    { path: ':id', loadComponent: () => import('./offer-detail.component').then(m => m.OfferDetailComponent) },
  ] },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
})
export class OffersModule {}

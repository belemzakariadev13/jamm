import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../../core/guards/auth.guard';

const routes: Routes = [
  { path: '', canActivateChild: [AuthGuard], children: [
    { path: '', loadComponent: () => import('./candidates.component').then(m => m.CandidatesComponent) },
    { path: ':id', loadComponent: () => import('./candidate-detail.component').then(m => m.CandidateDetailComponent) },
  ] },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
})
export class CandidatesModule {}

import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { AuthGuard } from '../../core/guards/auth.guard';

const routes: Routes = [{ path: "", canActivateChild: [AuthGuard], children: [ { path: '', loadComponent: () => import('./dashboard.component').then(m => m.DashboardComponent) } ] }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
})
export class DashboardModule {}

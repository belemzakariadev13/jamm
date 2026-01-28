import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";

const routes: Routes = [
  { path: "", redirectTo: "login", pathMatch: "full" },
  { path: "login", loadComponent: () => import('./login.component').then(m => m.LoginComponent) },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
})
export class AuthModule {}

import { Routes } from "@angular/router";
import { AuthGuard } from "./core/guards/auth.guard";
import { DashboardResolver } from "./core/resolvers/dashboard.resolver";
import { OffersResolver } from "./core/resolvers/offers.resolver";
import { CandidatesResolver } from "./core/resolvers/candidates.resolver";

export const routes: Routes = [
  // root loads login directly (first page)
  { path: "", loadComponent: () => import("./features/auth/login.component").then(m => m.LoginComponent) },

  {
    path: "dashboard",
    loadComponent: () => import("./features/dashboard/dashboard.component").then((m) => m.DashboardComponent),
    canActivate: [AuthGuard],
    resolve: { data: DashboardResolver }
  },

  {
    path: "offers",
    children: [
      {
        path: "",
        loadComponent: () => import("./features/offers/offers.component").then(m => m.OffersComponent),
        canActivate: [AuthGuard],
        resolve: { offers: OffersResolver }
      },
      {
        path: "create",
        loadComponent: () => import("./features/offers/create-offer.component").then(m => m.CreateOfferComponent),
        canActivate: [AuthGuard]
      },
      {
        path: ":id",
        loadComponent: () => import("./features/offers/offer-detail.component").then(m => m.OfferDetailComponent),
        canActivate: [AuthGuard]
      }
    ]
  },

  {
    path: "candidates",
    children: [
      {
        path: "",
        loadComponent: () => import("./features/candidates/candidates.component").then(m => m.CandidatesComponent),
        canActivate: [AuthGuard],
        resolve: { candidates: CandidatesResolver }
      },
      {
        path: ":id",
        loadComponent: () => import("./features/candidates/candidate-detail.component").then(m => m.CandidateDetailComponent),
        canActivate: [AuthGuard]
      }
    ]
  },

  {
    path: "profile",
    loadComponent: () => import("./features/profile/profile.component").then(m => m.ProfileComponent),
    canActivate: [AuthGuard]
  },

  {
    path: "auth",
    children: [
      { path: "login", loadComponent: () => import("./features/auth/login.component").then(m => m.LoginComponent) },
      { path: "forgot-password", loadComponent: () => import("./features/auth/forgot-password/forgot-password.component").then(m => m.ForgotPasswordComponent) }
    ]
  },
  {
    path: "upload-cv",
    loadComponent: () => import("./upload-cv/upload-cv").then(m => m.UploadCv),
    canActivate: [AuthGuard]
  },

  // fallback to root (login)
  { path: '**', redirectTo: '' }
];

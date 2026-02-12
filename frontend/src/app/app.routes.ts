import { Routes } from '@angular/router';
import { Dashboard } from './pages/dashboard/dashboard';
import { OffresEmplois } from './pages/offres-emplois/offres-emplois';
import { OffreDetails } from './pages/offre-details/offre-details';
import { CreerOffre } from './pages/creer-offre/creer-offre';
import { Candidats } from './pages/candidats/candidats';
import { DetailsCandidats } from './pages/details-candidats/details-candidats';
import { Pipeline } from './pages/pipeline/pipeline';
import { Analytics } from './pages/analytics/analytics';
import { Connexion } from './pages/connexion/connexion';
import { Settings } from './pages/settings/settings';
import { AuthGuard } from './guards/auth.guard';
import { SettingsProfil } from './pages/settings-profil/settings-profil';
import { SettingsCompany } from './pages/settings-company/settings-company';
import { Portail } from './pages/portail/portail';

export const routes: Routes = [
    // Only the login route is active to allow progressive setup of pages.
    // To enable a page, uncomment its route below and test page-by-page.
    { path: 'connexion', component: Connexion },

    // All application routes enabled (protected by AuthGuard where appropriate):
    { path: 'dashboard', component: Dashboard, canActivate: [AuthGuard] },
    { path: 'offres', redirectTo: 'offres-emplois', pathMatch: 'full' },
    { path: 'offres-emplois', component: OffresEmplois, canActivate: [AuthGuard] },
    { path: 'offres/:id', component: OffreDetails, canActivate: [AuthGuard] },
    { path: 'offre-details', component: OffreDetails, canActivate: [AuthGuard] },
    { path: 'creer-offre', component: CreerOffre, canActivate: [AuthGuard] },
    { path: 'candidats', component: Candidats, canActivate: [AuthGuard] },
    { path: 'details-candidats', component: DetailsCandidats, canActivate: [AuthGuard] },
    { path: 'pipeline', component: Pipeline, canActivate: [AuthGuard] },
    { path: 'analytics', component: Analytics, canActivate: [AuthGuard] },
    { path: 'portail', component: Portail, canActivate: [AuthGuard] },
    { path: 'settings', component: Settings, canActivate: [AuthGuard], children: [
        { path: '', redirectTo: 'profile', pathMatch: 'full' },
        { path: 'profile', component: SettingsProfil },
        { path: 'company', component: SettingsCompany }
    ] },

    // Keep root redirect to login
    { path: '', redirectTo: 'connexion', pathMatch: 'full' }
];

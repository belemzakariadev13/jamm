import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Keep SSR enabled only for active routes during progressive rollout.
  {
    path: 'connexion',
    renderMode: RenderMode.Server
  },
  {
    path: 'offres/:id',
    renderMode: RenderMode.Server
  },
  {
    path: '**',
    renderMode: RenderMode.Server
  }
];

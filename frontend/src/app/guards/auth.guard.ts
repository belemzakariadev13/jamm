import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { isPlatformServer } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(
    private auth: AuthService,
    private router: Router,
    private toast: ToastService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  async canActivate(): Promise<boolean> {
    // If running on the server (SSR), always allow access. 
    // The client will take over and perform the actual check.
    if (isPlatformServer(this.platformId)) {
      return true;
    }

    // Try to refresh the token if necessary
    const ok = await this.auth.refreshIfNeeded();
    if (ok) return true;

    this.toast.show('Veuillez vous connecter', 'info');
    // Store attempted URL in sessionStorage so we can redirect back after login without showing it in the URL
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const returnUrl = this.router.url || '/dashboard';
        window.sessionStorage.setItem('gaya_return_url', returnUrl);
      }
    } catch (e) {
      // ignore sessionStorage errors
    }

    this.router.navigate(['/connexion']);
    return false;
  }
}

import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router, private toast: ToastService) {}

  canActivate(): boolean {
    if (this.auth.isAuthenticated()) return true;
    this.toast.show('Veuillez vous connecter', 'info');
    this.router.navigate(['/connexion']);
    return false;
  }
}

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './connexion.html',
  styleUrl: './connexion.css',
})
export class Connexion {
  email = '';
  password = '';
  isLoading = false;

  constructor(private auth: AuthService, private router: Router, private toast: ToastService) {}

  toggleDarkMode() {
    document.documentElement.classList.toggle('dark');
  }

  async login(e?: Event) {
    if (e) e.preventDefault();
    if (!this.email || !this.password) {
      this.toast.show('Veuillez renseigner l’email et le mot de passe', 'error');
      return;
    }
    this.isLoading = true;
    try {
      const payload = await this.auth.login(this.email, this.password);
      this.toast.show('Connexion réussie — redirection...', 'success');
      // Prefer an explicit sessionStorage returnUrl (keeps URL clean). Fall back to query param if present.
      try {
        const stored = (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage.getItem('gaya_return_url') : null;
        if (stored) {
          window.sessionStorage.removeItem('gaya_return_url');
          this.router.navigateByUrl(stored);
          return;
        }
      } catch (e) {
        // ignore
      }

      const params = new URLSearchParams(window.location.search);
      const returnUrl = params.get('returnUrl');
      if (returnUrl) {
        this.router.navigateByUrl(returnUrl);
      } else {
        this.router.navigate(['/dashboard']);
      }
    } catch (err: any) {
      this.toast.show(err.message || 'Échec de la connexion', 'error');
    } finally {
      this.isLoading = false;
    }
  }
}


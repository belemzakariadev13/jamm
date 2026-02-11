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
      await this.auth.login(this.email, this.password);
      this.toast.show('Connexion réussie — redirection...', 'success');
      // redirect to dashboard (app routes are progressive; ensure dashboard is enabled when ready)
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.toast.show(err.message || 'Échec de la connexion', 'error');
    } finally {
      this.isLoading = false;
    }
  }
}


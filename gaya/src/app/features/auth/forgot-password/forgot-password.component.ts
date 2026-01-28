import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css']
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private http = inject(HttpClient);

  forgotPasswordForm: FormGroup;
  isLoading = false;
  successMessage = '';
  errorMessage = '';

  constructor() {
    this.forgotPasswordForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  onSubmit() {
    if (this.forgotPasswordForm.invalid) {
      this.forgotPasswordForm.get('email')?.markAsTouched();
      return;
    }

    this.isLoading = true;
    this.successMessage = '';
    this.errorMessage = '';

    const email = this.forgotPasswordForm.value.email;

    // Appeler l'API backend
    this.http.post(`${environment.apiUrl}/auth/forgot-password`, { email }).subscribe({
      next: (response: any) => {
        this.successMessage = response.message || 'Un email de réinitialisation a été envoyé à votre adresse email.';
        this.isLoading = false;
      },
      error: (error) => {
        // Pour des raisons de sécurité, on affiche toujours un message de succès
        // même si l'email n'existe pas
        this.successMessage = 'Si cet email existe dans notre système, un lien de réinitialisation vous a été envoyé.';
        this.isLoading = false;
      }
    });
  }

  navigateToLogin() {
    this.router.navigate(['/auth/login']);
  }

  getFieldError(): string {
    const emailControl = this.forgotPasswordForm.get('email');
    if (emailControl?.errors && emailControl.touched) {
      if (emailControl.errors['required']) {
        return 'L\'email est requis';
      }
      if (emailControl.errors['email']) {
        return 'Veuillez saisir un email valide';
      }
    }
    return '';
  }
}
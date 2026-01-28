import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  profileForm: FormGroup;
  isLoading = false;
  successMessage = '';
  errorMessage = '';
  currentUser: any = null;
  isEditing = false;

  // Gestion des emails
  recruiterEmails: any[] = [];
  showAddEmailForm = false;
  newEmailForm: FormGroup;

  constructor() {
    this.profileForm = this.fb.group({
      responsible: ['', [Validators.required, Validators.minLength(2)]],
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.minLength(6)]],
      confirmPassword: ['']
    }, { validators: this.passwordMatchValidator });

    this.newEmailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      label: ['']
    });

    // Récupérer les informations complètes de l'utilisateur
    this.loadUserProfile();
  }

  private loadUserProfile() {
    // Récupérer les informations complètes depuis l'API
    this.authService.validateSession().subscribe(isValid => {
      if (isValid) {
        // Les informations sont déjà chargées dans le service, on peut les récupérer
        this.currentUser = this.authService.getCurrentUser();
        if (this.currentUser) {
          this.profileForm.patchValue({
            responsible: this.currentUser.responsible || ''
          });
        }
        // Charger les emails du recruteur
        this.loadRecruiterEmails();
      }
    });
  }

  private loadRecruiterEmails() {
    this.authService.getRecruiterEmails().subscribe({
      next: (emails) => {
        this.recruiterEmails = emails;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des emails:', error);
      }
    });
  }

  addEmail() {
    if (this.newEmailForm.invalid) {
      this.newEmailForm.markAllAsTouched();
      return;
    }

    const { email, label } = this.newEmailForm.value;

    this.authService.addRecruiterEmail(email, label).subscribe({
      next: (newEmail) => {
        this.recruiterEmails.push(newEmail);
        this.newEmailForm.reset();
        this.showAddEmailForm = false;
        this.successMessage = 'Email ajouté avec succès';
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Erreur lors de l\'ajout de l\'email';
      }
    });
  }

  updateEmail(email: any, updates: any) {
    this.authService.updateRecruiterEmail(email.id, updates).subscribe({
      next: (updatedEmail) => {
        const index = this.recruiterEmails.findIndex(e => e.id === email.id);
        if (index !== -1) {
          this.recruiterEmails[index] = updatedEmail;
          // Si on définit comme primaire, mettre à jour les autres
          if (updates.isPrimary) {
            this.recruiterEmails.forEach(e => {
              if (e.id !== email.id) e.isPrimary = false;
            });
          }
        }
        this.successMessage = 'Email mis à jour avec succès';
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Erreur lors de la mise à jour de l\'email';
      }
    });
  }

  deleteEmail(email: any) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet email ?')) {
      this.authService.deleteRecruiterEmail(email.id).subscribe({
        next: () => {
          this.recruiterEmails = this.recruiterEmails.filter(e => e.id !== email.id);
          this.successMessage = 'Email supprimé avec succès';
        },
        error: (error) => {
          this.errorMessage = error.error?.message || 'Erreur lors de la suppression de l\'email';
        }
      });
    }
  }

  setPrimaryEmail(email: any) {
    this.updateEmail(email, { isPrimary: true });
  }

  passwordMatchValidator(group: FormGroup) {
    const newPassword = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;

    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      group.get('confirmPassword')?.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }

    return null;
  }

  updateProfile() {
    if (this.profileForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    this.isLoading = true;
    this.successMessage = '';
    this.errorMessage = '';

    const formValue = this.profileForm.value;

    // Préparer les données à envoyer
    const updateData: any = {
      responsible: formValue.responsible,
      currentPassword: formValue.currentPassword
    };

    // Ajouter le nouveau mot de passe seulement s'il est fourni
    if (formValue.newPassword) {
      updateData.newPassword = formValue.newPassword;
    }

    // Appeler l'API pour mettre à jour le profil
    this.authService.updateProfile(updateData).subscribe({
      next: (response) => {
        this.successMessage = 'Profil mis à jour avec succès';
        this.isLoading = false;
        // Garder le mode édition actif après la mise à jour
        // this.isEditing = false; // Commenté pour rester en mode édition
        // Mettre à jour les informations locales
        if (this.currentUser) {
          this.currentUser.responsible = response.responsible;
        }
        // Recharger les informations depuis l'API pour être sûr
        this.loadUserProfile();
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Erreur lors de la mise à jour du profil';
        this.isLoading = false;
      }
    });
  }

  private markFormGroupTouched() {
    Object.keys(this.profileForm.controls).forEach(key => {
      const control = this.profileForm.get(key);
      control?.markAsTouched();
    });
  }

  getFieldError(fieldName: string): string {
    const control = this.profileForm.get(fieldName);
    if (control?.errors && control.touched) {
      if (control.errors['required']) {
        return `${fieldName === 'responsible' ? 'Le nom responsable' : 'Ce champ'} est requis`;
      }
      if (control.errors['minlength']) {
        if (fieldName === 'responsible') {
          return 'Le nom responsable doit contenir au moins 2 caractères';
        }
        if (fieldName === 'newPassword') {
          return 'Le nouveau mot de passe doit contenir au moins 6 caractères';
        }
      }
      if (control.errors['passwordMismatch']) {
        return 'Les mots de passe ne correspondent pas';
      }
    }
    return '';
  }

  navigateToDashboard() {
    this.router.navigate(['/dashboard']);
  }

  startEditing() {
    console.log('startEditing called, current isEditing:', this.isEditing);
    this.isEditing = true;
    this.successMessage = '';
    this.errorMessage = '';
    console.log('after startEditing, isEditing:', this.isEditing);
  }

  cancelEditing() {
    console.log('cancelEditing called, current isEditing:', this.isEditing);
    this.isEditing = false;
    this.successMessage = '';
    this.errorMessage = '';
    // Réinitialiser le formulaire avec les valeurs originales
    if (this.currentUser) {
      this.profileForm.patchValue({
        responsible: this.currentUser.responsible || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    }
    console.log('after cancelEditing, isEditing:', this.isEditing);
  }

  toggleEditMode() {
    console.log('toggleEditMode called, current isEditing:', this.isEditing);
    this.isEditing = !this.isEditing;
    console.log('after toggle, isEditing:', this.isEditing);
    if (!this.isEditing) {
      this.cancelEditing();
    } else {
      this.startEditing();
    }
  }
}
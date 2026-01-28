import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Router } from '@angular/router';
import { JobCreationService, CreateJobOfferData } from '../../core/services/job-creation.service';
import { ButtonComponent } from '../../shared/ui/button/button.component';

@Component({
  selector: 'app-create-offer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, ButtonComponent],
  templateUrl: './create-offer.component.html',
  styleUrls: ['./create-offer.component.css']
})
export class CreateOfferComponent {
  form: FormGroup;
  loading = false;
  error = '';

  constructor(
    private fb: FormBuilder,
    private jobCreationService: JobCreationService,
    private router: Router
  ) {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      recruiterEmail: ['', [Validators.required, Validators.email]],
      rawDescription: ['', [Validators.required, Validators.minLength(50)]],
      benchmarks: [{}]
    });
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = '';

    const formData: CreateJobOfferData = this.form.value;

    this.jobCreationService.createJobOffer(formData).subscribe({
      next: (response: any) => {
        this.loading = false;
        // Redirection vers la vue détail de l'offre (à implémenter ensuite)
        this.router.navigate(['/offers', response.id]);
      },
      error: (err: any) => {
        this.loading = false;
        this.error = err?.error?.message || "Erreur lors de la création de l'offre. Veuillez réessayer.";
      }
    });
  }

  cancel() {
    this.router.navigate(['/offers']);
  }

  // Getters pour faciliter l'accès dans le HTML
  get title() { return this.form.get('title'); }
  get recruiterEmail() { return this.form.get('recruiterEmail'); }
  get rawDescription() { return this.form.get('rawDescription'); }
}
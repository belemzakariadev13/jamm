import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { JobCreationService, CreateJobOfferData } from '../../core/services/job-creation.service';
import { AuthService } from '../../core/services/auth.service';
import { ButtonComponent } from '../../shared/ui/button/button.component';

@Component({
  selector: 'app-create-offer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule, ButtonComponent],
  templateUrl: './create-offer.component.html',
  styleUrls: ['./create-offer.component.css']
})
export class CreateOfferComponent implements OnInit {
  form: FormGroup;
  loading = false;
  error = '';
  isEditMode = false;
  offerId: string | null = null;
  private _ingestionMode: 'email' | 'upload' = 'email';
  set ingestionMode(mode: 'email' | 'upload') {
    this._ingestionMode = mode;
    if (mode === 'email') {
      this.form.get('recruiterEmail')?.setValidators([Validators.required, Validators.email]);
    } else {
      this.form.get('recruiterEmail')?.clearValidators();
    }
    this.form.get('recruiterEmail')?.updateValueAndValidity();
  }

  get ingestionMode() {
    return this._ingestionMode;
  }

  constructor(
    private fb: FormBuilder,
    private jobCreationService: JobCreationService,
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient,
    private authService: AuthService
  ) {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      recruiterEmail: ['', this.ingestionMode === 'email' ? [Validators.required, Validators.email] : []],
      rawDescription: ['', [Validators.required, Validators.minLength(50)]],
      benchmarks: [{}],
      cvFiles: [[]]
    });
  }

  ngOnInit() {
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.offerId = params['id'];
        this.loadOfferData(params['id']);
      }
    });
  }

  private loadOfferData(offerId: string) {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authService.currentUser?.token}`
    });

    this.http.get(`/api/jobs/${offerId}`, { headers }).subscribe({
      next: (offer: any) => {
        this.form.patchValue({
          title: offer.title,
          recruiterEmail: offer.recruiterEmail,
          rawDescription: offer.rawDescription,
          benchmarks: offer.benchmarks || {}
        });

        // Déterminer le mode d'ingestion basé sur les données
        if (offer.recruiterEmail) {
          this.ingestionMode = 'email';
        } else {
          this.ingestionMode = 'upload';
        }
      },
      error: (err) => {
        this.error = 'Erreur lors du chargement de l\'offre';
      }
    });
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = '';

    const formData: CreateJobOfferData = {
      title: this.form.value.title,
      recruiterEmail: this.ingestionMode === 'email' ? this.form.value.recruiterEmail : null,
      rawDescription: this.form.value.rawDescription,
      benchmarks: this.form.value.benchmarks
    };

    if (this.isEditMode && this.offerId) {
      // Mode édition - utiliser PATCH
      this.updateOffer(this.offerId, formData);
    } else {
      // Mode création
      this.jobCreationService.createJobOffer(formData).subscribe({
        next: (response: any) => {
          const offerId = response.id;
          if (this.ingestionMode === 'upload' && this.form.value.cvFiles.length > 0) {
            // Upload les CV
            this.uploadCvs(offerId);
          } else {
            this.loading = false;
            this.router.navigate(['/offers', offerId]);
          }
        },
        error: (err: any) => {
          this.loading = false;
          this.error = err?.error?.message || "Erreur lors de la création de l'offre. Veuillez réessayer.";
        }
      });
    }
  }

  private updateOffer(offerId: string, formData: CreateJobOfferData) {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authService.currentUser?.token}`,
      'Content-Type': 'application/json'
    });

    this.http.patch(`/api/jobs/${offerId}`, formData, { headers }).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/offers', offerId]);
      },
      error: (err: any) => {
        this.loading = false;
        this.error = err?.error?.message || "Erreur lors de la modification de l'offre. Veuillez réessayer.";
      }
    });
  }

  private uploadCvs(offerId: string) {
    const formData = new FormData();
    this.form.value.cvFiles.forEach((file: File) => formData.append('files', file));
    formData.append('jobOfferId', offerId);

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authService.currentUser?.token}`
    });

    this.http.post('/api/files/upload-cv', formData, { headers }).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/offers', offerId]);
      },
      error: (err) => {
        this.loading = false;
        this.error = 'Erreur lors de l\'upload des CV';
      }
    });
  }

  onFileSelected(event: any) {
    const files = Array.from(event.target.files) as File[];
    this.form.patchValue({ cvFiles: files });
  }

  cancel() {
    this.router.navigate(['/offers']);
  }

  // Getters pour faciliter l'accès dans le HTML
  get title() { return this.form.get('title'); }
  get recruiterEmail() { return this.form.get('recruiterEmail'); }
  get rawDescription() { return this.form.get('rawDescription'); }
}
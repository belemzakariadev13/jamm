import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BatchUploadService } from '../core/services/batch-upload.service';
import { BatchUploadProgressComponent } from '../features/batch-upload-progress/batch-upload-progress';

@Component({
  selector: 'app-upload-cv',
  imports: [CommonModule, FormsModule, BatchUploadProgressComponent],
  templateUrl: './upload-cv.html',
  styleUrl: './upload-cv.css',
})
export class UploadCv implements OnInit {
  files: File[] = [];
  selectedJobOfferId: string = '';
  jobOffers: any[] = [];
  message: string = '';
  isUploading: boolean = false;
  showProgress: boolean = false;

  constructor(
    private http: HttpClient,
    private router: Router,
    private batchUploadService: BatchUploadService
  ) {}

  ngOnInit() {
    // Récupérer les offres depuis l'API
    this.http.get('/api/jobs').subscribe((response: any) => {
      this.jobOffers = response;
    });
  }

  onFileSelected(event: any) {
    this.files = Array.from(event.target.files);
  }

  uploadFiles() {
    if (this.files.length === 0) {
      this.message = 'Veuillez sélectionner au moins un fichier CV';
      return;
    }

    if (!this.selectedJobOfferId) {
      this.message = 'Veuillez sélectionner une offre d\'emploi';
      return;
    }

    this.isUploading = true;
    this.showProgress = true;
    this.message = '';

    // Start batch upload
    this.batchUploadService.uploadBatch(this.files, this.selectedJobOfferId);
  }

  onUploadComplete(jobOfferId: string) {
    this.isUploading = false;
    this.showProgress = false;

    // Redirect to job offer page to see all candidates with scores
    this.router.navigate(['/job-offers', jobOfferId]);
  }

  getFileCountText(): string {
    if (this.files.length === 0) return 'Aucun fichier sélectionné';
    if (this.files.length === 1) return '1 fichier sélectionné';
    return `${this.files.length} fichiers sélectionnés`;
  }

  getTotalSize(): string {
    const totalBytes = this.files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes < 1024 * 1024) {
      return `${Math.round(totalBytes / 1024)} KB`;
    }
    return `${Math.round(totalBytes / (1024 * 1024))} MB`;
  }
}

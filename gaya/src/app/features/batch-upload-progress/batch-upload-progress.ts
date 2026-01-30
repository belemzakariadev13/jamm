import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BatchUploadService, BatchProgress } from '../../core/services/batch-upload.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-batch-upload-progress',
  imports: [CommonModule],
  templateUrl: './batch-upload-progress.html',
  styleUrl: './batch-upload-progress.css',
})
export class BatchUploadProgressComponent implements OnInit, OnDestroy {
  @Input() jobOfferId?: string;
  @Output() uploadComplete = new EventEmitter<string>(); // Emit jobOfferId when done

  progress: BatchProgress = {
    total: 0,
    processed: 0,
    successful: 0,
    failed: 0,
    isComplete: false,
    results: []
  };

  private subscription?: Subscription;

  constructor(private batchUploadService: BatchUploadService) {}

  ngOnInit() {
    this.subscription = this.batchUploadService.getProgress().subscribe(progress => {
      this.progress = progress;

      // Auto-redirect when complete
      if (progress.isComplete && progress.successful > 0) {
        setTimeout(() => {
          this.uploadComplete.emit(this.jobOfferId);
        }, 2000); // Show results for 2 seconds before redirect
      }
    });
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
  }

  getProgressPercentage(): number {
    if (this.progress.total === 0) return 0;
    return Math.round((this.progress.processed / this.progress.total) * 100);
  }

  getStatusText(): string {
    if (this.progress.isComplete) {
      if (this.progress.failed === 0) {
        return `Traitement terminé ! ${this.progress.successful} CVs traités avec succès.`;
      } else {
        return `Traitement terminé. ${this.progress.successful} réussis, ${this.progress.failed} échoués.`;
      }
    } else {
      return `Traitement en cours... ${this.progress.processed}/${this.progress.total} CVs`;
    }
  }

  getStatusClass(): string {
    if (this.progress.isComplete) {
      return this.progress.failed === 0 ? 'success' : 'warning';
    }
    return 'processing';
  }
}

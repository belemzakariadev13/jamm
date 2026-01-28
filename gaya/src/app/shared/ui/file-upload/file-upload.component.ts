import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpEvent } from '@angular/common/http';
import { FileUploadService, UploadResult, UploadProgress } from '../../../core/services/file-upload.service';

@Component({
  selector: 'app-file-upload',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.css']
})
export class FileUploadComponent {
  @Input() accept = '.pdf,.doc,.docx';
  @Input() maxSize = 10 * 1024 * 1024; // 10MB
  @Input() type: 'cv' | 'document' = 'cv';
  @Input() placeholder = 'Cliquez ou glissez un fichier ici';

  @Output() uploadComplete = new EventEmitter<UploadResult>();
  @Output() uploadError = new EventEmitter<string>();

  isDragOver = false;
  isUploading = false;
  uploadProgress: UploadProgress | null = null;
  error = '';

  constructor(private fileUploadService: FileUploadService) {}

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.handleFile(files[0]);
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (files && files.length > 0) {
      this.handleFile(files[0]);
    }
  }

  private handleFile(file: File) {
    // Validation du fichier
    if (!this.isValidFile(file)) {
      return;
    }

    this.error = '';
    this.isUploading = true;
    this.uploadProgress = null;

    this.fileUploadService.uploadFile(file, this.type).subscribe({
      next: (event: HttpEvent<UploadResult>) => {
        const progress = this.fileUploadService.getUploadProgress(event);
        if (progress) {
          this.uploadProgress = progress;
        }

        if (this.fileUploadService.isUploadComplete(event)) {
          const result = this.fileUploadService.getUploadResult(event);
          if (result) {
            this.isUploading = false;
            this.uploadComplete.emit(result);
          }
        }
      },
      error: (err: any) => {
        this.isUploading = false;
        this.uploadProgress = null;
        this.error = err?.error?.message || 'Erreur lors de l\'upload';
        this.uploadError.emit(this.error);
      }
    });
  }

  private isValidFile(file: File): boolean {
    // Vérification de la taille
    if (file.size > this.maxSize) {
      this.error = `Fichier trop volumineux (max ${this.maxSize / 1024 / 1024}MB)`;
      return false;
    }

    // Vérification du type
    const allowedTypes = this.accept.split(',').map(type => type.trim());
    const fileType = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowedTypes.includes(fileType)) {
      this.error = `Type de fichier non autorisé. Formats acceptés: ${this.accept}`;
      return false;
    }

    return true;
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}
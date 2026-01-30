import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, forkJoin, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface BatchUploadResult {
  file: string;
  jobId?: string;
  candidateName?: {
    firstName: string | null;
    lastName: string | null;
  };
}

export interface BatchUploadResponse {
  message: string;
  results: BatchUploadResult[];
}

export interface BatchProgress {
  total: number;
  processed: number;
  successful: number;
  failed: number;
  currentFile?: string;
  isComplete: boolean;
  results: BatchUploadResult[];
}

@Injectable({
  providedIn: 'root'
})
export class BatchUploadService {
  private progressSubject = new BehaviorSubject<BatchProgress>({
    total: 0,
    processed: 0,
    successful: 0,
    failed: 0,
    isComplete: false,
    results: []
  });

  constructor(private http: HttpClient) {}

  getProgress(): Observable<BatchProgress> {
    return this.progressSubject.asObservable();
  }

  async uploadBatch(files: File[], jobOfferId?: string): Promise<Observable<BatchProgress>> {
    // Reset progress
    this.progressSubject.next({
      total: files.length,
      processed: 0,
      successful: 0,
      failed: 0,
      isComplete: false,
      results: []
    });

    // Split files into chunks of 10 (API limit)
    const chunkSize = 10;
    const chunks: File[][] = [];
    for (let i = 0; i < files.length; i += chunkSize) {
      chunks.push(files.slice(i, i + chunkSize));
    }

    // Process chunks sequentially
    const allResults: BatchUploadResult[] = [];
    let processed = 0;
    let successful = 0;
    let failed = 0;

    for (const chunk of chunks) {
      try {
        const formData = new FormData();
        chunk.forEach(file => formData.append('files', file));
        if (jobOfferId) formData.append('jobOfferId', jobOfferId);

        const response = await this.http.post<BatchUploadResponse>(
          `${environment.apiUrl}/files/upload-cv`,
          formData
        ).toPromise();

        if (response?.results) {
          allResults.push(...response.results);
          successful += response.results.length;
        }

        processed += chunk.length;

        this.progressSubject.next({
          total: files.length,
          processed,
          successful,
          failed,
          currentFile: chunk[chunk.length - 1]?.name,
          isComplete: false,
          results: [...allResults]
        });

      } catch (error) {
        failed += chunk.length;
        processed += chunk.length;

        this.progressSubject.next({
          total: files.length,
          processed,
          successful,
          failed,
          currentFile: chunk[chunk.length - 1]?.name,
          isComplete: false,
          results: [...allResults]
        });
      }
    }

    // Mark as complete
    this.progressSubject.next({
      total: files.length,
      processed,
      successful,
      failed,
      isComplete: true,
      results: allResults
    });

    return this.getProgress();
  }

  resetProgress(): void {
    this.progressSubject.next({
      total: 0,
      processed: 0,
      successful: 0,
      failed: 0,
      isComplete: false,
      results: []
    });
  }
}
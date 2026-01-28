import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UploadResult {
  url: string;
  filename: string;
  size: number;
  mimeType: string;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

@Injectable({
  providedIn: 'root'
})
export class FileUploadService {
  private apiUrl = `${environment.apiUrl}/files`;

  constructor(private http: HttpClient) {}

  uploadFile(file: File, type: 'cv' | 'document' = 'cv'): Observable<HttpEvent<UploadResult>> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    return this.http.post<UploadResult>(`${this.apiUrl}/upload`, formData, {
      reportProgress: true,
      observe: 'events'
    });
  }

  getUploadProgress(event: HttpEvent<any>): UploadProgress | null {
    if (event.type === HttpEventType.UploadProgress && event.total) {
      return {
        loaded: event.loaded,
        total: event.total,
        percentage: Math.round((event.loaded / event.total) * 100)
      };
    }
    return null;
  }

  isUploadComplete(event: HttpEvent<any>): boolean {
    return event.type === HttpEventType.Response;
  }

  getUploadResult(event: HttpEvent<any>): UploadResult | null {
    if (event.type === HttpEventType.Response) {
      return event.body;
    }
    return null;
  }
}
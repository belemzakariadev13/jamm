import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Application {
  id: string;
  jobOfferId?: string;
  candidateId: string;
  cvFileUrl?: string;
  emailBody?: string;
  score?: number;
  aiAnalysisReport?: any;
  status: string;
  receivedAt: string;
  candidate?: any;
  analysisLogs?: AnalysisLog[];
}

export interface AnalysisLog {
  id: string;
  applicationId: string;
  step: string;
  errorMessage?: string;
  durationMs?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ApplicationsService {
  private apiUrl = `${environment.apiUrl}/applications`;

  constructor(private http: HttpClient) {}

  getApplications(page: number = 1, status?: string, minScore?: number): Observable<Application[]> {
    let params = new HttpParams().set('page', page.toString());
    if (status) {
      params = params.set('status', status);
    }
    if (minScore !== undefined) {
      params = params.set('minScore', minScore.toString());
    }
    return this.http.get<Application[]>(this.apiUrl, { params });
  }

  getApplication(id: string): Observable<Application> {
    return this.http.get<Application>(`${this.apiUrl}/${id}`);
  }

  updateApplication(id: string, data: Partial<Application>): Observable<Application> {
    return this.http.patch<Application>(`${this.apiUrl}/${id}`, data);
  }

  // Changer le statut d'une application (workflow RH)
  updateApplicationStatus(id: string, status: string, notes?: string): Observable<Application> {
    return this.http.patch<Application>(`${this.apiUrl}/${id}`, {
      status,
      ...(notes && { notes })
    });
  }

  // Accepter une candidature
  acceptApplication(id: string, notes?: string): Observable<Application> {
    return this.updateApplicationStatus(id, 'accepted', notes);
  }

  // Refuser une candidature
  rejectApplication(id: string, notes?: string): Observable<Application> {
    return this.updateApplicationStatus(id, 'rejected', notes);
  }

  // Marquer comme en attente
  markAsPending(id: string, notes?: string): Observable<Application> {
    return this.updateApplicationStatus(id, 'pending', notes);
  }
}
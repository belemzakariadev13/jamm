import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Candidate {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  linkedinUrl?: string;
  totalExperienceYears?: number;
  applications?: Application[];
}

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
  candidate?: Candidate;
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
export class CandidatesService {
  private apiUrl = `${environment.apiUrl}/candidates`;

  constructor(private http: HttpClient) {}

  getCandidates(page: number = 1, email?: string): Observable<Candidate[]> {
    let params = new HttpParams().set('page', page.toString());
    if (email) {
      params = params.set('email', email);
    }
    return this.http.get<Candidate[]>(this.apiUrl, { params });
  }

  getCandidate(id: string): Observable<Candidate> {
    return this.http.get<Candidate>(`${this.apiUrl}/${id}`);
  }

  updateCandidate(id: string, data: Partial<Candidate>): Observable<Candidate> {
    return this.http.patch<Candidate>(`${this.apiUrl}/${id}`, data);
  }
}
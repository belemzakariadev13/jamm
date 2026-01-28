import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface JobOffer {
  id: string;
  companyId: string;
  createdById: string;
  title: string;
  recruiterEmail: string;
  rawDescription: string;
  benchmarks?: any;
  status: string;
  createdAt: string;
  company?: Company;
  createdBy?: Recruiter;
  applications?: Application[];
}

export interface Company {
  id: string;
  name: string;
  domain?: string;
  settings?: any;
}

export interface Recruiter {
  id: string;
  companyId: string;
  email: string;
  role: string;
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
}

@Injectable({
  providedIn: 'root'
})
export class JobOffersService {
  private apiUrl = `${environment.apiUrl}/jobs`;

  constructor(private http: HttpClient) {}

  getJobOffers(params?: Record<string, any>): Observable<JobOffer[]> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key].toString());
        }
      });
    }
    return this.http.get<JobOffer[]>(this.apiUrl, { params: httpParams });
  }

  getJobOffer(id: string): Observable<JobOffer> {
    return this.http.get<JobOffer>(`${this.apiUrl}/${id}`);
  }

  createJobOffer(data: Partial<JobOffer>): Observable<JobOffer> {
    return this.http.post<JobOffer>(this.apiUrl, data);
  }

  updateJobOffer(id: string, data: Partial<JobOffer>): Observable<JobOffer> {
    return this.http.patch<JobOffer>(`${this.apiUrl}/${id}`, data);
  }

  deleteJobOffer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getJobStatus(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}/status`);
  }
}
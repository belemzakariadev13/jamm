import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export interface CreateJobOfferData {
  title: string;
  recruiterEmail?: string;
  rawDescription: string;
  benchmarks?: any;
}

@Injectable({
  providedIn: 'root'
})
export class JobCreationService {
  private apiUrl = `${environment.apiUrl}/jobs`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Authorization': `Bearer ${this.authService.currentUser?.token}`
    });
  }

  createJobOffer(data: CreateJobOfferData): Observable<any> {
    return this.http.post(this.apiUrl, data, { headers: this.getHeaders() });
  }

  updateJobOffer(id: string, data: Partial<CreateJobOfferData>): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, data, { headers: this.getHeaders() });
  }

  deleteJobOffer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  closeJobOffer(id: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}/status`, { status: 'CLOSED' }, { headers: this.getHeaders() });
  }
}
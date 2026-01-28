import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CreateJobOfferData {
  title: string;
  recruiterEmail: string;
  rawDescription: string;
  benchmarks?: any;
}

@Injectable({
  providedIn: 'root'
})
export class JobCreationService {
  private apiUrl = `${environment.apiUrl}/jobs`;

  constructor(private http: HttpClient) {}

  createJobOffer(data: CreateJobOfferData): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  updateJobOffer(id: string, data: Partial<CreateJobOfferData>): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, data);
  }

  deleteJobOffer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
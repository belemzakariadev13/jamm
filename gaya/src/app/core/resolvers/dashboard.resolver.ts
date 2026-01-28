import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { JobOffersService } from '../services/job-offers.service';
import { ApplicationsService } from '../services/applications.service';

export interface DashboardData {
  jobOffers: any[];
  applications: any[];
}

@Injectable({
  providedIn: 'root'
})
export class DashboardResolver implements Resolve<DashboardData> {

  constructor(
    private jobOffersService: JobOffersService,
    private applicationsService: ApplicationsService
  ) {}

  resolve(): Observable<DashboardData> {
    return forkJoin({
      jobOffers: this.jobOffersService.getJobOffers().pipe(
        catchError(() => of([])) // Retourner un tableau vide en cas d'erreur
      ),
      applications: this.applicationsService.getApplications().pipe(
        catchError(() => of([])) // Retourner un tableau vide en cas d'erreur
      )
    });
  }
}
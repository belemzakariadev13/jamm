import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { JobOffersService } from '../services/job-offers.service';

@Injectable({
  providedIn: 'root'
})
export class OffersResolver implements Resolve<any[]> {

  constructor(private jobOffersService: JobOffersService) {}

  resolve(): Observable<any[]> {
    return this.jobOffersService.getJobOffers().pipe(
      catchError(() => of([])) // Retourner un tableau vide en cas d'erreur
    );
  }
}
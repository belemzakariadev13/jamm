import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CandidatesService } from '../services/candidates.service';

@Injectable({
  providedIn: 'root'
})
export class CandidatesResolver implements Resolve<any[]> {

  constructor(private candidatesService: CandidatesService) {}

  resolve(): Observable<any[]> {
    return this.candidatesService.getCandidates().pipe(
      catchError(() => of([])) // Retourner un tableau vide en cas d'erreur
    );
  }
}
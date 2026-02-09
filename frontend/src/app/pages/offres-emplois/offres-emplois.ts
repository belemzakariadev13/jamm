import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-offres-emplois',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './offres-emplois.clean.html',
  styleUrls: ['./offres-emplois.css'],
})
export class OffresEmplois {
  jobs = [
    { id: '1', title: 'Senior React Developer', location: 'Paris, France (Hybride)', type: 'CDI', posted: 'Publié le 12 Oct', candidates: 24, newCandidates: 12, rating: 4.8, status: 'open', statusLabel: 'Ouverte' },
    { id: '2', title: 'Product Manager', location: 'Lyon, France', type: 'Temps plein', posted: 'Publié le 05 Sept', candidates: 45, newCandidates: 0, rating: 4.6, status: 'closed', statusLabel: 'Fermée' },
    { id: '3', title: 'UX/UI Designer', location: 'Télétravail', type: 'Freelance', posted: 'Publié hier', candidates: 8, newCandidates: 3, rating: 4.5, status: 'open', statusLabel: 'Ouverte' }
  ];
}

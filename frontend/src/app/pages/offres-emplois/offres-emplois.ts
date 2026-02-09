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
    { id: '1', title: 'Senior React Developer', location: 'Paris, France', type: 'Full-time', posted: '12 days ago', candidates: 48 },
    { id: '2', title: 'Backend Developer (Go)', location: 'Lyon, France', type: 'Full-time', posted: '8 days ago', candidates: 32 },
    { id: '3', title: 'Product Designer', location: 'Remote', type: 'Contract', posted: '3 days ago', candidates: 12 }
  ];
}

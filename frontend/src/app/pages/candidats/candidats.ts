import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-candidats',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './candidats.html',
  styleUrls: ['./candidats.css'],
})
export class Candidats implements OnInit {
  showFilters = false;

  ngOnInit() {
    console.log('Candidats component initialized');
  }

  toggleFilters() {
    this.showFilters = !this.showFilters;
  }

  closeFilters() {
    this.showFilters = false;
  }
}

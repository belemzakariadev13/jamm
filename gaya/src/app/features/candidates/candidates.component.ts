import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { CandidatesService, Candidate } from '../../core/services/candidates.service';
import { ApplicationsService } from '../../core/services/applications.service';

@Component({
  selector: 'app-candidates',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ButtonComponent],
  templateUrl: './candidates.component.html',
  styleUrls: ['./candidates.component.css']
})
export class CandidatesComponent implements OnInit {
  // Filtres
  searchTerm: string = '';

  // Données réelles
  candidates: Candidate[] = [];

  constructor(
    private candidatesService: CandidatesService,
    private applicationsService: ApplicationsService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Les données sont maintenant fournies par le resolver
    const resolvedCandidates = this.route.snapshot.data['candidates'];
    if (resolvedCandidates) {
      this.candidates = resolvedCandidates;
    }
  }

  // Méthodes de filtrage
  get filteredCandidates(): Candidate[] {
    return this.candidates.filter(candidate => {
      const matchesSearch = !this.searchTerm ||
        candidate.email.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        (candidate.firstName + ' ' + candidate.lastName).toLowerCase().includes(this.searchTerm.toLowerCase());

      return matchesSearch;
    });
  }

  getCandidateName(candidate: Candidate): string {
    const firstName = candidate.firstName || '';
    const lastName = candidate.lastName || '';
    return `${firstName} ${lastName}`.trim() || candidate.email || 'Candidat anonyme';
  }

  getApplicationCount(candidate: Candidate): number {
    return candidate.applications?.length || 0;
  }
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { JobOffersService, JobOffer } from '../../core/services/job-offers.service';

@Component({
  selector: 'app-offers',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './offers.component.html',
  styleUrls: ['./offers.component.css']
})
export class OffersComponent implements OnInit {
  offers: JobOffer[] = [];
  statusFilter = '';
  searchTerm = '';

  constructor(private jobOffersService: JobOffersService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.loadOffers();
  }

  loadOffers(): void {
    const params: Record<string, any> = {};
    if (this.statusFilter) {
      params['status'] = this.statusFilter;
    }
    // Note: search functionality would need backend support for recruiterEmail filter
    
    this.jobOffersService.getJobOffers(params).subscribe({
      next: (offers) => {
        this.offers = offers;
      },
      error: (error) => {
        console.error('Erreur chargement offres:', error);
      }
    });
  }

  onStatusFilterChange(event: any): void {
    this.statusFilter = event.target.value;
    this.loadOffers();
  }

  onSearchChange(event: any): void {
    this.searchTerm = event.target.value;
    // TODO: Implement search functionality
  }

  // Helper pour les classes CSS des statuts
  getStatusClass(status: string): string {
    switch (status) {
      case 'OPEN': return 'badge-success';
      case 'CLOSED': return 'badge-error';
      default: return 'badge-neutral';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'OPEN': return 'Active';
      case 'CLOSED': return 'Clôturée';
      default: return 'Brouillon';
    }
  }

  getCandidatesCount(offer: JobOffer): number {
    return offer.applications?.length || 0;
  }
}
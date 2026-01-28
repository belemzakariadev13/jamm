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

  constructor(private jobOffersService: JobOffersService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    // Les données sont maintenant fournies par le resolver
    const resolvedOffers = this.route.snapshot.data['offers'];
    if (resolvedOffers) {
      this.offers = resolvedOffers;
    }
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
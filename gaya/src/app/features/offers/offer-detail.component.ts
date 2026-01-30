import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ScoreCircleComponent } from '../../shared/ui/score-circle/score-circle.component';
import { JobOffersService, JobOffer } from '../../core/services/job-offers.service';
import { ApplicationsService, Application } from '../../core/services/applications.service';
import { JobCreationService } from '../../core/services/job-creation.service';

@Component({
  selector: 'app-offer-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, ScoreCircleComponent],
  templateUrl: './offer-detail.component.html',
  styleUrls: ['./offer-detail.component.css']
})
export class OfferDetailComponent implements OnInit {
  offer: JobOffer | null = null;
  applications: Application[] = [];
  selectedCount = 0;
  loading = false;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private jobOffersService: JobOffersService,
    private applicationsService: ApplicationsService,
    private jobCreationService: JobCreationService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.loadData(id);
    }
  }

  private loadData(id: string): void {
    this.loading = true;

    // Charger les détails de l'offre
    this.jobOffersService.getJobOffer(id).subscribe({
      next: (offer: JobOffer) => {
        this.offer = offer;
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Erreur lors du chargement de l\'offre';
        this.loading = false;
        console.error('Erreur chargement offre:', error);
      }
    });

    // Charger les candidatures pour cette offre
    this.applicationsService.getApplications().subscribe({
      next: (applications: Application[]) => {
        // Filtrer les applications pour cette offre
        this.applications = applications.filter(app => app.jobOfferId === id);
      },
      error: (error) => {
        console.error('Erreur chargement applications:', error);
      }
    });
  }

  // Gestion de la sélection (Checkbox)
  toggleSelection(application: Application) {
    // Note: L'interface Application n'a pas de champ selected, on pourrait l'ajouter
    this.updateSelectionCount();
  }

  toggleAll(event: any) {
    // Implémentation similaire
  }

  updateSelectionCount() {
    // Compter les éléments sélectionnés
  }

  closeOffer(): void {
    if (!this.offer) return;
    
    if (confirm('Êtes-vous sûr de vouloir fermer cette offre ? Elle ne recevra plus de nouvelles candidatures.')) {
      this.jobCreationService.closeJobOffer(this.offer.id).subscribe({
        next: (updatedOffer) => {
          this.offer = updatedOffer;
        },
        error: (error) => {
          this.error = 'Erreur lors de la fermeture de l\'offre';
          console.error('Erreur fermeture offre:', error);
        }
      });
    }
  }

  deleteOffer(): void {
    if (!this.offer) return;
    
    if (confirm('Êtes-vous sûr de vouloir supprimer définitivement cette offre ? Cette action est irréversible.')) {
      this.jobCreationService.deleteJobOffer(this.offer.id).subscribe({
        next: () => {
          this.router.navigate(['/offers']);
        },
        error: (error) => {
          this.error = 'Erreur lors de la suppression de l\'offre';
          console.error('Erreur suppression offre:', error);
        }
      });
    }
  }

  editOffer(): void {
    if (!this.offer) return;
    this.router.navigate(['/offers', this.offer.id, 'edit']);
  }

  // Helpers visuels
  getStatusClass(status: string): string {
    switch (status) {
      case 'TO_REVIEW': return 'badge-neutral';
      case 'accepted': return 'badge-success';
      case 'rejected': return 'badge-error';
      case 'interview': return 'badge-info';
      default: return 'badge-neutral';
    }
  }

  getOfferStatusClass(status: string): string {
    return status === 'OPEN' ? 'status-dot-active' : 'status-dot-inactive';
  }

  getCandidateName(application: Application): string {
    if (!application.candidate) return 'Candidat anonyme';
    const firstName = application.candidate.firstName || '';
    const lastName = application.candidate.lastName || '';
    return `${firstName} ${lastName}`.trim() || application.candidate.email || 'Candidat anonyme';
  }

  getApplicationCount(): number {
    return this.applications.length;
  }

  getConversionRate(): number {
    if (this.applications.length === 0) return 0;
    const accepted = this.applications.filter(app => app.status === 'accepted').length;
    return Math.round((accepted / this.applications.length) * 100);
  }
}
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { ScoreCircleComponent } from '../../shared/ui/score-circle/score-circle.component';
import { JobOffersService, JobOffer } from '../../core/services/job-offers.service';
import { ApplicationsService } from '../../core/services/applications.service';
import { CandidatesService } from '../../core/services/candidates.service';
import { AuthService } from '../../core/services/auth.service';

interface KPI {
  label: string;
  value: string | number;
  trend?: string; // ex: "+12%"
  icon?: string;
}

interface Offer {
  title: string;
  count: number;
}

interface Notification {
  type: 'alert' | 'info' | 'reminder';
  message: string;
  time: string;
}


interface Offer {
  title: string;
  count: number;
}

interface Notification {
  type: 'alert' | 'info' | 'reminder';
  message: string;
  time: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, ScoreCircleComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent implements OnInit {
  currentDate: Date = new Date();
  userName: string = "";

  // 1. Section KPIs
  kpis: KPI[] = [
    { label: 'Candidatures Totales', value: 0, trend: '+0%' },
    { label: 'Matchs Élevés (>80%)', value: 0, trend: '+0%' },
    { label: 'Offres Actives', value: 0 },
    { label: 'Taux de Conversion', value: '0%', trend: '+0%' },
    { label: 'Temps Traitement Moy.', value: '0j', trend: '0j' },
  ];

  // 2. Activités Récentes (Tableau)
  recentApplications: any[] = [];

  // 3. Top Offres
  topOffers: Offer[] = [];

  // 4. Notifications
  notifications: Notification[] = [];

  // 5. Statistiques des statuts
  statusStats = {
    accepted: 0,
    pending: 0,
    rejected: 0
  };

  // Données simulées pour le graphique "CSS" (Barres)
  chartData = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

  constructor(
    private jobOffersService: JobOffersService,
    private applicationsService: ApplicationsService,
    private candidatesService: CandidatesService,
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Initialiser le nom de l'utilisateur
    const user = this.authService.getCurrentUser();
    this.userName = user?.responsible || user?.email || 'Utilisateur';

    // Les données sont maintenant fournies par le resolver
    const resolvedData = this.route.snapshot.data['data'];
    if (resolvedData) {
      this.updateKPIs(resolvedData.jobOffers);
      this.updateTopOffers(resolvedData.jobOffers);
      this.updateRecentApplications(resolvedData.applications);
      this.updateKPIsFromApplications(resolvedData.applications);
      this.generateNotifications(resolvedData.applications);
    }
  }

  private updateKPIs(jobOffers: JobOffer[]): void {
    // Offres actives
    const activeOffers = jobOffers.filter(offer => offer.status === 'OPEN');
    this.kpis[2].value = activeOffers.length;
  }

  private updateKPIsFromApplications(applications: any[]): void {
    // Candidatures totales
    this.kpis[0].value = applications.length;

    // Matchs élevés (>80%)
    const highMatches = applications.filter(app => (app.score || 0) > 80);
    this.kpis[1].value = highMatches.length;

    // Statistiques des statuts
    const total = applications.length;
    if (total > 0) {
      const accepted = applications.filter(app => app.status === 'accepted').length;
      const pending = applications.filter(app => app.status === 'pending').length;
      const rejected = applications.filter(app => app.status === 'rejected').length;

      this.statusStats.accepted = Math.round((accepted / total) * 100);
      this.statusStats.pending = Math.round((pending / total) * 100);
      this.statusStats.rejected = Math.round((rejected / total) * 100);
    } else {
      this.statusStats = { accepted: 0, pending: 0, rejected: 0 };
    }

    // Taux de conversion (acceptés / total)
    const accepted = applications.filter(app => app.status === 'accepted').length;
    const conversionRate = applications.length > 0 ? Math.round((accepted / applications.length) * 100) : 0;
    this.kpis[3].value = `${conversionRate}%`;
  }

  private updateRecentApplications(applications: any[]): void {
    this.recentApplications = applications.slice(0, 5).map(app => ({
      id: app.id,
      name: this.getCandidateName(app.candidate),
      position: app.jobOffer?.title || 'Poste non spécifié',
      score: app.score || 0,
      date: new Date(app.receivedAt),
      status: this.mapStatus(app.status)
    }));
  }

  private updateTopOffers(jobOffers: JobOffer[]): void {
    // Compter les candidatures par offre
    const offerCounts = new Map<string, number>();

    jobOffers.forEach(offer => {
      const count = offer.applications?.length || 0;
      offerCounts.set(offer.title, count);
    });

    // Trier et prendre les 5 meilleures
    this.topOffers = Array.from(offerCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([title, count]) => ({ title, count }));
  }

  private generateNotifications(applications: any[]): void {
    const notifications: Notification[] = [];

    // Candidats avec score élevé nécessitant une revue
    const highScoreApps = applications.filter(app => (app.score || 0) > 85);
    highScoreApps.slice(0, 2).forEach(app => {
      notifications.push({
        type: 'alert',
        message: `${this.getCandidateName(app.candidate)} (${app.score}%) nécessite une revue.`,
        time: this.getTimeAgo(new Date(app.receivedAt))
      });
    });

    // Offres proches de l'expiration (simulé)
    if (this.topOffers.length > 0) {
      notifications.push({
        type: 'info',
        message: `L'offre "${this.topOffers[0].title}" a reçu ${this.topOffers[0].count} candidatures.`,
        time: 'Aujourd\'hui'
      });
    }

    this.notifications = notifications;
  }

  private getCandidateName(candidate: any): string {
    if (!candidate) return 'Candidat anonyme';
    const firstName = candidate.firstName || '';
    const lastName = candidate.lastName || '';
    return `${firstName} ${lastName}`.trim() || candidate.email || 'Candidat anonyme';
  }

  private mapStatus(status: string): 'En attente' | 'Entretien' | 'Refusé' | 'Accepté' {
    switch (status) {
      case 'accepted': return 'Accepté';
      case 'rejected': return 'Refusé';
      case 'pending': return 'En attente';
      case 'interview': return 'Entretien';
      default: return 'En attente';
    }
  }

  private getTimeAgo(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

    if (diffHours < 1) return 'Il y a moins d\'1h';
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    const diffDays = Math.floor(diffHours / 24);
    return `Il y a ${diffDays}j`;
  }

  // Helper pour les classes CSS de statut
  getStatusClass(status: string): string {
    switch (status) {
      case 'Accepté': return 'status-success';
      case 'Refusé': return 'status-error';
      case 'Entretien': return 'status-warning';
      default: return 'status-neutral';
    }
  }
}
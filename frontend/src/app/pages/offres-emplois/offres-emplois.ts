import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-offres-emplois',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './offres-emplois.html',
  styleUrls: ['./offres-emplois.css'],
})
export class OffresEmplois {
  jobs = [
    { id: '1', title: 'Senior React Developer', location: 'Paris, France (Hybride)', type: 'CDI', posted: 'Publié le 12 Oct', candidates: 24, newCandidates: 12, rating: 4.8, status: 'open', statusLabel: 'Ouverte' },
    { id: '2', title: 'Product Manager', location: 'Lyon, France', type: 'Temps plein', posted: 'Publié le 05 Sept', candidates: 45, newCandidates: 0, rating: 4.6, status: 'closed', statusLabel: 'Fermée' },
    { id: '3', title: 'UX/UI Designer', location: 'Télétravail', type: 'Freelance', posted: 'Publié hier', candidates: 8, newCandidates: 3, rating: 4.5, status: 'open', statusLabel: 'Ouverte' }
  ];

  constructor(private auth: AuthService, private toast: ToastService, private router: Router) {}

  async deleteJob(id: string) {
    const ok = confirm('Voulez-vous vraiment supprimer cette offre ?');
    if (!ok) return;

    const token = this.auth.getAccessToken();
    try {
      const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE', headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!res.ok) throw new Error('Suppression échouée');
      // remove from local list
      this.jobs = this.jobs.filter(j => j.id !== id);
      this.toast.show('Offre supprimée', 'success');
    } catch (e: any) {
      console.error('Delete failed', e);
      this.toast.show(e.message || 'Erreur lors de la suppression', 'error');
    }
  }

  navigateToJob(id: string) {
    this.router.navigate(['/offres', id]);
  }
}

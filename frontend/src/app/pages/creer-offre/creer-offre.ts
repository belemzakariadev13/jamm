import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-creer-offre',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './creer-offre.html',
  styleUrls: ['./creer-offre.css'],
})
export class CreerOffre implements OnInit {
  title = '';
  recruiterEmail = '';
  contractType = 'CDI';
  workLocation = '';
  workMode = 'Plein temps';
  expiresAt = '';
  rawDescription = '';

  creating = false;
  createdJobId: string | null = null;

  constructor(public router: Router, private auth: AuthService, private toast: ToastService) {}

  ngOnInit(): void {}

  async createJob() {
    console.log('[CreerOffre] createJob called', { title: this.title?.trim(), rawDescription: this.rawDescription?.trim() });

    if (!this.title?.trim() || !this.rawDescription?.trim()) {
      this.toast.show('Le titre et la description sont requis', 'error');
      return;
    }

    // Ensure user is authenticated
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Vous devez être connecté pour créer une offre', 'error');
      this.router.navigate(['/connexion']);
      return;
    }

    this.creating = true;
    const token = this.auth.getAccessToken();
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          title: this.title.trim(),
          recruiterEmail: this.recruiterEmail || undefined,
          rawDescription: this.rawDescription.trim(),
          benchmarks: {}
        })
      });

      console.log('[CreerOffre] create response status', res.status);

      if (!res.ok) {
        if (res.status === 401) {
          this.toast.show('Session expirée. Veuillez vous reconnecter.', 'error');
          this.router.navigate(['/connexion']);
          return;
        }
        const txt = await res.text();
        console.error('[CreerOffre] create failed body:', txt);
        throw new Error(txt || 'Erreur lors de la création');
      }

      const job = await res.json();
      console.log('[CreerOffre] job created', job);
      this.createdJobId = job.id;
      this.toast.show('Offre créée avec succès', 'success');
      // Reset form fields so user can see cleared form
      this.title = '';
      this.rawDescription = '';
      this.recruiterEmail = '';
      // Navigate to offers list so it refreshes (try both short and long routes)
      try {
        await this.router.navigate(['/offres']);
      } catch (navErr) {
        console.warn('Navigation to /offres failed, trying /offres-emplois', navErr);
        try { await this.router.navigate(['/offres-emplois']); } catch (e) { console.error('Navigation failed', e); }
      }
    } catch (e: any) {
      console.error('Create job failed', e);
      this.toast.show(e.message || 'Erreur lors de la création', 'error');
    } finally {
      // Ensure button resets
      this.creating = false;
    }
  }

  onCreateClick(e: Event) {
    console.log('[CreerOffre] onCreateClick (wrapper) event', e);
    this.toast.show('Clicked create (debug)', 'info');
    this.createJob();
  }

  async deleteJob(id?: string) {
    const jobId = id || this.createdJobId;
    if (!jobId) return this.toast.show('Aucune offre à supprimer', 'error');

    const ok = confirm('Voulez-vous vraiment supprimer cette offre ?');
    if (!ok) return;

    const token = this.auth.getAccessToken();
    try {
      const res = await fetch(`/api/jobs/${jobId}`, { method: 'DELETE', headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!res.ok) throw new Error('Suppression échouée');
      this.toast.show('Offre supprimée', 'success');
      this.createdJobId = null;
      // navigate back to list
      this.router.navigate(['/offres']);
    } catch (e: any) {
      console.error('Delete failed', e);
      this.toast.show(e.message || 'Erreur lors de la suppression', 'error');
    }
  }
}

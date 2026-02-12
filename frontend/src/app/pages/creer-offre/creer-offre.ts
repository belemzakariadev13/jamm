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
    if (!this.title || !this.rawDescription) {
      this.toast.show('Le titre et la description sont requis', 'error');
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
          title: this.title,
          recruiterEmail: this.recruiterEmail || undefined,
          rawDescription: this.rawDescription,
          benchmarks: {}
        })
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || 'Erreur lors de la création');
      }

      const job = await res.json();
      this.createdJobId = job.id;
      this.toast.show('Offre créée avec succès', 'success');
      // Navigate to offers list
      this.router.navigate(['/offres']);
    } catch (e: any) {
      console.error('Create job failed', e);
      this.toast.show(e.message || 'Erreur lors de la création', 'error');
    } finally {
      this.creating = false;
    }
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

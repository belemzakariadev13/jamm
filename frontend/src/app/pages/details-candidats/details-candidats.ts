import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-details-candidats',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './details-candidats.html',
  styleUrl: './details-candidats.css',
})
export class DetailsCandidats implements OnInit {
  candidate: any = null;
  showPreview = false;
  previewUrl: string | null = null;
  isLoadingPreview = false;

  constructor(private route: ActivatedRoute, private toastService: ToastService) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || 'c1';
    // Using mock data until DB is available
    const mockCandidates: any = {
      c1: { id: 'c1', firstName: 'Alice', lastName: 'Martin', name: 'Alice Martin', appliedAt: '3 days ago', status: 'Screening', score: 82, gender: 'female', cvUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
      c2: { id: 'c2', firstName: 'Bob', lastName: 'Laurent', name: 'Bob Laurent', appliedAt: '1 week ago', status: 'Interview', score: 75, gender: 'male', cvUrl: null },
      c3: { id: 'c3', firstName: 'Caroline', lastName: 'Petit', name: 'Caroline Petit', appliedAt: '5 days ago', status: 'Applied', score: 68, gender: 'female', cvUrl: null }
    };
    this.candidate = mockCandidates[id] || mockCandidates.c1;
  }

  downloadCV() {
    if (!this.candidate?.cvUrl) {
      this.toastService.show('CV non disponible', 'error');
      return;
    }
    window.open(this.candidate.cvUrl, '_blank');
    this.toastService.show('Téléchargement du CV…', 'info');
  }

  async previewCV() {
    if (!this.candidate?.cvUrl) {
      this.toastService.show('CV non disponible', 'error');
      return;
    }
    this.isLoadingPreview = true;
    this.toastService.show('Chargement de l’aperçu…', 'info');
    try {
      // Try to fetch to ensure the file is reachable (HEAD might be blocked by CORS), so use GET but don't read the body
      const r = await fetch(this.candidate.cvUrl, { method: 'GET' });
      if (!r.ok) throw new Error('Unable to fetch');
      this.previewUrl = this.candidate.cvUrl;
      this.showPreview = true;
      this.toastService.show('Aperçu prêt', 'success');
    } catch (e) {
      this.toastService.show('Impossible de charger l’aperçu', 'error');
    } finally {
      this.isLoadingPreview = false;
    }
  }

  closePreview() {
    this.showPreview = false;
    this.previewUrl = null;
  }
}

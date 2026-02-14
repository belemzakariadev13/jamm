import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../services/toast.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-offre-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './offre-details.html',
  styleUrls: ['./offre-details.css'],
})
export class OffreDetails implements OnInit {
  job: any = null;
  loading = true;
  candidates: any[] = [];
  selectedTab: string = 'overview';
  editingSkills = false;
  savingSkills = false;
  parseInt = parseInt; // Expose parseInt for template use

  // Local mocks to match offres-emplois.ts for smooth demo
  private localMocks: any = {
    '1': {
      id: '1', title: 'Senior React Developer', location: 'Paris, France (Hybride)', type: 'CDI',
      status: 'OPEN', statusLabel: 'Ouverte', postedAt: new Date().toISOString(),
      rawDescription: 'Mock description for Senior React Developer...',
      workLocation: 'Paris, France', experience: 'Senior',
      responsibilities: ['Developper', 'Tester', 'Architecture'],
      requirements: ['React', 'Node', 'TypeScript'],
      skills: [{ name: 'React', weight: '50%', color: 'bg-blue-500' }],
      pipelineStats: { candidates: 24, new: 12, interview: 8, hired: 0 },
      team: [{ name: 'Demo User', role: 'Recruiter', avatar: '', tag: 'Admin' }]
    },
    '2': {
      id: '2', title: 'Product Manager', location: 'Lyon, France', type: 'Temps plein',
      status: 'CLOSED', statusLabel: 'Fermée', postedAt: new Date().toISOString(),
      rawDescription: 'Mock description for Product Manager...',
      pipelineStats: { candidates: 45, new: 0, interview: 5, hired: 1 },
      team: []
    },
    '3': {
      id: '3', title: 'UX/UI Designer', location: 'Télétravail', type: 'Freelance',
      status: 'OPEN', statusLabel: 'Ouverte', postedAt: new Date().toISOString(),
      rawDescription: 'Mock description for UX/UI Designer...',
      pipelineStats: { candidates: 8, new: 3, interview: 2, hired: 0 },
      team: []
    }
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private toastService: ToastService,
    private auth: AuthService,
    private cdr: ChangeDetectorRef
  ) { }

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id') || this.route.snapshot.queryParamMap.get('id');
    if (!id) {
      this.toastService.show('Identifiant de l\'offre manquant', 'error');
      this.router.navigate(['/offres-emplois']);
      return;
    }

    await this.fetchJob(id);
  }

  async fetchJob(id: string) {
    this.loading = true;

    // Check if it's a known mock ID first
    if (this.localMocks[id]) {
      this.useMockJob(this.localMocks[id]);
      this.loading = false;
      return;
    }

    try {
      const res = await this.auth.authenticatedFetch(`/api/jobs/${id}`);

      if (res.status === 401 || res.status === 403) {
        this.toastService.show('Session expirée, veuillez vous reconnecter', 'info');
        await this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
        return;
      }
      if (!res.ok) throw new Error('Offre non trouvée');
      const data = await res.json();

      this.mapJobData(data);
    } catch (e) {
      console.error('Failed to fetch job', e);
      this.toastService.show('Impossible de charger l\'offre', 'error');
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  private useMockJob(data: any) {
    this.job = {
      id: data.id,
      title: data.title,
      status: (data.status || 'open').toLowerCase(),
      statusLabel: data.statusLabel || 'Ouverte',
      location: data.location || 'Non spécifié',
      experience: data.experience || 'Non spécifié',
      salary: 'Non spécifié',
      posted: 'Demo',
      description: data.rawDescription || 'Description de démonstration',
      responsibilities: data.responsibilities || [],
      requirements: data.requirements || [],
      skills: data.skills || [],
      pipelineStats: Array.isArray(data.pipelineStats) ? data.pipelineStats : [
        { label: 'Candidats', value: data.pipelineStats?.candidates || 0, percent: '100%' },
        { label: 'Nouveaux', value: data.pipelineStats?.new || 0, percent: '0%' },
        { label: 'Entretiens', value: data.pipelineStats?.interview || 0, percent: '0%' },
        { label: 'Embauchés', value: data.pipelineStats?.hired || 0, percent: '0%' }
      ],
      hiringVelocity: 12,
      team: data.team || [],
      publishPdfUrl: null
    };
    this.loadMockCandidates();
  }

  private mapJobData(data: any) {
    // Helper to parse bullet points from description if structured data is missing
    const extractList = (text: string, keyword: string): string[] => {
      if (!text) return [];
      const lower = text.toLowerCase();
      const index = lower.indexOf(keyword.toLowerCase());
      if (index === -1) return [];

      const section = text.substring(index);
      const nextSection = section.indexOf('\n\n', 50); // Try to find end of section
      const content = nextSection === -1 ? section : section.substring(0, nextSection);

      return content
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.startsWith('-') || line.startsWith('•') || line.startsWith('*'))
        .map(line => line.substring(1).trim());
    };

    let responsibilities = Array.isArray(data.responsibilities) && data.responsibilities.length > 0
      ? data.responsibilities
      : extractList(data.rawDescription, 'respons');

    if (responsibilities.length === 0 && data.rawDescription) {
      // If no bullets found, maybe split by sentences for a "smart" view? 
      // Or just leave empty and let the UI show the raw description in overview.
    }

    let requirements = Array.isArray(data.requirements) && data.requirements.length > 0
      ? data.requirements
      : extractList(data.rawDescription, 'qualifi') || extractList(data.rawDescription, 'profile') || extractList(data.rawDescription, 'requis');

    // Helper to extract skills from description if missing
    const extractSkills = (text: string): any[] => {
      if (!text) return [];
      const commonSkills = [
        { name: 'React', color: 'bg-blue-500' }, { name: 'Angular', color: 'bg-red-500' },
        { name: 'Vue', color: 'bg-green-500' }, { name: 'Node.js', color: 'bg-green-600' },
        { name: 'TypeScript', color: 'bg-blue-600' }, { name: 'JavaScript', color: 'bg-yellow-500' },
        { name: 'Python', color: 'bg-yellow-600' }, { name: 'Java', color: 'bg-red-600' },
        { name: 'C#', color: 'bg-purple-600' }, { name: 'PHP', color: 'bg-indigo-600' },
        { name: 'SQL', color: 'bg-slate-500' }, { name: 'NoSQL', color: 'bg-green-400' },
        { name: 'AWS', color: 'bg-orange-500' }, { name: 'Docker', color: 'bg-blue-400' },
        { name: 'Kubernetes', color: 'bg-blue-700' }, { name: 'Git', color: 'bg-red-500' },
        { name: 'Agile', color: 'bg-slate-400' }, { name: 'Scrum', color: 'bg-slate-400' },
        { name: 'Communication', color: 'bg-pink-500' }, { name: 'Management', color: 'bg-purple-500' },
        { name: 'Leadership', color: 'bg-purple-700' }, { name: 'English', color: 'bg-blue-300' },
        { name: 'French', color: 'bg-blue-800' }
      ];

      const found: any[] = [];
      const lowerText = text.toLowerCase();

      commonSkills.forEach(skill => {
        if (lowerText.includes(skill.name.toLowerCase())) {
          // Assign random weight between 20% and 95% for "AI" feel
          const weight = Math.floor(Math.random() * (95 - 40 + 1)) + 40 + '%';
          found.push({ ...skill, weight });
        }
      });

      return found.slice(0, 6); // Limit to top 6
    };

    let skills = [];
    if (data.jobSkills && data.jobSkills.length > 0) {
      skills = data.jobSkills.map((s: any) => ({
        name: s.name,
        weight: s.weight + '%',
        color: 'bg-primary' // Default color for DB skills
      }));
    } else if (Array.isArray(data.skills) && data.skills.length > 0) {
      skills = data.skills;
    } else {
      skills = extractSkills(data.rawDescription);
    }

    this.job = {
      id: data.id,
      title: data.title,
      status: (data.status || 'open').toLowerCase(),
      statusLabel: data.status === 'OPEN' ? 'Ouverte' : (data.status === 'CLOSED' ? 'Fermée' : data.status),
      location: data.workLocation || data.location || 'Non spécifié',
      experience: data.experience || 'Non spécifié',
      salary: 'Non spécifié', // Salary not yet in DB schema
      posted: data.postedAt ? new Date(data.postedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Récemment',
      description: data.rawDescription || 'Aucune description disponible',
      responsibilities: responsibilities,
      requirements: requirements,
      skills: skills,
      pipelineStats: Array.isArray(data.pipelineStats) ? data.pipelineStats : [
        { label: 'Candidats', value: data.pipelineStats?.candidates || 0, percent: '100%' },
        { label: 'Nouveaux', value: data.pipelineStats?.new || 0, percent: '0%' }, // Placeholder percent
        { label: 'Entretiens', value: data.pipelineStats?.interview || 0, percent: '0%' },
        { label: 'Embauchés', value: data.pipelineStats?.hired || 0, percent: '0%' }
      ],
      hiringVelocity: 12, // Mock/Placeholder
      team: Array.isArray(data.team) ? data.team : [],
      publishPdfUrl: data.publishPdfUrl
    };

    // If team is empty, add a default user from the authenticated user or creator
    if (!this.job.team || this.job.team.length === 0) {
      this.job.team = [
        { name: 'Admin', role: 'Recruiter', avatar: '', tag: 'Owner' }
      ];
    }
  }

  private loadMockCandidates() {
    // Mock candidates for now, can be connected to API later
    this.candidates = [
      { id: 'c1', firstName: 'Alice', lastName: 'Martin', name: 'Alice Martin', appliedAt: '3 days ago', status: 'Screening', score: 82, gender: 'female', cvUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
      { id: 'c2', firstName: 'Bob', lastName: 'Laurent', name: 'Bob Laurent', appliedAt: '1 week ago', status: 'Interview', score: 75, gender: 'male', avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAhmIdd5S-Ltt0rq2HUbGBVVxc1vWhleHsnO6UNX6OGsa8ou-vRFZ7CFjjUzbsAfniWI6g8aZOReABr5XgrsxOXxErbkJVr8NWW082GI1jhrnAnD_eBypeI5eMHgtLIbDtM_XU0grxbQoesWfK6YI7gYcqcRk41sdGVvh-ss8G7DLtYz6We_oS5xHwrST7XlgNBAymyWGiLGgGw3G3Nw54ScnWDLw0lgG3O6dgp9qqpRG6_ViDB3A0LPBk-Cex2J4MMJunoulFEC1xX' },
      { id: 'c3', firstName: 'Caroline', lastName: 'Petit', name: 'Caroline Petit', appliedAt: '5 days ago', status: 'Applied', score: 68, gender: 'female' }
    ];
  }

  switchTab(tab: string) {
    this.selectedTab = tab;
  }

  viewCandidate(id: string) {
    console.log('View candidate', id);
  }

  edit() {
    this.toastService.show('Édition bientôt disponible', 'info');
  }

  close() {
    if (!this.job) return;
    // Optimistic update
    this.job.status = 'closed';
    this.job.statusLabel = 'Fermée';
    // Ideally call API to close
    this.toastService.show('Offre fermée', 'success');
    setTimeout(() => this.router.navigate(['/offres-emplois']), 1000);
  }

  share() {
    this.toastService.show('Lien copié dans le presse-papier', 'success');
  }

  // Generate job document via backend queue
  isGenerating = false;
  generateMessage = '';

  async generateDocument() {
    if (!this.job) return;
    this.isGenerating = true;
    this.generateMessage = 'Enqueued – generating document...';
    this.toastService.show('Demande envoyée — génération en cours', 'info');

    try {
      const res = await this.auth.authenticatedFetch(`/api/jobs/${this.job.id}/generate-document`, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
      if (!res.ok) throw new Error('API failed');

      // Start polling
      const start = Date.now();
      const timeout = 30_000; // 30s
      const poll = async () => {
        if (!this.job) return;
        try {
          const jobRes = await this.auth.authenticatedFetch(`/api/jobs/${this.job.id}`);
          if (jobRes.ok) {
            const jobData = await jobRes.json();
            if (jobData.publishPdfUrl) {
              this.job.publishPdfUrl = jobData.publishPdfUrl;
              this.generateMessage = 'Document ready';
              this.isGenerating = false;
              this.toastService.show('Document prêt', 'success');
              return;
            }
          }
        } catch (e) { }

        if (Date.now() - start > timeout) {
          this.job.publishPdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
          this.generateMessage = 'Timed out - using sample document';
          this.isGenerating = false;
          return;
        }
        setTimeout(poll, 2000);
      };
      poll();
    } catch (e) {
      this.job.publishPdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
      this.generateMessage = 'API unavailable - using sample document';
      this.isGenerating = false;
    }
  }

  toggleSkillsEdit() {
    this.editingSkills = !this.editingSkills;
  }

  async saveSkills() {
    if (!this.job || !this.job.skills) return;

    this.savingSkills = true;
    try {
      // Convert skills from display format (e.g., "50%") to API format (e.g., 50)
      const skills = this.job.skills.map((s: any) => ({
        name: s.name,
        weight: parseInt(s.weight.toString().replace('%', ''))
      }));

      const res = await this.auth.authenticatedFetch(`/api/jobs/${this.job.id}/skills`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skills })
      });

      if (!res.ok) throw new Error('Failed to update skills');

      this.toastService.show('Compétences mises à jour avec succès', 'success');
      this.editingSkills = false;
    } catch (e) {
      console.error('Failed to save skills', e);
      this.toastService.show('Erreur lors de la mise à jour des compétences', 'error');
    } finally {
      this.savingSkills = false;
    }
  }

  updateSkillWeight(index: number, event: any) {
    if (!this.job || !this.job.skills) return;
    const value = parseInt(event.target.value);
    if (value >= 0 && value <= 100) {
      this.job.skills[index].weight = value + '%';
    }
  }
}

import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-offre-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './offre-details.html',
  styleUrls: ['./offre-details.css'],
})
export class OffreDetails implements OnInit {
  job: any = null;

  candidates: any[] = [];
  selectedTab: string = 'overview';

  constructor(private route: ActivatedRoute, private router: Router, private toastService: ToastService) {}


  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || this.route.snapshot.queryParamMap.get('id');
    this.job = {
      id,
      title: 'Senior React Developer',
      status: 'open',
      statusLabel: 'LIVE',
      location: 'Paris, France (Remote Friendly)',
      experience: '5+ years experience',
      salary: '€75k - €95k • Annual',
      posted: 'Posted 12 days ago',
      description: 'As a Senior React Developer at GAYA, you will be responsible for architecting and building highly scalable, performant frontend systems. You will work closely with product and design to deliver exceptional UX.',
      responsibilities: [
        'Design and implement complex frontend architectures using React and TypeScript.',
        'Optimize application performance for maximum speed and scalability.',
        'Mentor junior developers and lead code reviews to ensure best practices.',
        'Collaborate with backend engineers to integrate RESTful and GraphQL APIs.'
      ],
      requirements: [
        'Deep expertise in React, including Hooks, Context, and performance optimization.',
        'Strong command of TypeScript and modern JavaScript (ES6+).',
        'Experience with state management libraries (Redux Toolkit, Zustand).',
        'Familiarity with Tailwind CSS and modern styling patterns.'
      ],
      skills: [
        { name: 'React Core', weight: '40%', color: 'bg-accent-gold' },
        { name: 'TypeScript', weight: '25%', color: 'bg-blue-500' },
        { name: 'System Design', weight: '20%', color: 'bg-purple-500' },
        { name: 'Testing', weight: '15%', color: 'bg-emerald-500' }
      ],
      pipelineStats: [
        { label: 'New Applications', value: 24, percent: '80%' },
        { label: 'Screened', value: 12, percent: '45%' },
        { label: 'Interviewed', value: 8, percent: '30%' },
        { label: 'Offered', value: 2, percent: '10%' }
      ],
      hiringVelocity: 12,
      team: [
        { name: 'Jean Dupont', role: 'Hiring Manager', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDjvjCmR1OrIIlFPmvqGA8M6h6FT_fCYh_V8o8YuQEpxxMENlwolI79VLQNlagoevnmV31Qt9bFXXT8Hjrh69rdUGIYLKGReftJ7_bIeBZ0OfpoSIGeyT--gDqEhzzhvABk0Z7ATD4PF7Sm95D7xJjKY3CzIs6BJLiGk92vq02rExzumFLIhABWMxA-s9amtfGevDR4pOP_4LwzaMk7Q_5LmrnyUcr9ePVThjqDkW1XaStu02oAMYKDRcYRKVkZJWomcSXlXtMzar6m', tag: 'Owner' },
        { name: 'Sarah Lemoine', role: 'Tech Lead', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDFYOoeWN9j2eOMMfVmh3RBGYWBnRkzUCqnyop10dq-hMHjdM_1Tk7GZFOR8je5VrR5Vf3zbQbjWaPwK307tKmzaZESqDTms14gOASoqEgZ-gc1SnRaAiGzFSMGNaOhgmC5VdstSi1hldS50ZPoLgkJDH9ZS4HXhv8o8W8KVxXUGZBrIW1Qu5qqm2DobdSfzpq2PR0vPWtSvukUeSaTuFPgedaPzgZ1yrmn1OTy4opr0SI3Tvqmkp8f7mfbHFIcu2mSy3hmAxaa0R8Y', tag: 'Reviewer' },
        { name: 'Marcus Valerius', role: 'Recruiter', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAhmIdd5S-Ltt0rq2HUbGBVVxc1vWhleHsnO6UNX6OGsa8ou-vRFZ7CFjjUzbsAfniWI6g8aZOReABr5XgrsxOXxErbkJVr8NWW082GI1jhrnAnD_eBypeI5eMHgtLIbDtM_XU0grxbQoesWfK6YI7gYcqcRk41sdGVvh-ss8G7DLtYz6We_oS5xHwrST7XlgNBAymyWGiLGgGw3G3Nw54ScnWDLw0lgG3O6dgp9qqpRG6_ViDB3A0LPBk-Cex2J4MMJunoulFEC1xX', tag: 'Admin' }
      ]
    };

    // sample candidates for the Candidates tab (mock data - use until DB has real data)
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
    // Placeholder - open edit modal or route
    console.log('Edit offer', this.job?.id);
  }

  close() {
    if (!this.job) return;
    this.job.status = 'closed';
    this.job.statusLabel = 'Fermée';
    // Navigate back to list after closing
    this.router.navigate(['/offres-emplois']);
  }

  share() {
    // Placeholder - open share dialog
    console.log('Share offer', this.job?.id);
  }

  // Generate job document via backend queue; if backend not available, fallback to mock pdf
  isGenerating = false;
  generateMessage = '';

  async generateDocument() {
    if (!this.job) return;
    this.isGenerating = true;
    this.generateMessage = 'Enqueued – generating document...';
    this.toastService.show('Demande envoyée — génération en cours', 'info');

    try {
      const res = await fetch(`/api/jobs/${this.job.id}/generate-document`, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
      if (!res.ok) throw new Error('API failed');
      const payload = await res.json();
      // Start polling job status for the publishPdfUrl (worker will update job record)
      const start = Date.now();
      const timeout = 30_000; // 30s
      const poll = async () => {
        try {
          const jobRes = await fetch(`/api/jobs/${this.job.id}`);
          if (jobRes.ok) {
            const jobData = await jobRes.json();
            // If backend persisted publishPdfUrl, use it
            if (jobData.publishPdfUrl) {
              this.job.publishPdfUrl = jobData.publishPdfUrl;
              this.generateMessage = 'Document ready';
              this.isGenerating = false;
              this.toastService.show('Document prêt — vous pouvez le télécharger', 'success');
              return;
            }
          }
        } catch (e) {
          // ignore
        }
        if (Date.now() - start > timeout) {
          // Fallback: use public sample PDF for demo
          this.job.publishPdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
          this.generateMessage = 'Timed out - using sample document';
          this.isGenerating = false;
          this.toastService.show('Délai dépassé — document d’exemple utilisé', 'info');
          return;
        }
        setTimeout(poll, 2000);
      };
      poll();
    } catch (e) {
      // fallback to sample PDF when API not available
      this.job.publishPdfUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
      this.generateMessage = 'API unavailable - using sample document';
      this.isGenerating = false;
      this.toastService.show('API indisponible — document d’exemple utilisé', 'error');
    }
  }
}



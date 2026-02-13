import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-candidats',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './candidats.html',
  styleUrls: ['./candidats.css'],
})
export class Candidats implements OnInit {
  showFilters = false;
  candidates: any[] = [];
  isLoading = false;

  // Mock data preserved from static HTML
  private localCandidates = [
    {
      id: 'm1',
      name: 'Alice Martin',
      role: 'Senior Frontend Dev',
      location: 'London, UK',
      exp: '5y Exp',
      score: 92,
      initials: 'AM',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBs2dc2M80JvKaPfFqlSn46Q_nwFa3b9BQ-sQpAMxSmFO2hpLYph632bjIG7FqMskrnXXL3VsAU6ECTpuOAR_sbQsrER_wT1ZbyXzj7XS-XdVWCaPUYOtSYICq6JH5e9UYVjoBvmYGv1Boah3xdZHYhXqjv8B7700mVsKKvyAqQPBElR7lzWr_szm4fmyVL5aeARb4bOitIJvLqjD5qJYcI6DofKNjaKNhuZqbpzGv8rj9nca4lyogYmzHU5MZdh6C7nnX22pG5KyJ_',
      skills: ['React', 'TypeScript', 'Node'],
      color: 'blue'
    },
    {
      id: 'm2',
      name: 'Marcus Johnson',
      role: 'Product Designer',
      location: 'Berlin, DE',
      exp: '4y Exp',
      score: 87,
      initials: 'MJ',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB0A3XoIHx-6GjADVzTWIReOZsdbvipFOyzshwTTYbz29636sf6qAjshX_fYx6IYgVfvBnEUF7cQ8TM9mrAdZGxNNqi_dahx7IoJHD-jzitrNHDdEcbP3LUzwyb8SxU9tzjj9uk8mwzhhzCqZOx9D6TyYLDKITpK1R8HFS2de6aIv7ibbJyxV1JHwFU3OuBb1SwWBDga0ydJ-clsDFxg7HoyA6-_-fMnYWJbE7Rhw43KhrzgpAmY0cwFUIoQOMsuv4kx52oFiqmMzuG',
      skills: ['Figma', 'Prototyping', 'UI/UX'],
      color: 'purple'
    },
    {
      id: 'm3',
      name: 'Elena Silva',
      role: 'Backend Engineer',
      location: 'Madrid, ES',
      exp: '3y Exp',
      score: 79,
      initials: 'ES',
      img: null,
      skills: ['Python', 'Django', 'AWS'],
      color: 'emerald'
    },
    {
      id: 'm4',
      name: 'David Kim',
      role: 'Full Stack Dev',
      location: 'Remote',
      exp: '6y Exp',
      score: 95,
      initials: 'DK',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDTjWU3scrL2cemhHStVuYn2E09ODZLXIabl-miRUmndYzOCyJhk-T36vKdtAGuvCfEuVth3jogbJYuesirVbp9QQQ6HSuKJN2yiALsxWDYybnZ3k-kWtcWCuDi5wkxd_DnSFCyh5t3mnoSPE2smU5RAMNuUI83y4lC2a_iL9Dt7KAeuIuSeM7LZdOiRzCbLjEY3e2cu4RDBZ5F-MEcYOJSp7npMiz2GDm_vOTfjPClog_gQGYFN2wxCggVSMq5-LbsMuTERFWL_XfJ',
      skills: ['React', 'Go', 'Postgres'],
      color: 'orange'
    },
    {
      id: 'm5',
      name: 'Sarah Chen',
      role: 'Product Manager',
      location: 'New York, USA',
      exp: '7y Exp',
      score: 74,
      initials: 'SC',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCiK3WrbiDn3v_R8ESoEOi755-muCwYDmjDBnmTfI5TvGbbSAr9AWW7Mi6L-pvwGVh7EtddmjJd_qL5wHb13PUSg3r7NuXfFwYXGZdblA29iaFF8sQBsuaJNWB-8OOnoz0CqKOIA_qIzm_OuhONfwftW5mV4NgZNX9350T5u26ZuoBGfxSoCqSL4QuABnuP72cd8COS4ZwKIsmgDlX7B_ivV9s-n9wTzxn5Z3020zsXc9vB6mBTcoGyQFFK1H4eQ8A7oDPX4KkqSUbh',
      skills: ['Agile', 'Strategy', 'Jira'],
      color: 'rose'
    },
    {
      id: 'm6',
      name: 'Mike Jones',
      role: 'DevOps Engineer',
      location: 'London, UK',
      exp: '4y Exp',
      score: 82,
      initials: 'MJ',
      img: null,
      skills: ['Docker', 'K8s', 'Terraform'],
      color: 'indigo'
    }
  ];

  constructor(private auth: AuthService) { }

  async ngOnInit() {
    this.candidates = [...this.localCandidates]; // Start with mocks
    await this.loadCandidates();
  }

  async loadCandidates() {
    this.isLoading = true;
    try {
      const res = await this.auth.authenticatedFetch('/api/candidates');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const mapped = data.map((c: any) => ({
            id: c.id,
            name: c.firstName ? `${c.firstName} ${c.lastName}` : (c.email || 'Candidate'),
            role: c.currentRole || 'Applicant',
            location: c.location || 'Unknown',
            exp: c.experienceYears ? `${c.experienceYears}y Exp` : '',
            score: c.gayaScore || Math.floor(Math.random() * (99 - 70) + 70), // Fallback score if missing
            initials: (c.firstName?.[0] || '') + (c.lastName?.[0] || ''),
            img: null, // Avatar usually needs a separate field or generated
            skills: Array.isArray(c.skills) ? c.skills : (c.skills ? [c.skills] : []),
            color: 'blue' // Default color
          }));

          // Merge: Put API candidates first, then mocks
          this.candidates = [...mapped, ...this.localCandidates];
        }
      }
    } catch (e) {
      console.warn('Failed to load candidates from API, using mocks only', e);
    } finally {
      this.isLoading = false;
    }
  }

  toggleFilters() {
    this.showFilters = !this.showFilters;
  }

  closeFilters() {
    this.showFilters = false;
  }
}

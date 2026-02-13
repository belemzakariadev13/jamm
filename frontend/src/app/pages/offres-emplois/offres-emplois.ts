import { Component, OnInit, ChangeDetectorRef, NgZone, ApplicationRef, Inject, PLATFORM_ID, OnDestroy, AfterViewInit } from '@angular/core';
import { firstValueFrom, Subscription } from 'rxjs';
import { filter, take } from 'rxjs/operators';
import { Router, ActivatedRoute, NavigationEnd } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-offres-emplois',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './offres-emplois.html',
  styleUrls: ['./offres-emplois.css'],
})
export class OffresEmplois implements OnInit, AfterViewInit, OnDestroy {
  loading = false;
  // Start with no jobs for SSR to avoid hydration mismatch; client will fill from API
  jobs: any[] = [];
  isBrowser = false;

  // Pagination
  pageSize = 10;
  currentPage = 1;

  // Local mock templates appended after API jobs when present
  private localTemplates = [
    { id: '1', title: 'Senior React Developer', location: 'Paris, France (Hybride)', type: 'CDI', mode: 'Hybride', posted: 'Publié le 12 Oct', candidates: 24, newCandidates: 12, rating: 4.8, status: 'open', statusLabel: 'Ouverte' },
    { id: '2', title: 'Product Manager', location: 'Lyon, France', type: 'Temps plein', mode: 'Présentiel', posted: 'Publié le 05 Sept', candidates: 45, newCandidates: 0, rating: 4.6, status: 'closed', statusLabel: 'Fermée' },
    { id: '3', title: 'UX/UI Designer', location: 'Télétravail', type: 'Freelance', mode: 'Télétravail', posted: 'Publié hier', candidates: 8, newCandidates: 3, rating: 4.5, status: 'open', statusLabel: 'Ouverte' }
  ];


  constructor(private auth: AuthService, private toast: ToastService, private router: Router, private route: ActivatedRoute, private cdr: ChangeDetectorRef, private ngZone: NgZone, private appRef: ApplicationRef, @Inject(PLATFORM_ID) private platformId: any) { }

  private routerSub?: Subscription;

  ngOnInit(): void {
    this.isBrowser = isPlatformBrowser(this.platformId);

    // If server-render produced .group cards but client-side state is empty,
    // read minimal job info from the DOM so the list doesn't disappear on hydration/refresh.
    if (this.isBrowser && (!this.jobs || this.jobs.length === 0)) {
      try {
        const domJobs = Array.from(document.querySelectorAll('.group')) as HTMLElement[];
        if (domJobs && domJobs.length) {
          const parsed = domJobs.map(el => {
            const titleEl = el.querySelector('h3');
            const manageLink = el.querySelector('a[href*="/offres/"]') as HTMLAnchorElement | null;
            const idFromHref = manageLink ? (manageLink.getAttribute('href') || '').split('/').pop() : null;
            return {
              id: idFromHref || `ssr-${Math.random().toString(36).slice(2, 8)}`,
              title: titleEl ? titleEl.textContent?.trim() : 'Offre',
              location: el.querySelector('.material-symbols-outlined + span') ? (el.querySelector('.material-symbols-outlined + span') as HTMLElement).innerText : '—',
              type: '—',
              posted: '—',
              candidates: 0,
              newCandidates: 0,
              rating: 0,
              status: 'open',
              statusLabel: 'Ouverte'
            };
          });
          if (parsed.length > 0) {
            this.jobs = parsed;
          }
        }
      } catch (e) { /* non-fatal */ }
    }

    // read pagination from query param if present
    this.route.queryParams.subscribe(params => {
      if (this.isBrowser && params) {
        const page = parseInt(params['page'], 10);
        if (!isNaN(page) && page > 0) this.currentPage = page;
        if (params['refetch']) this.fetchJobs();
      }
    });

    if (this.isBrowser) {
      this.fetchJobs();
    }

    // When navigating back to this route, ensure jobs are fetched and rendered
    this.routerSub = this.router.events.subscribe(evt => {
      if (evt instanceof NavigationEnd && this.isBrowser) {
        const url = evt.urlAfterRedirects || (evt as any).url || '';
        if (url.includes('offres-emplois') || url.includes('/offres')) {
          if (!this.jobs || this.jobs.length === 0) {
            this.fetchJobs();
          }
        }
      }
    });
  }

  ngAfterViewInit(): void {
    // As a fallback, ensure jobs are fetched once the view is initialized
    if (this.isBrowser && (!this.jobs || this.jobs.length === 0)) {
      this.fetchJobs();
    }
  }

  ngOnDestroy(): void {
    try { this.routerSub?.unsubscribe(); } catch (e) { /* ignore */ }
  }

  async fetchJobs() {
    // Prevent overlapping fetches
    if (this.loading) return;
    this.loading = true;
    const token = this.auth.getAccessToken();
    try {
      const res = await this.auth.authenticatedFetch('/api/jobs?all=true');
      if (!res.ok) throw new Error('Impossible de récupérer les offres');
      const data = await res.json().catch(() => null);
      console.debug('[Offres] fetched data length', (data || []).length);
      // map backend jobs to UI-friendly shape
      let apiJobs = (data || []).map((j: any) => ({
        id: j.id,
        title: j.title || 'Sans titre',
        location: j.workLocation || j.location || '—',
        // Show contract type (CDI/CDD/Stage) and surface the work mode (Télétravail/Hybride/Présentiel)
        type: j.contractType ? `${j.contractType}` : (j.type || '—'),
        mode: j.workMode || '—',
        posted: j.postedAt ? new Date(j.postedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) : 'Publié récemment',
        candidates: j.pipelineStats?.candidates || 0,
        newCandidates: j.pipelineStats?.new || 0,
        rating: j.rating || 0,
        status: (j.status || '').toLowerCase() === 'open' || (j.status || '').toUpperCase() === 'OPEN' ? 'open' : 'closed',
        statusLabel: (j.status === 'OPEN' ? 'Ouverte' : (j.status === 'CLOSED' ? 'Fermée' : (j.status || ''))),
        _sortDate: j.postedAt ? new Date(j.postedAt).getTime() : (j.createdAt ? new Date(j.createdAt).getTime() : 0)
      }));

      // Sort by most recent (postedAt or createdAt) first
      apiJobs = apiJobs.sort((a: any, b: any) => (b._sortDate || 0) - (a._sortDate || 0));

      const apiIds = new Set(apiJobs.map((j: any) => j.id));
      // If we have API jobs, prefer them (and append mocks only if they are not duplicates)
      if (apiJobs.length > 0) {
        const merged = [...apiJobs.map((j: any) => { const { _sortDate, ...rest } = j; return rest; }), ...this.localTemplates.filter((local: any) => !apiIds.has(local.id))];

        // Wait for Angular stability (hydration/SSR tick) then assign inside NgZone to ensure view updates
        try {
          await firstValueFrom(this.appRef.isStable.pipe(filter(v => !!v), take(1)));
          this.ngZone.run(() => {
            this.jobs = merged;
            try { this.cdr.detectChanges(); } catch (e) { }
            try { this.appRef.tick(); } catch (e) { }
            // As a safety, schedule another detection/tick shortly after to handle hydration timing edge cases
            setTimeout(() => {
              try { this.cdr.detectChanges(); } catch (e) { }
              try { this.appRef.tick(); } catch (e) { }
            }, 50);

            // Fallback for stubborn hydration: if after a short delay no .group nodes are present, inject a safe minimal DOM
            setTimeout(() => {
              try {
                if (!this.isBrowser) return;
                const rendered = document.querySelectorAll('.group');
                if (rendered && rendered.length === 0 && this.jobs && this.jobs.length > 0) {
                  const container = document.querySelector('.flex.flex-col.gap-4');
                  if (container) {
                    const escape = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                    container.innerHTML = this.jobs.map(j => {
                      const statusBarClass = (j.status === 'open') ? 'bg-green-500' : 'bg-slate-400';
                      const statusBadge = (j.status === 'open') ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-slate-100 text-slate-600 border border-slate-200';
                      return `\n  <div class="group bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] border border-transparent hover:border-primary/10 transition-all duration-300 relative overflow-hidden cursor-pointer">\n    <div class="absolute left-0 top-0 bottom-0 w-1.5 ${statusBarClass}"></div>\n    <div class="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">\n      <div class="flex-1">\n        <div class="flex items-center gap-3 mb-2">\n          <span class="px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${statusBadge}">${escape(j.statusLabel || '')}</span>\n          <span class="flex items-center gap-1 text-amber-500 text-xs font-bold bg-amber-50 px-2 py-1 rounded-lg border border-amber-100">\n            <span class="material-symbols-outlined text-[14px]">star</span> ${escape(String(j.rating || 0))}\n          </span>\n        </div>\n        <h3 class="text-xl font-bold text-slate-900 group-hover:text-primary transition-colors">${escape(j.title)}</h3>\n        <div class="flex items-center gap-4 mt-2 text-slate-500 text-sm">\n          <span class="flex items-center gap-1.5"><span class="material-symbols-outlined text-lg">location_on</span> ${escape(j.location || '—')}</span>\n          <span class="w-1 h-1 rounded-full bg-slate-300"></span>\n          <span class="flex items-center gap-1.5"><span class="material-symbols-outlined text-lg">schedule</span> ${escape(j.posted || '')}</span>\n          <span class="w-1 h-1 rounded-full bg-slate-300"></span>\n          <span class="flex items-center gap-1.5"><span class="material-symbols-outlined text-lg">work</span> ${escape(j.type || '—')}${j.mode ? ' • ' + escape(j.mode) : ''}</span>\n        </div>\n      </div>\n\n      <div class="flex items-center gap-6 w-full md:w-auto border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-6">\n        <div class="flex items-center gap-6 w-full md:w-auto md:mr-20">\n          <div class="flex flex-col items-center md:mr-4">\n            <span class="text-2xl font-bold text-slate-900">${escape(String(j.candidates || 0))}</span>\n            <span class="text-xs text-slate-500 font-medium uppercase tracking-wide">Candidats</span>\n          </div>\n          <div class="flex flex-col items-center relative md:mr-2">\n            ${j.newCandidates && j.newCandidates > 0 ? '<div class="absolute -top-2 -right-1.5 size-2.5 rounded-full bg-orange-500 animate-pulse"></div>' : ''}\n            <span class="text-2xl font-bold text-orange-500">${escape(String(j.newCandidates || 0))}</span>\n            <span class="text-xs text-orange-500/80 font-bold uppercase tracking-wide">Nouveaux</span>\n          </div>\n          <div class="hidden md:block w-px h-10 bg-slate-200 mx-2"></div>\n        </div>\n      </div>\n    </div>\n\n    <div class="absolute right-6 bottom-6 md:top-6 md:bottom-auto opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center gap-2">\n      <a href="/offres/${escape(j.id)}" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-lg transition-colors">Gérer</a>\n      <button title="Supprimer l'offre" aria-label="Delete job" class="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-bold transition-colors">\n        <span class="material-symbols-outlined">delete</span>\n      </button>\n    </div>\n  </div>`;
                    }).join('');
                    const countEl = document.querySelector('div.mt-2 strong');
                    if (countEl) countEl.textContent = String(this.jobs.length);
                  }
                }
              } catch (e) { /* non-fatal */ }
            }, 120);
          });
        } catch (err) {
          // Fallback: assign directly if waiting for stability fails
          this.ngZone.run(() => {
            this.jobs = merged;
            try { this.cdr.detectChanges(); } catch (e) { }
            try { this.appRef.tick(); } catch (e) { }
            setTimeout(() => {
              try { this.cdr.detectChanges(); } catch (e) { }
              try { this.appRef.tick(); } catch (e) { }
            }, 50);
          });
        }

      } else {
        console.debug('[Offres] no API jobs returned; keeping local mock jobs');
      }

      console.debug('[Offres] final jobs length', this.jobs.length);

      // clamp current page if necessary after loading jobs
      if (this.currentPage > this.totalPages()) this.currentPage = this.totalPages();

      // In zone-less / hydration scenario change detection might not run automatically after async operations
      // Ensure view is updated
      try { this.cdr.detectChanges(); } catch (err) { /* ignore in environments where cdr isn't available */ }
    } catch (e: any) {
      console.error('fetchJobs failed', e);
      this.toast.show(e.message || 'Erreur en récupérant les offres', 'error');
    } finally {
      this.loading = false;
      try { this.cdr.detectChanges(); } catch (err) { /* ignore */ }
    }
  }

  async deleteJob(id: string) {
    if (typeof window !== 'undefined' && !confirm('Voulez-vous vraiment supprimer cette offre ?')) return;

    try {
      const res = await this.auth.authenticatedFetch(`/api/jobs/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Suppression échouée');

      // Update local state
      this.jobs = this.jobs.filter(j => j.id !== id);

      // Adjust pagination if needed
      if (this.currentPage > this.totalPages()) this.currentPage = this.totalPages();

      this.toast.show('Offre supprimée', 'success');
      // Force UI update
      this.cdr.detectChanges();
    } catch (e: any) {
      console.error('Delete failed', e);
      this.toast.show(e.message || 'Erreur lors de la suppression', 'error');
    }
  }

  navigateToJob(id: string) {
    this.router.navigate(['/offres', id]);
  }

  /* ---------- Pagination helpers ---------- */
  displayedJobs() {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.jobs.slice(start, start + this.pageSize);
  }

  totalPages() {
    return Math.max(1, Math.ceil((this.jobs?.length || 0) / this.pageSize));
  }

  pagesArray() {
    return Array.from({ length: this.totalPages() }, (_, i) => i + 1);
  }

  setPage(p: number) {
    const next = Math.min(Math.max(1, p), this.totalPages());
    if (next === this.currentPage) return;
    this.currentPage = next;
    // reflect in URL for deep-linking
    try { this.router.navigate([], { relativeTo: this.route, queryParams: { page: this.currentPage }, queryParamsHandling: 'merge' }); } catch (e) { /* ignore */ }
  }

  prevPage() { if (this.currentPage > 1) this.setPage(this.currentPage - 1); }
  nextPage() { if (this.currentPage < this.totalPages()) this.setPage(this.currentPage + 1); }

  displayStart() { return this.jobs.length === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1; }
  displayEnd() { return Math.min(this.jobs.length, this.currentPage * this.pageSize); }
}


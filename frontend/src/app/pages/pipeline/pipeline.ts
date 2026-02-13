import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-pipeline',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pipeline.html',
  styleUrl: './pipeline.css',
})
export class Pipeline implements OnInit {
  jobId: string | null = null;

  // Local representation of columns and items (simple prototype)
  columns: Array<{ id: string; title: string; count?: number; stageId?: string; items: any[] }> = [];

  // Drag state
  dragging: any = null;
  dragSource = { colIndex: -1, itemIndex: -1 };
  dragOverCol: number | null = null;

  // Accessibility live announcements
  liveMessage: string = '';

  constructor(private auth: AuthService) {
    // Initialize prototype columns and items as a fallback
    this.columns = [
      {
        id: 'new', title: 'Nouveaux', count: 12, stageId: 'stage-new', items: [
          { id: 'p1', name: 'Alexandre Dubois', sub: 'Applied 2d ago', score: 94 },
          { id: 'p2', name: 'Sarah Meyer', sub: 'Applied 5h ago', score: 78 }
        ]
      },
      {
        id: 'review', title: 'À évaluer', count: 8, stageId: 'stage-review', items: [
          { id: 'p3', name: 'Julien Lefebvre', sub: 'In review', score: 89 }
        ]
      },
      {
        id: 'shortlist', title: 'Shortlist', count: 5, stageId: 'stage-shortlist', items: [
          { id: 'p4', name: 'Emma Watson', sub: 'Top Match', score: 98 }
        ]
      },
      {
        id: 'interview', title: 'Entretien', count: 3, stageId: 'stage-interview', items: [
          { id: 'p5', name: 'Thomas Martin', sub: 'Culture Fit', score: 82 }
        ]
      },
      {
        id: 'offered', title: 'Offre envoyée', count: 2, stageId: 'stage-offer', items: [
          { id: 'p6', name: 'Lucas Bernard', sub: 'Sent 1d ago', score: 91 }
        ]
      },
      {
        id: 'hired', title: 'Embauché', count: 1, stageId: 'stage-hired', items: [
          { id: 'p7', name: 'Clara Petit', sub: 'Hired on Oct 1', score: null }
        ]
      }
    ];
  }

  async ngOnInit() {
    try {
      // Load a job and its pipeline stages/items. We pick the first job returned as a sensible default (seed job exists in dev).
      // Use authenticated fetch
      const res = await this.auth.authenticatedFetch('/api/jobs');
      if (!res.ok) throw new Error('Failed to fetch jobs');
      const jobs: any = await res.json();

      if (Array.isArray(jobs) && jobs.length > 0) {
        const job = jobs[0];
        this.jobId = job.id;
        await this.loadPipeline();
      }
    } catch (e) {
      // Keep prototype columns (already set in constructor) if the backend call fails
      console.warn('Could not load pipeline from backend, using prototype', e);
    }
  }

  // Load canonical pipeline from backend (stages + items ordered by position)
  async loadPipeline() {
    if (!this.jobId) return;
    try {
      const stagesRes = await this.auth.authenticatedFetch(`/api/pipeline/jobs/${this.jobId}/stages`);
      const itemsRes = await this.auth.authenticatedFetch(`/api/pipeline/jobs/${this.jobId}/items`);

      if (!stagesRes.ok || !itemsRes.ok) throw new Error('Failed to fetch pipeline data');

      const stages: any = await stagesRes.json();
      const items: any = await itemsRes.json();

      // Map stages to columns and attach items (items expected ordered by position)
      this.columns = (stages || []).map((s: any) => ({
        id: s.id,
        title: s.name,
        count: 0,
        stageId: s.id,
        items: (items || []).filter((it: any) => it.stageId === s.id).map((it: any) => ({
          id: it.id,
          backendId: it.id,
          name: it.application?.candidate?.name || (it.application?.candidate?.firstName ? `${it.application.candidate.firstName} ${it.application.candidate.lastName}` : 'Candidate'),
          sub: it.application?.candidate?.email || '',
          score: it.application?.score ?? null,
          meta: it.meta ?? null,
          avatar: it.application?.candidate?.avatarUrl ?? null
        }))
      }));

      this.columns.forEach(c => (c.count = c.items.length));
    } catch (e) {
      console.warn('Could not refresh pipeline from backend', e);
    }
  }

  onDragStart(ev: DragEvent, item: any, colIndex: number, itemIndex: number) {
    this.dragging = item;
    this.dragSource = { colIndex, itemIndex };
    ev.dataTransfer?.setData('text/plain', item.id);
    ev.dataTransfer!.effectAllowed = 'move';
  }

  onDragEnd(ev: DragEvent) {
    // Ensure we always clear transient drag state even if drop does not fire
    this.dragging = null;
    this.dragSource = { colIndex: -1, itemIndex: -1 };
    this.dragOverCol = null;
  }

  onDragOver(ev: DragEvent, colIndex: number) {
    ev.preventDefault();
    this.dragOverCol = colIndex;
    ev.dataTransfer!.dropEffect = 'move';
  }

  onDragLeave(ev: DragEvent, colIndex: number) {
    // Clear visual state when leaving a column
    if (this.dragOverCol === colIndex) this.dragOverCol = null;
  }

  async onDrop(ev: DragEvent, toColIndex: number) {
    ev.preventDefault();
    const itemId = ev.dataTransfer?.getData('text/plain');
    let from = this.dragSource;
    const item = this.dragging;
    this.dragOverCol = null;

    if (!item) return;

    // If the stored indices are invalid (stale) try to find the item by id
    const located = (from.colIndex === -1 || !this.columns[from.colIndex] || this.columns[from.colIndex].items[from.itemIndex] !== item);
    if (located) {
      let found = false;
      for (let ci = 0; ci < this.columns.length; ci++) {
        const idx = this.columns[ci].items.findIndex(it => (it.id && item.id && it.id === item.id) || (it.backendId && item.backendId && it.backendId === item.backendId));
        if (idx !== -1) {
          from = { colIndex: ci, itemIndex: idx };
          found = true;
          break;
        }
      }
      if (!found) {
        // nothing to do
        this.dragging = null;
        this.dragSource = { colIndex: -1, itemIndex: -1 };
        return;
      }
    }

    // Remove from source
    const [removed] = this.columns[from.colIndex].items.splice(from.itemIndex, 1);

    // Insert into destination (end of column)
    this.columns[toColIndex].items.push(removed);

    // Optionally update counts
    this.columns[from.colIndex].count = (this.columns[from.colIndex].items?.length ?? 0);
    this.columns[toColIndex].count = (this.columns[toColIndex].items?.length ?? 0);

    // Persist change if the item has a backend pipeline item id (assumed to be item.id)
    try {
      const backendId = item.backendId || item.id;
      const toStageId = this.columns[toColIndex].stageId;
      if (backendId && toStageId) {
        await this.auth.authenticatedFetch(`/api/pipeline/items/${backendId}/move`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ toStageId, position: this.columns[toColIndex].items.length - 1 })
        });
        // Refresh canonical state from server to ensure positions are consistent and survive reloads
        await this.loadPipeline();
      }
      // Accessibility announcement
      this.liveMessage = `${removed.name || 'Candidate'} moved to ${this.columns[toColIndex].title}`;
    } catch (e) {
      console.error('Failed to persist pipeline move, reverting locally', e);
      // revert local change on error: move back
      this.columns[toColIndex].items.pop();
      this.columns[from.colIndex].items.splice(from.itemIndex, 0, removed);
      this.columns[from.colIndex].count = (this.columns[from.colIndex].items?.length ?? 0);
      this.columns[toColIndex].count = (this.columns[toColIndex].items?.length ?? 0);
      this.liveMessage = `Failed to move ${removed.name || 'candidate'}`;
    } finally {
      this.dragging = null;
      this.dragSource = { colIndex: -1, itemIndex: -1 };
    }
  }


  // Accessibility: keyboard move (move selected item to next column)
  moveItemKeyboard(colIndex: number, itemIndex: number, direction: number) {
    const item = this.columns[colIndex].items[itemIndex];
    const to = colIndex + direction;
    if (to < 0 || to >= this.columns.length) return;
    // Remove locally and insert at end of destination
    const [removed] = this.columns[colIndex].items.splice(itemIndex, 1);
    this.columns[to].items.push(removed);
    this.columns[colIndex].count = this.columns[colIndex].items.length;
    this.columns[to].count = this.columns[to].items.length;
  }

  async onCardKeydown(ev: KeyboardEvent, colIndex: number, itemIndex: number) {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    const direction = ev.key === 'ArrowRight' ? 1 : -1;
    const item = this.columns[colIndex].items[itemIndex];
    if (!item) return;

    // perform local move optimistically
    const from = { colIndex, itemIndex };
    const [removed] = this.columns[colIndex].items.splice(itemIndex, 1);
    const toCol = colIndex + direction;
    this.columns[toCol].items.push(removed);
    this.columns[colIndex].count = this.columns[colIndex].items.length;
    this.columns[toCol].count = this.columns[toCol].items.length;

    // Persist
    try {
      const backendId = item.backendId || item.id;
      const toStageId = this.columns[toCol].stageId;
      if (backendId && toStageId) {
        await this.auth.authenticatedFetch(`/api/pipeline/items/${backendId}/move`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ toStageId, position: this.columns[toCol].items.length - 1 })
        });
        await this.loadPipeline();
      }
      this.liveMessage = `${removed.name || 'Candidate'} moved to ${this.columns[toCol].title}`;
    } catch (e) {
      console.error('Failed to persist keyboard move, reverting', e);
      // revert
      this.columns[toCol].items.pop();
      this.columns[colIndex].items.splice(itemIndex, 0, removed);
      this.columns[colIndex].count = this.columns[colIndex].items.length;
      this.columns[toCol].count = this.columns[toCol].items.length;
      this.liveMessage = `Failed to move ${removed.name || 'candidate'}`;
    }
  }
}

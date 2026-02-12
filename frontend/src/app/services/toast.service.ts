import { Injectable } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private container: HTMLElement | null = null;

  private get isBrowser() {
    return typeof window !== 'undefined' && typeof document !== 'undefined';
  }

  private ensureContainer(): HTMLElement | null {
    if (!this.isBrowser) return null;
    if (this.container) return this.container;
    this.container = document.createElement('div');
    this.container.style.position = 'fixed';
    this.container.style.top = '16px';
    this.container.style.right = '16px';
    this.container.style.zIndex = '9999';
    this.container.style.display = 'flex';
    this.container.style.flexDirection = 'column';
    this.container.style.gap = '8px';
    document.body.appendChild(this.container);
    return this.container;
  }

  show(message: string, type: ToastType = 'info', timeout = 5000) {
    // If not in browser (SSR), fallback to console logging to avoid runtime errors
    if (!this.isBrowser) {
      switch (type) {
        case 'success':
          console.info('[toast:success]', message);
          break;
        case 'error':
          console.error('[toast:error]', message);
          break;
        default:
          console.log('[toast:info]', message);
          break;
      }
      return;
    }

    const c = this.ensureContainer();
    if (!c) return; // extra safety

    const el = document.createElement('div');
    el.textContent = message;
    el.style.padding = '10px 14px';
    el.style.borderRadius = '8px';
    el.style.minWidth = '200px';
    el.style.boxShadow = '0 6px 18px rgba(0,0,0,0.12)';
    el.style.color = '#fff';
    el.style.fontWeight = '600';
    el.style.fontSize = '13px';

    switch (type) {
      case 'success':
        el.style.background = '#059669';
        break;
      case 'error':
        el.style.background = '#dc2626';
        break;
      default:
        el.style.background = '#0ea5a4';
        break;
    }

    c.appendChild(el);

    setTimeout(() => {
      el.style.transition = 'opacity 250ms, transform 250ms';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      setTimeout(() => { if (c.contains(el)) c.removeChild(el); }, 300);
    }, timeout);
  }
}

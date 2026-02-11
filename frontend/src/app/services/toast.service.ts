import { Injectable } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private container: HTMLElement | null = null;

  private ensureContainer() {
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
    const c = this.ensureContainer();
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
      setTimeout(() => c.removeChild(el), 300);
    }, timeout);
  }
}

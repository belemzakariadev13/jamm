import { Injectable } from '@angular/core';

export interface Recruiter {
  id: string;
  email: string;
  role?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private ACCESS_KEY = 'gaya_access_token';
  private REFRESH_KEY = 'gaya_refresh_token';
  private RECRUITER_KEY = 'gaya_recruiter';

  async login(email: string, password: string) {
    // During local dev, call backend directly to avoid proxy issues. This is safe to remove
    // once the frontend is served with a proxy (ng serve --proxy-config)
    const apiBase = (typeof window !== 'undefined' && window.location.hostname === 'localhost') ? 'http://localhost:3000' : '';

    const res = await fetch(`${apiBase}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Login failed');
    }

    const payload = await res.json();
    this.setSession(payload.accessToken, payload.refreshToken, payload.recruiter);
    return payload;
  }

  private setSession(accessToken: string, refreshToken: string, recruiter: Recruiter) {
    if (accessToken) localStorage.setItem(this.ACCESS_KEY, accessToken);
    if (refreshToken) localStorage.setItem(this.REFRESH_KEY, refreshToken);
    if (recruiter) localStorage.setItem(this.RECRUITER_KEY, JSON.stringify(recruiter));
  }

  logout() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem(this.ACCESS_KEY);
        localStorage.removeItem(this.REFRESH_KEY);
        localStorage.removeItem(this.RECRUITER_KEY);
      }
    } catch (e) {
      // ignore when localStorage isn't available (SSR)
    }
  }

  getAccessToken(): string | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return localStorage.getItem(this.ACCESS_KEY);
    } catch (e) {
      return null;
    }
  }

  getRecruiter(): Recruiter | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      const r = localStorage.getItem(this.RECRUITER_KEY);
      return r ? JSON.parse(r) as Recruiter : null;
    } catch (e) {
      return null;
    }
  }

  isAuthenticated(): boolean {
    try {
      return !!this.getAccessToken();
    } catch (e) {
      return false;
    }
  }
}

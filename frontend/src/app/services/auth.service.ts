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
    const res = await fetch('/api/auth/login', {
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
    localStorage.removeItem(this.ACCESS_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
    localStorage.removeItem(this.RECRUITER_KEY);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_KEY);
  }

  getRecruiter(): Recruiter | null {
    const r = localStorage.getItem(this.RECRUITER_KEY);
    return r ? JSON.parse(r) as Recruiter : null;
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }
}

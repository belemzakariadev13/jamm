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

  getRefreshToken(): string | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return localStorage.getItem(this.REFRESH_KEY);
    } catch (e) {
      return null;
    }
  }

  private parseJwt(token: string | null) {
    if (!token) return null;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const payload = JSON.parse(atob(parts[1]));
      return payload as any;
    } catch (e) {
      return null;
    }
  }

  isAccessTokenValid(): boolean {
    const t = this.getAccessToken();
    if (!t) return false;
    const payload = this.parseJwt(t);
    if (!payload || !payload.exp) return true; // if no exp claim, assume valid
    const now = Math.floor(Date.now() / 1000);
    // consider token valid if it expires in more than 60 seconds
    return payload.exp > (now + 60);
  }

  async refreshIfNeeded(): Promise<boolean> {
    // if access token valid, nothing to do
    if (this.isAccessTokenValid()) {
      console.debug('[AuthService] access token valid, no refresh needed');
      return true;
    }

    const refresh = this.getRefreshToken();
    console.debug('[AuthService] refreshIfNeeded: accessTokenPresent=', !!this.getAccessToken(), 'accessTokenValid=', this.isAccessTokenValid(), 'refreshTokenPresent=', !!refresh);
    if (!refresh) {
      console.debug('[AuthService] no refresh token available');
      return false;
    }

    const apiBase = (typeof window !== 'undefined' && window.location.hostname === 'localhost') ? 'http://localhost:3000' : '';
    try {
      // Use cookie-based refresh: include credentials so browser sends HttpOnly cookie
    const res = await fetch(`${apiBase}/api/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      if (!res.ok) {
        console.debug('[AuthService] refresh failed with status', res.status);
        return false;
      }
      const payload = await res.json();
      console.debug('[AuthService] refresh successful, new tokens set');
      this.setSession(payload.accessToken, payload.refreshToken, payload.recruiter);
      return true;
    } catch (e) {
      console.debug('[AuthService] refresh errored', e);
      return false;
    }
  }

  private setSession(accessToken: string, refreshToken: string | undefined, recruiter: Recruiter) {
    // Keep only access token in local storage; refresh token is stored as HttpOnly cookie (more secure)
    if (accessToken) localStorage.setItem(this.ACCESS_KEY, accessToken);
    if (recruiter) localStorage.setItem(this.RECRUITER_KEY, JSON.stringify(recruiter));
  }

  async logout() {
    try {
      const apiBase = (typeof window !== 'undefined' && window.location.hostname === 'localhost') ? 'http://localhost:3000' : '';
      await fetch(`${apiBase}/api/auth/logout`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' } }).catch(() => {});
    } catch (e) {
      // ignore
    }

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
      // Consider the access token valid only if it exists and hasn't expired
      return this.isAccessTokenValid();
    } catch (e) {
      return false;
    }
  }
}

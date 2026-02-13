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

  // Return the API base URL. In browser on localhost we point to the backend dev port, in SSR (no window) use API_URL env or localhost:3000
  private getApiBase(): string {
    if (typeof window === 'undefined') {
      return (process.env['API_URL'] as string) || 'http://localhost:3000';
    }
    return (window.location.hostname === 'localhost') ? 'http://localhost:3000' : '';
  }

  async login(email: string, password: string) {
    const apiBase = this.getApiBase();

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
      if (typeof window === 'undefined') return null;
      // First, try localStorage (legacy/tests)
      try {
        if (window.localStorage) {
          const v = localStorage.getItem(this.REFRESH_KEY);
          if (v) return v;
        }
      } catch (e) {
        // ignore localStorage read errors
      }

      // Fallback: try reading cookie (for HttpOnly cookie-backed refresh we cannot read HttpOnly directly,
      // but for tests and environments where cookie is non-HttpOnly we can detect it; the server will also
      // accept the cookie when sending requests with credentials:'include')
      try {
        const cookies = (typeof document !== 'undefined' && document.cookie) ? document.cookie.split('; ') : [];
        const found = cookies.find((c) => c.startsWith(this.REFRESH_KEY + '='));
        if (found) return found.split('=')[1] || null;
      } catch (e) {
        // ignore
      }

      return null;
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

  // Promise used as a lock so only one refresh request runs at a time
  private refreshingPromise: Promise<boolean> | null = null;

  async refreshIfNeeded(): Promise<boolean> {
    // if access token valid, nothing to do
    if (this.isAccessTokenValid()) {
      console.debug('[AuthService] access token valid, no refresh needed');
      return true;
    }

    // If another refresh is in-flight, wait for it and return its outcome
    if (this.refreshingPromise) {
      console.debug('[AuthService] waiting for in-flight refresh');
      return this.refreshingPromise;
    }

    console.debug('[AuthService] refreshIfNeeded: accessTokenPresent=', !!this.getAccessToken(), 'accessTokenValid=', this.isAccessTokenValid(), 'refreshTokenPresent=', !!this.getRefreshToken());

    // Acquire the lock and perform the refresh
    this.refreshingPromise = (async () => {
      const apiBase = this.getApiBase();
      try {
        const res = await fetch(`${apiBase}/api/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' } });
        if (!res.ok) {
          console.debug('[AuthService] refresh failed with status', res.status);
          // Clear session and redirect to login in caller if needed
          await this.logout();
          return false;
        }

        // Attempt to parse JSON body (server should return new access token)
        const payload = await res.json().catch(() => null);
        if (!payload || !payload.accessToken) {
          console.debug('[AuthService] refresh did not return access token');
          await this.logout();
          return false;
        }

        this.setSession(payload.accessToken, payload.refreshToken, payload.recruiter);
        console.debug('[AuthService] refresh successful, new tokens set');
        return true;
      } catch (e) {
        console.debug('[AuthService] refresh errored', e);
        await this.logout();
        return false;
      } finally {
        // release lock
        this.refreshingPromise = null;
      }
    })();

    return this.refreshingPromise;
  }

  // Force a refresh (used when an authenticated request receives 401), returns true if refresh succeeded
  private async forceRefresh(): Promise<boolean> {
    // If a refresh is already in flight, wait for it
    if (this.refreshingPromise) return this.refreshingPromise;
    // Otherwise call refreshIfNeeded which will attempt the refresh
    return this.refreshIfNeeded();
  }

  // Wrapper to perform authenticated fetch requests that automatically refresh tokens and retry once on 401
  async authenticatedFetch(input: RequestInfo, init?: RequestInit): Promise<Response> {
    // Ensure we have a valid access token or try to refresh
    await this.refreshIfNeeded();

    const apiBase = this.getApiBase();

    // Build headers and include credentials so cookie-based flows work
    const headers = new Headers(init?.headers as any || {});
    const access = this.getAccessToken();
    if (access) headers.set('Authorization', `Bearer ${access}`);

    const merged: RequestInit = { ...(init || {}), credentials: 'include', headers };
    let res = await fetch(input instanceof Request ? input : (input.toString().startsWith('http') ? input : `${apiBase}${input}`), merged);

    if (res.status !== 401) return res;

    // On 401, try forcing a refresh and retry once
    console.debug('[AuthService] authenticatedFetch: got 401, attempting forceRefresh');
    const refreshed = await this.forceRefresh();
    if (!refreshed) {
      console.debug('[AuthService] authenticatedFetch: refresh failed, logging out');
      await this.logout();
      return res;
    }

    // Retry with new token
    const newAccess = this.getAccessToken();
    if (newAccess) headers.set('Authorization', `Bearer ${newAccess}`);
    merged.headers = headers;
    return fetch(input instanceof Request ? input : (input.toString().startsWith('http') ? input : `${apiBase}${input}`), merged);
  }

  private setSession(accessToken: string, refreshToken: string | undefined, recruiter: Recruiter) {
    // Keep only access token in local storage; refresh token is stored as HttpOnly cookie (more secure)
    if (accessToken) localStorage.setItem(this.ACCESS_KEY, accessToken);
    if (recruiter) localStorage.setItem(this.RECRUITER_KEY, JSON.stringify(recruiter));
  }

  async logout() {
    try {
      const apiBase = this.getApiBase();
      await fetch(`${apiBase}/api/auth/logout`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' } }).catch(() => { });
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

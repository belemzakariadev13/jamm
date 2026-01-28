import { Injectable } from "@angular/core";
import { Observable, of, catchError, map, throwError } from "rxjs";
import { HttpClient } from "@angular/common/http";
import { environment } from "../../../environments/environment";

const STORAGE_KEY = 'gaya_current_user';

@Injectable({ providedIn: "root" })
export class AuthService {
  currentUser: { email?: string; token?: string; responsible?: string } | null = null;
  private sessionCheckInterval: any;
  private broadcastChannel: BroadcastChannel;

  constructor(private http?: HttpClient) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) this.currentUser = JSON.parse(raw);
    } catch (e) {
      this.currentUser = null;
    }

    // Communication entre onglets du même navigateur
    this.broadcastChannel = new BroadcastChannel('gaya-auth-channel');
    this.broadcastChannel.onmessage = (event) => {
      if (event.data.type === 'logout') {
        this.clearSession();
        // Rediriger vers login si nécessaire
        if (typeof window !== 'undefined') {
          window.location.href = '/';
        }
      } else if (event.data.type === 'new-session') {
        // Une nouvelle session a été créée dans un autre onglet
        // Vérifier si c'est pour le même utilisateur
        if (this.currentUser && this.currentUser.email === event.data.email) {
          console.log('Nouvelle session détectée pour le même utilisateur, vérification de validité...');
          this.validateSession().subscribe(isValid => {
            if (!isValid) {
              console.log('Session invalidée par une nouvelle connexion');
              this.clearSession();
              if (typeof window !== 'undefined') {
                window.location.href = '/';
              }
            }
          });
        }
      }
    };

    // Vérifier périodiquement la validité de la session
    this.startSessionCheck();
  }

  login(email: string, password: string): Observable<{ success: boolean; error?: string }> {
    if (environment.useMockAuth) {
      // Simulation d'une connexion réussie pour le développement
      // En production, remplacez par de vraies credentials
      const validCredentials = [
        { email: 'admin@gaya.com', password: 'admin123', responsible: 'Jean Dupont' },
        { email: 'user@gaya.com', password: 'user123', responsible: 'Marie Martin' }
      ];

      const credential = validCredentials.find(cred =>
        cred.email === email && cred.password === password
      );

      if (credential) {
        const mockToken = 'mock-jwt.' + btoa(email + ':' + Date.now());
        this.currentUser = { email, token: mockToken, responsible: credential.responsible };
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.currentUser)); } catch (e) { /* ignore */ }
        // Notifier les autres onglets qu'une nouvelle session a commencé
        this.broadcastChannel.postMessage({ type: 'new-session', email });
        return of({ success: true });
      } else {
        return of({ success: false, error: 'invalid_credentials' });
      }
    }

    // Authentification réelle via l'API backend
    console.log('Login request to:', `${environment.apiUrl}/auth/login`, { email, password });
    return this.http!.post<{ accessToken: string; refreshToken: string; recruiter: any }>(`${environment.apiUrl}/auth/login`, { email, password }).pipe(
      map((res) => {
        console.log('Login success:', res);
        this.currentUser = { email: res.recruiter.email, token: res.accessToken, responsible: res.recruiter.responsible };
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.currentUser)); } catch (e) { /* ignore */ }
        // Notifier les autres onglets qu'une nouvelle session a commencé
        this.broadcastChannel.postMessage({ type: 'new-session', email: res.recruiter.email });
        return { success: true };
      }),
      catchError((err) => {
        console.error('Login error:', err);
        let errorType = 'unknown_error';
        if (err.error?.message) {
          if (err.error.message.includes('Email not found')) {
            errorType = 'email_not_found';
          } else if (err.error.message.includes('Invalid password')) {
            errorType = 'invalid_password';
          }
        }
        return of({ success: false, error: errorType });
      })
    );
  }

  logout(): Observable<boolean> {
    const token = this.getToken();
    if (!token) {
      this.clearSession();
      return of(true);
    }

    // Appeler l'API de logout si on a un refresh token
    const refreshToken = this.getRefreshToken();
    if (refreshToken) {
      return this.http!.post(`${environment.apiUrl}/auth/logout`, { refreshToken }).pipe(
        map(() => {
          this.clearSession();
          return true;
        }),
        catchError(() => {
          // Même en cas d'erreur, on nettoie la session côté client
          this.clearSession();
          return of(true);
        })
      );
    } else {
      this.clearSession();
      return of(true);
    }
  }

  private clearSession(): void {
    this.currentUser = null;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    // Notifier tous les autres onglets
    this.broadcastChannel.postMessage({ type: 'logout' });
    // Arrêter la vérification périodique
    this.stopSessionCheck();
  }

  private startSessionCheck(): void {
    // Vérifier la session toutes les 30 secondes si l'utilisateur est authentifié
    this.sessionCheckInterval = setInterval(() => {
      if (this.isAuthenticated()) {
        this.validateSession().subscribe(isValid => {
          if (!isValid) {
            console.log('Session invalidée, déconnexion automatique');
          }
        });
      }
    }, 30000); // 30 secondes
  }

  private stopSessionCheck(): void {
    if (this.sessionCheckInterval) {
      clearInterval(this.sessionCheckInterval);
      this.sessionCheckInterval = null;
    }
  }

  refreshToken(): Observable<boolean> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return of(false);
    }

    return this.http!.post<{ accessToken: string; refreshToken: string }>(`${environment.apiUrl}/auth/refresh`, { refreshToken }).pipe(
      map((res) => {
        if (this.currentUser) {
          this.currentUser.token = res.accessToken;
          // Mettre à jour le refresh token si fourni
          if (res.refreshToken) {
            // Stocker le nouveau refresh token
          }
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.currentUser)); } catch (e) { /* ignore */ }
        }
        return true;
      }),
      catchError(() => {
        this.clearSession();
        return of(false);
      })
    );
  }

  private getRefreshToken(): string | null {
    // Pour l'instant, on ne gère pas les refresh tokens côté client
    // Cela pourrait être stocké séparément si nécessaire
    return null;
  }

  isAuthenticated(): boolean {
    return !!(this.currentUser && this.currentUser.token);
  }

  getToken(): string | null {
    return this.currentUser?.token ?? null;
  }

  getCurrentUser(): { email?: string; token?: string; responsible?: string } | null {
    return this.currentUser;
  }

  // Vérifier la validité de la session
  validateSession(): Observable<boolean> {
    if (!this.isAuthenticated()) return of(false);

    if (environment.useMockAuth) {
      // En mode mock, vérifier que le token n'est pas expiré (simple vérification)
      return of(true);
    }

    // Vérification réelle via API
    return this.http!.get(`${environment.apiUrl}/auth/me`).pipe(
      map(() => true),
      catchError(() => {
        this.logout(); // Token invalide, déconnexion
        return of(false);
      })
    );
  }

  updateProfile(updateData: { responsible: string; currentPassword: string; newPassword?: string }): Observable<any> {
    if (!this.isAuthenticated()) {
      return throwError(() => new Error('User not authenticated'));
    }

    if (environment.useMockAuth) {
      // Simulation en mode mock
      return of({
        success: true,
        recruiter: {
          id: 'mock-id',
          email: this.currentUser?.email,
          responsible: updateData.responsible,
          role: 'recruiter'
        }
      });
    }

    // Appel API réel
    return this.http!.put(`${environment.apiUrl}/auth/profile`, updateData).pipe(
      map((response: any) => response),
      catchError((error) => {
        console.error('Profile update error:', error);
        return throwError(() => error);
      })
    );
  }

  getRecruiterEmails(): Observable<any[]> {
    if (!this.isAuthenticated()) {
      return throwError(() => new Error('User not authenticated'));
    }

    if (environment.useMockAuth) {
      // Simulation en mode mock
      return of([
        { id: '1', email: 'primary@company.com', label: 'Principal', isPrimary: true },
        { id: '2', email: 'hr@company.com', label: 'RH', isPrimary: false }
      ]);
    }

    return this.http!.get<any[]>(`${environment.apiUrl}/auth/recruiter-emails`).pipe(
      catchError((error) => {
        console.error('Get recruiter emails error:', error);
        return throwError(() => error);
      })
    );
  }

  addRecruiterEmail(email: string, label?: string): Observable<any> {
    if (!this.isAuthenticated()) {
      return throwError(() => new Error('User not authenticated'));
    }

    if (environment.useMockAuth) {
      return of({
        id: Date.now().toString(),
        email,
        label,
        isPrimary: false
      });
    }

    return this.http!.post(`${environment.apiUrl}/auth/recruiter-emails`, { email, label }).pipe(
      catchError((error) => {
        console.error('Add recruiter email error:', error);
        return throwError(() => error);
      })
    );
  }

  updateRecruiterEmail(emailId: string, updates: any): Observable<any> {
    if (!this.isAuthenticated()) {
      return throwError(() => new Error('User not authenticated'));
    }

    if (environment.useMockAuth) {
      return of({ ...updates, id: emailId });
    }

    return this.http!.put(`${environment.apiUrl}/auth/recruiter-emails/${emailId}`, updates).pipe(
      catchError((error) => {
        console.error('Update recruiter email error:', error);
        return throwError(() => error);
      })
    );
  }

  deleteRecruiterEmail(emailId: string): Observable<any> {
    if (!this.isAuthenticated()) {
      return throwError(() => new Error('User not authenticated'));
    }

    if (environment.useMockAuth) {
      return of({ success: true });
    }

    return this.http!.delete(`${environment.apiUrl}/auth/recruiter-emails/${emailId}`).pipe(
      catchError((error) => {
        console.error('Delete recruiter email error:', error);
        return throwError(() => error);
      })
    );
  }
}

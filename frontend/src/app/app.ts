import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationStart, NavigationEnd, NavigationCancel, NavigationError } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from './services/auth.service';
import { ToastService } from './services/toast.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('frontend');
  showMenu = true;
  // true when viewing a detail route like /offres/:id
  isOffersDetail = false;
  // show a loading spinner while navigating between routes
  isLoading = false;

  constructor(private router: Router, private auth: AuthService, private toast: ToastService) {}

  ngOnInit() {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        this.isLoading = true;
      }

      if (event instanceof NavigationEnd) {
        const url = (event as NavigationEnd).url;
        // Show the menu only when not on connexion and when authenticated
        this.showMenu = !(url.includes('/connexion') || url.includes('/portail')) && this.auth.isAuthenticated();
        // Only consider the offers detail route (e.g. /offres/123)
        this.isOffersDetail = /^\/offres\/[^\/]+/.test(url);
        console.debug('[App] nav ->', url, 'isOffersDetail=', this.isOffersDetail, 'isAuth=', this.auth.isAuthenticated());
        this.isLoading = false;
      }

      if (event instanceof NavigationCancel || event instanceof NavigationError) {
        this.isLoading = false;
      }
    });

    // Try to refresh token on app startup so reloads don't require re-login if refresh token is present
    this.auth.refreshIfNeeded().then(ok => {
      console.debug('[App] refreshIfNeeded ->', ok);
      // Update menu visibility after refresh attempt
      const url = this.router.url || '';
      this.showMenu = !(url.includes('/connexion') || url.includes('/portail')) && this.auth.isAuthenticated();
    });

    // If user logs in from another tab, we can show a toast and refresh menu state on nav changes
    if (!this.auth.isAuthenticated()) {
      console.debug('[App] not authenticated');
    }
  }

  logout() {
    this.auth.logout();
    this.toast.show('Déconnecté', 'info');
    this.showMenu = false;
    this.router.navigate(['/connexion']);
  }
}


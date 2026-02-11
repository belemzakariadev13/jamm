import { Component, signal, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from './services/auth.service';
import { ToastService } from './services/toast.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('frontend');
  showMenu = true;
  // true when viewing a detail route like /offres/:id
  isOffersDetail = false;

  constructor(private router: Router, private auth: AuthService, private toast: ToastService) {}

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      const url = (event as NavigationEnd).url;
      // Show the menu only when not on connexion and when authenticated
      this.showMenu = !(url.includes('/connexion') || url.includes('/portail')) && this.auth.isAuthenticated();
      // Only consider the offers detail route (e.g. /offres/123)
      this.isOffersDetail = /^\/offres\/[^\/]+/.test(url);
      console.debug('[App] nav ->', url, 'isOffersDetail=', this.isOffersDetail, 'isAuth=', this.auth.isAuthenticated());
    });

    // If user logs in from another tab, we can show a toast and refresh menu state on nav changes
    if (!this.auth.isAuthenticated()) {
      console.debug('[App] not authenticated');
    }
  }
}


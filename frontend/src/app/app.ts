import { Component, signal, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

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

  constructor(private router: Router) {}

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      const url = (event as NavigationEnd).url;
      this.showMenu = !(url.includes('/connexion') || url.includes('/portail'));
      // Only consider the offers detail route (e.g. /offres/123)
      this.isOffersDetail = /^\/offres\/[^\/]+/.test(url);
      console.debug('[App] nav ->', url, 'isOffersDetail=', this.isOffersDetail);
    });
  }
}


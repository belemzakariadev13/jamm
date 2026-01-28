import { Component, OnInit, HostListener } from "@angular/core";
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { filter } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { ChatbotComponent } from '../../shared/ui/chatbot/chatbot.component';

@Component({
  selector: "app-layout",
  standalone: true,
  imports: [RouterModule, CommonModule, ChatbotComponent],
  templateUrl: "./layout.component.html",
  styleUrls: ["./layout.component.css"],
})
export class LayoutComponent implements OnInit {
  currentTitle = '';
  currentUrl = '';
  isLoading = true;
  showUserMenu = false;

  constructor(private auth: AuthService, private router: Router) {}

  ngOnInit() {
    // Vérifier l'authentification au démarrage pour éviter le flash
    this.checkAuthentication();

    // show current route to user and debug navigation
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      const url = e.urlAfterRedirects || e.url;
      this.currentUrl = url;
      // map some paths to friendly names
      if (url.startsWith('/dashboard')) this.currentTitle = 'Accueil';
      else if (url.startsWith('/offers')) this.currentTitle = 'Offres';
      else if (url.startsWith('/candidates')) this.currentTitle = 'Candidats';
      else if (url.startsWith('/auth') || url.startsWith('/login')) this.currentTitle = 'Connexion';
      else if (url === '/' || url === '') this.currentTitle = 'Connexion';
      else this.currentTitle = '';
    });

    // also log initial url
    console.log('[Layout] init url', this.router.url);
  }

  private checkAuthentication() {
    // Petite attente pour laisser le temps à l'auth service de s'initialiser
    setTimeout(() => {
      if (this.auth.isAuthenticated()) {
        // Vérifier que la session est toujours valide côté serveur
        this.auth.validateSession().subscribe(isValid => {
          if (!isValid && !this.isLoginPage()) {
            this.router.navigate(['/']);
          }
          this.isLoading = false;
        });
      } else {
        if (!this.isLoginPage()) {
          this.router.navigate(['/']);
        }
        this.isLoading = false;
      }
    }, 100);
  }

  private isLoginPage(): boolean {
    return this.router.url.startsWith('/auth') || this.router.url.startsWith('/login') || this.router.url === '/';
  }

  isAuthenticated(): boolean { 
    return this.auth.isAuthenticated() && !this.isLoading; 
  }

  logout() {
    this.auth.logout().subscribe(() => {
      this.router.navigate(['/']);
    });
  }

  toggleUserMenu() {
    this.showUserMenu = !this.showUserMenu;
  }

  closeUserMenu() {
    this.showUserMenu = false;
  }

  getCurrentUserEmail(): string {
    const user = this.auth.getCurrentUser();
    return user?.responsible || user?.email || 'Utilisateur';
  }

  // Fermer le menu utilisateur quand on clique ailleurs
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-menu')) {
      this.showUserMenu = false;
    }
  }
}

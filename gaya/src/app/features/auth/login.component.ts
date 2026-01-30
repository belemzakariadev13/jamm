import { Component, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { JobOffersService } from '../../core/services/job-offers.service';
import { ApplicationsService } from '../../core/services/applications.service';
import { CandidatesService } from '../../core/services/candidates.service';
import { forkJoin, of, catchError } from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, ButtonComponent],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  form!: FormGroup;
  loading = false;
  loadingData = false; // Nouvel état pour le chargement des données
  error = '';
  emailError = '';
  passwordError = '';
  showPassword = false;
  private returnUrl = '/dashboard';

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private jobOffersService: JobOffersService,
    private applicationsService: ApplicationsService,
    private candidatesService: CandidatesService
  ) {}

  ngOnInit(): void {
    console.log('LoginComponent ngOnInit');
    this.initForm();
    // Toujours rediriger vers le dashboard après connexion, peu importe l'URL précédente
    // const q = this.route.snapshot.queryParams['returnUrl'];
    // if (q) this.returnUrl = q;
    
    // Vérifier la validité de la session existante
    if (this.auth.isAuthenticated()) {
      this.loading = true;
      this.auth.validateSession().subscribe(isValid => {
        this.loading = false;
        if (isValid) {
          this.router.navigateByUrl(this.returnUrl);
        }
        // Si invalide, rester sur la page de connexion
      });
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  submit(): void {
    console.log('Submit called');
    if (this.form.invalid) {
      console.log('Form invalid', this.form.errors);
      this.form.markAllAsTouched();
      return;
    }

    console.log('Form valid, logging in');
    this.loading = true;
    this.error = '';
    this.emailError = '';
    this.passwordError = '';

    const { email, password } = this.form.value;
    console.log('Calling auth.login with', email, password);
    this.auth.login(email, password).subscribe({
      next: (result) => {
        console.log('Login result:', result);
        this.loading = false;
        if (result.success) {
          // Connexion réussie, maintenant charger les données
          this.loadApplicationData();
        } else {
          // Gérer les erreurs spécifiques
          if (result.error === 'email_not_found') {
            this.emailError = 'Cet email n\'existe pas';
          } else if (result.error === 'invalid_password') {
            this.passwordError = 'Mot de passe incorrect';
          } else {
            this.error = 'Erreur de connexion';
          }
        }
      },
      error: (err) => {
        console.log('Login error:', err);
        this.loading = false;
        this.error = err?.message ?? 'Erreur de connexion';
      }
    });
  }

  private loadApplicationData(): void {
    console.log('Loading application data...');
    this.loadingData = true;

    // Charger toutes les données nécessaires pour le dashboard
    const dataRequests = [
      this.jobOffersService.getJobOffers().pipe(catchError(() => of([] as any[]))),
      this.applicationsService.getApplications().pipe(catchError(() => of([] as any[]))),
      this.candidatesService.getCandidates().pipe(catchError(() => of([] as any[])))
    ];

    forkJoin(dataRequests).subscribe({
      next: ([offers, applications, candidates]) => {
        console.log('Data loaded successfully:', {
          offers: Array.isArray(offers) ? offers.length : 0,
          applications: Array.isArray(applications) ? applications.length : 0,
          candidates: Array.isArray(candidates) ? candidates.length : 0
        });
        this.loadingData = false;
        // Toutes les données sont chargées, redirection vers le dashboard
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        console.error('Error loading data:', err);
        this.loadingData = false;
        // Même en cas d'erreur, on redirige vers le dashboard (les resolvers géreront les erreurs)
        this.router.navigateByUrl(this.returnUrl);
      }
    });
  }


  navigateToForgotPassword() {
    this.router.navigate(['/auth/forgot-password']);
  }

}
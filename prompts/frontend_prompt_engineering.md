# 🎨 Prompt Engineering — Frontend GAYA ATS

## 🎯 Objectif

Créer un **Applicant Tracking System (ATS)** moderne, professionnel et élégant pour les recruteurs. L'interface doit être **premium**, **intuitive** et **performante**.

---

## 🎨 Charte Graphique

### Palette de Couleurs

| Rôle | Hex | Usage |
|------|-----|-------|
| **Primary Dark** | `#001D25` | Sidebar, backgrounds sombres, texte principal |
| **Primary** | `#104064` | Headers, boutons primaires, accents |
| **Neutral** | `#C6C6D0` | Texte secondaire, bordures, séparateurs |
| **Accent Warm** | `#D59D80` | Highlights, notifications, badges info |
| **Accent Orange** | `#C0754D` | CTAs secondaires, alertes, hover states |
| **Accent Gold** | `#B6A10F` | Premium features, scores élevés, success states |

### Variables CSS

```css
:root {
  /* Primary */
  --color-primary-dark: #001D25;
  --color-primary: #104064;
  --color-primary-light: #1a5a8a;
  
  /* Neutral */
  --color-neutral: #C6C6D0;
  --color-neutral-light: #E8E8ED;
  --color-neutral-dark: #8A8A94;
  
  /* Accents */
  --color-accent-warm: #D59D80;
  --color-accent-orange: #C0754D;
  --color-accent-gold: #B6A10F;
  
  /* Semantic */
  --color-success: #2E7D32;
  --color-warning: #C0754D;
  --color-error: #C62828;
  --color-info: #104064;
  
  /* Backgrounds */
  --bg-body: #F8F9FC;
  --bg-card: #FFFFFF;
  --bg-sidebar: #001D25;
  
  /* Text */
  --text-primary: #001D25;
  --text-secondary: #8A8A94;
  --text-inverse: #FFFFFF;
  
  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0, 29, 37, 0.08);
  --shadow-md: 0 4px 12px rgba(0, 29, 37, 0.12);
  --shadow-lg: 0 8px 24px rgba(0, 29, 37, 0.16);
  
  /* Radius */
  --radius-sm: 6px;
  --radius-md: 12px;
  --radius-lg: 20px;
  --radius-full: 9999px;
  
  /* Spacing */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;
}
```

---

## 🔤 Typographie

### Police principale : **"Space Grotesk"**
- Géométrique, moderne, distinctive
- Excellente lisibilité
- Caractère tech/professionnel

### Police secondaire : **"DM Sans"**
- Pour le body text
- Neutre et lisible

### Import Google Fonts
```html
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
```

### Hiérarchie typographique
```css
/* Headings - Space Grotesk */
h1 { font: 700 2.5rem/1.2 'Space Grotesk'; letter-spacing: -0.02em; }
h2 { font: 600 2rem/1.25 'Space Grotesk'; letter-spacing: -0.01em; }
h3 { font: 600 1.5rem/1.3 'Space Grotesk'; }
h4 { font: 600 1.25rem/1.35 'Space Grotesk'; }
h5 { font: 500 1rem/1.4 'Space Grotesk'; }

/* Body - DM Sans */
body { font: 400 1rem/1.6 'DM Sans'; color: var(--text-primary); }
.text-sm { font-size: 0.875rem; }
.text-xs { font-size: 0.75rem; }
.text-lg { font-size: 1.125rem; }

/* Labels & Buttons */
.label { font: 600 0.75rem/1 'Space Grotesk'; text-transform: uppercase; letter-spacing: 0.05em; }
.btn-text { font: 600 0.875rem/1 'Space Grotesk'; }
```

---

## 📐 Layout Principal

### Structure Globale

```
┌─────────────────────────────────────────────────────────┐
│ SIDEBAR (240px)  │                                      │
│ ┌─────────────┐  │  MAIN CONTENT                        │
│ │ Logo GAYA   │  │  ┌────────────────────────────────┐  │
│ └─────────────┘  │  │ HEADER BAR (60px)              │  │
│                  │  │ Fil d'Ariane + Actions         │  │
│ ┌─────────────┐  │  └────────────────────────────────┘  │
│ │ Navigation  │  │                                      │
│ │ - Dashboard │  │  ┌────────────────────────────────┐  │
│ │ - Offres    │  │  │                                │  │
│ │ - Candidats │  │  │     PAGE CONTENT               │  │
│ │ - Pipeline  │  │  │                                │  │
│ │ - Analytics │  │  │                                │  │
│ │ - Paramètres│  │  │                                │  │
│ └─────────────┘  │  └────────────────────────────────┘  │
│                  │                                      │
│ ┌─────────────┐  │                                      │
│ │ User Menu   │  │                                      │
│ │ Avatar+Nom  │  │                                      │
│ └─────────────┘  │                                      │
└─────────────────────────────────────────────────────────┘
```

### Sidebar (Verticale gauche)

```css
.sidebar {
  position: fixed;
  left: 0; top: 0; bottom: 0;
  width: 240px;
  background: var(--bg-sidebar);
  color: var(--text-inverse);
  display: flex;
  flex-direction: column;
  padding: var(--space-lg);
  z-index: 100;
}

.sidebar-logo {
  padding: var(--space-xl) 0;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.sidebar-nav {
  flex: 1;
  padding: var(--space-xl) 0;
}

.sidebar-nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  color: var(--color-neutral);
  transition: all 0.2s;
  margin-bottom: var(--space-xs);
}

.sidebar-nav-item:hover,
.sidebar-nav-item.active {
  background: rgba(255,255,255,0.1);
  color: var(--text-inverse);
}

.sidebar-nav-item.active {
  background: var(--color-primary);
  box-shadow: 0 0 20px rgba(16, 64, 100, 0.4);
}

.sidebar-user {
  padding-top: var(--space-lg);
  border-top: 1px solid rgba(255,255,255,0.1);
}
```

---

## 📄 Pages Requises

### 1. 🔐 Authentification

#### 1.1 Login (`/auth/login`)
- Split screen : gauche = form, droite = visual branding
- Logo GAYA centré
- Champs : Email, Mot de passe
- Checkbox "Se souvenir de moi"
- Lien "Mot de passe oublié"
- Bouton connexion (gold accent)
- Animation subtile au fond (effet particules ou gradient animé)

#### 1.2 Forgot Password (`/auth/forgot-password`)
- Form simple avec email
- Message de confirmation après envoi

#### 1.3 Reset Password (`/auth/reset-password/:token`)
- Nouveau mot de passe + confirmation
- Validation temps réel

---

### 2. 📊 Dashboard (`/dashboard`)

```
┌────────────────────────────────────────────────────────────────┐
│ Bonjour, [Prénom] 👋                          [Date actuelle] │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌──────────┐ │
│  │ 128         │ │ 24          │ │ 85%         │ │ 12       │ │
│  │ Candidatures│ │ Cette sem.  │ │ Score moyen │ │ Entretiens│ │
│  │ totales     │ │ nouvelles   │ │ IA          │ │ planifiés │ │
│  └─────────────┘ └─────────────┘ └─────────────┘ └──────────┘ │
│                                                                │
│  ┌────────────────────────────────┐ ┌────────────────────────┐ │
│  │ Graphique évolution candidatures │ │ Top 5 candidats       │ │
│  │ (Line chart sur 30 jours)      │ │ récents avec score     │ │
│  └────────────────────────────────┘ └────────────────────────┘ │
│                                                                │
│  ┌────────────────────────────────┐ ┌────────────────────────┐ │
│  │ Répartition par statut         │ │ Activité récente       │ │
│  │ (Donut chart)                  │ │ Timeline               │ │
│  └────────────────────────────────┘ └────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
```

**KPIs Cards** :
- Icône + Valeur grande + Label
- Couleur accent pour variation positive/négative
- Hover : élévation (shadow-lg)

---

### 3. 📋 Offres d'emploi

#### 3.1 Liste des Offres (`/offers`)
```
┌────────────────────────────────────────────────────────────────┐
│ Offres d'emploi                    [+ Nouvelle offre] (btn)   │
├────────────────────────────────────────────────────────────────┤
│ Filtres: [Statut ▼] [Date ▼] [Recherche...]                   │
├────────────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────────────┐│
│ │ Senior React Developer           │ OUVERTE │ 24 candidats ││
│ │ Paris • Publié il y a 5 jours    │ ●●●●○   │ 12 nouveaux  ││
│ └────────────────────────────────────────────────────────────┘│
│ ┌────────────────────────────────────────────────────────────┐│
│ │ Product Manager                  │ FERMÉE  │ 45 candidats ││
│ │ Remote • Publié il y a 2 sem.    │ ●●●○○   │              ││
│ └────────────────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────────────────┘
```

#### 3.2 Détail Offre (`/offers/:id`)
- Header : Titre, Statut, Actions (Modifier, Dupliquer, Fermer)
- Tabs : Candidats | Description | Paramètres IA
- Liste candidats triable par score
- Bulk actions : Email, Télécharger CVs

#### 3.3 Créer/Éditer Offre (`/offers/create`, `/offers/:id/edit`)
- Form multi-étapes avec stepper
- Étape 1: Infos générales (titre, description)
- Étape 2: Critères IA (compétences requises, pondération)
- Étape 3: Configuration (email recruteur, notifications)
- Preview avant publication

---

### 4. 👥 Candidats

#### 4.1 Liste Candidats (`/candidates`)
```
┌────────────────────────────────────────────────────────────────┐
│ Candidats                              [Upload CVs] (btn)     │
├────────────────────────────────────────────────────────────────┤
│ Filtres avancés:                                              │
│ [Score ≥ ___] [Skills: ____] [Expérience: __-__ ans]          │
│ [Statut: ▼] [Date: du __ au __] [Offre: ▼]                    │
├────────────────────────────────────────────────────────────────┤
│ Vue: [Grid] [Table] [Kanban]                                  │
├────────────────────────────────────────────────────────────────┤
│ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                 │
│ │ 92%  │ │ 87%  │ │ 84%  │ │ 79%  │ │ 75%  │                 │
│ │ Alice│ │ Bob  │ │ Carol│ │ David│ │ Emma │                 │
│ │Martin│ │Dupont│ │ Lee  │ │Smith │ │Brown │                 │
│ │React │ │Node  │ │Python│ │Java  │ │DevOps│                 │
│ └──────┘ └──────┘ └──────┘ └──────┘ └──────┘                 │
└────────────────────────────────────────────────────────────────┘
```

**Vue Grid (par défaut)** :
- Cards avec score circulaire proéminent
- Avatar généré (initiales colorées)
- Skills tags
- Quick actions au hover

**Vue Table** :
- Tableau dense et trié
- Colonnes configurables
- Selection multiple

**Vue Kanban** :
- Colonnes par statut (À revoir, Entretien, Accepté, Rejeté)
- Drag & drop

#### 4.2 Profil Candidat (`/candidates/:id`)
```
┌────────────────────────────────────────────────────────────────┐
│ [← Retour]                                                    │
├────────────────────────────────────────────────────────────────┤
│ ┌────────────────────────┐ ┌────────────────────────────────┐ │
│ │                        │ │ Alice Martin                   │ │
│ │     CV VIEWER          │ │ alice.martin@email.com         │ │
│ │     (PDF embed)        │ │ +33 6 12 34 56 78 • LinkedIn   │ │
│ │                        │ │ ─────────────────────────────  │ │
│ │                        │ │ Score GAYA: [████████░░] 92%   │ │
│ │                        │ ├────────────────────────────────┤ │
│ │                        │ │ 📊 Analyse IA                  │ │
│ │                        │ │ ✓ React Expert (95%)           │ │
│ │                        │ │ ✓ Leadership (88%)             │ │
│ │                        │ │ ⚠ French CV format             │ │
│ │                        │ ├────────────────────────────────┤ │
│ │                        │ │ Actions:                       │ │
│ │                        │ │ [Approuver] [Entretien] [Rejeter]│
│ └────────────────────────┘ └────────────────────────────────┘ │
├────────────────────────────────────────────────────────────────┤
│ Historique & Notes                                            │
│ ┌──────────────────────────────────────────────────────────┐  │
│ │ 📝 [Ajouter une note...]                                 │  │
│ └──────────────────────────────────────────────────────────┘  │
│ • 12 jan - Candidature reçue via email                        │
│ • 13 jan - Analyse IA terminée (score: 92%)                   │
│ • 14 jan - Marie a ajouté: "Profil très intéressant"          │
└────────────────────────────────────────────────────────────────┘
```

---

### 5. 🔄 Pipeline Recrutement (`/pipeline`)

Vue **Kanban** dédiée avec colonnes :
- **Nouveaux** (entrants)
- **À évaluer** (en cours d'analyse)
- **Shortlist** (présélectionnés)
- **Entretien** (planifié ou passé)
- **Offre envoyée**
- **Embauché** ✓
- **Refusé** ✕

Fonctionnalités :
- Drag & drop entre colonnes
- Compteur par colonne
- Filtres par offre
- Mini-card candidat avec score

---

### 6. 📈 Analytics (`/analytics`)

```
┌────────────────────────────────────────────────────────────────┐
│ Analytics                    Période: [Ce mois ▼] [Exporter]  │
├────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────────────────┐  │
│ │ Graphique principal: Évolution des candidatures          │  │
│ │ (Area chart avec comparaison période précédente)         │  │
│ └──────────────────────────────────────────────────────────┘  │
├────────────────────────────────────────────────────────────────┤
│ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌───────────┐ │
│ │ Sources     │ │ Conversion  │ │ Temps moyen │ │ Top Skills│ │
│ │ (Pie chart) │ │ (Funnel)    │ │ (Bar chart) │ │ (Tag cloud│ │
│ └─────────────┘ └─────────────┘ └─────────────┘ └───────────┘ │
├────────────────────────────────────────────────────────────────┤
│ Top Offres                                                    │
│ ┌──────────────────────────────────────────────────────────┐  │
│ │ # │ Offre               │ Candidats │ Score moy │ Conv.  │  │
│ │ 1 │ Senior React Dev    │ 45        │ 78%       │ 12%    │  │
│ │ 2 │ Product Manager     │ 32        │ 72%       │ 9%     │  │
│ └──────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
```

---

### 7. ⬆️ Upload CVs (`/upload`)

```
┌────────────────────────────────────────────────────────────────┐
│ Importer des CVs                                              │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│   ┌──────────────────────────────────────────────────────┐    │
│   │                                                      │    │
│   │      📄 Glissez vos fichiers ici                     │    │
│   │         ou cliquez pour parcourir                    │    │
│   │                                                      │    │
│   │      PDF, DOCX • Max 10 fichiers • 5 Mo/fichier      │    │
│   │                                                      │    │
│   └──────────────────────────────────────────────────────┘    │
│                                                                │
│   Associer à l'offre: [Sélectionner une offre ▼]              │
│                                                                │
│   Fichiers en attente:                                        │
│   ┌────────────────────────────────────────────────────────┐  │
│   │ ✓ cv_alice_martin.pdf    │ 1.2 Mo │ Prêt            ✕ │  │
│   │ ⟳ cv_bob_dupont.docx     │ 890 Ko │ Analyse en cours  │  │
│   │ ✓ cv_carol_lee.pdf       │ 2.1 Mo │ Terminé (92%)   ✕ │  │
│   └────────────────────────────────────────────────────────┘  │
│                                                                │
│                         [Lancer l'import] (btn primary)       │
└────────────────────────────────────────────────────────────────┘
```

---

### 8. ⚙️ Paramètres (`/settings`)

Sous-pages en onglets verticaux :
- **Profil** : Infos personnelles, avatar, mot de passe
- **Entreprise** : Logo, nom, domaine
- **Équipe** : Inviter membres, rôles (ADMIN, RECRUITER)
- **Emails** : Emails de réception multiples
- **Notifications** : Préférences email/push
- **Intégrations** : Mailgun config, S3, webhooks
- **IA** : Paramètres de scoring, seuils

---

## 🧩 Composants UI Réutilisables

### Boutons
```css
.btn {
  font: 600 0.875rem/1 'Space Grotesk';
  padding: 12px 24px;
  border-radius: var(--radius-md);
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.btn-primary {
  background: var(--color-primary);
  color: white;
}
.btn-primary:hover { background: var(--color-primary-light); }

.btn-gold {
  background: linear-gradient(135deg, var(--color-accent-gold), var(--color-accent-orange));
  color: white;
}

.btn-outline {
  background: transparent;
  border: 2px solid var(--color-primary);
  color: var(--color-primary);
}
```

### Score Circle
```css
.score-circle {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font: 700 1.25rem 'Space Grotesk';
  background: conic-gradient(
    var(--color-accent-gold) calc(var(--score) * 3.6deg),
    var(--color-neutral-light) 0
  );
  position: relative;
}
.score-circle::after {
  content: attr(data-score) '%';
  position: absolute;
  inset: 4px;
  background: white;
  border-radius: 50%;
  display: grid;
  place-items: center;
}
```

### Cards
```css
.card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: var(--space-lg);
  transition: box-shadow 0.2s;
}
.card:hover { box-shadow: var(--shadow-md); }
```

### Badges/Tags
```css
.badge {
  font: 600 0.75rem 'Space Grotesk';
  padding: 4px 10px;
  border-radius: var(--radius-full);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.badge-success { background: #E8F5E9; color: var(--color-success); }
.badge-warning { background: #FFF3E0; color: var(--color-warning); }
.badge-gold { background: #FFF8E1; color: var(--color-accent-gold); }
```

### Inputs
```css
.input {
  font: 400 1rem 'DM Sans';
  padding: 12px 16px;
  border: 1.5px solid var(--color-neutral-light);
  border-radius: var(--radius-md);
  transition: all 0.2s;
}
.input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(16, 64, 100, 0.15);
}
```

---

## ✨ Animations & Micro-interactions

### Entrées de page
```css
@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
.page-enter { animation: slideUp 0.4s ease-out; }
```

### Hover sur cards
```css
.card-hover:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
}
```

### Score animation
```css
@keyframes scoreReveal {
  from { --score: 0; }
  to { --score: var(--final-score); }
}
```

### Loading states
- Skeleton loaders avec shimmer effect
- Pulse animation sur avatars
- Spinner custom avec couleur gold

---

## 📱 Responsive Design

### Breakpoints
```css
/* Mobile first */
@media (min-width: 640px) { /* sm */ }
@media (min-width: 768px) { /* md */ }
@media (min-width: 1024px) { /* lg */ }
@media (min-width: 1280px) { /* xl */ }
```

### Mobile (< 768px)
- Sidebar devient drawer (hamburger menu)
- Cards en stack vertical
- Tableaux en mode "card view"

### Tablet (768px - 1024px)
- Sidebar collapsible (icônes only)
- Grid 2 colonnes

### Desktop (> 1024px)
- Layout complet avec sidebar ouverte
- Grid adaptatif

---

## 🔧 Guidelines Techniques

### Stack recommandé
- **Framework** : Angular 18+ (standalone components)
- **Styling** : CSS custom avec variables (pas de framework)
- **Icons** : Lucide Icons ou Phosphor Icons
- **Charts** : Chart.js ou ngx-charts
- **Forms** : Reactive Forms avec validation
- **State** : Signals Angular ou RxJS services

### Structure fichiers
```
src/app/
├── core/
│   ├── guards/
│   ├── interceptors/
│   ├── services/
│   └── models/
├── shared/
│   ├── components/
│   │   ├── button/
│   │   ├── card/
│   │   ├── score-circle/
│   │   ├── sidebar/
│   │   └── ...
│   └── pipes/
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── offers/
│   ├── candidates/
│   ├── pipeline/
│   ├── analytics/
│   ├── upload/
│   └── settings/
└── shell/
    └── layout/
```

---

## 🚀 Checklist Qualité

- [ ] Accessibilité WCAG 2.1 AA
- [ ] Dark mode ready (variables CSS)
- [ ] Performance (lazy loading modules)
- [ ] SEO (meta tags, titles dynamiques)
- [ ] i18n ready (textes externalisés)
- [ ] Error handling (toasts, pages erreur)
- [ ] Empty states illustrés
- [ ] Loading skeletons partout
- [ ] Keyboard navigation
- [ ] Mobile-first responsive

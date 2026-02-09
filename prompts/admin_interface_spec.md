# 🔐 Admin GAYA — Spécifications Interface & Accès

## 🎯 Rôle de l'Admin Plateforme

L'**Admin GAYA** (ou Super Admin) gère la **plateforme SaaS** elle-même, PAS les données métier des entreprises clientes. Son rôle est :
- Monitoring technique
- Support niveau 2
- Gestion des comptes entreprises
- Billing & abonnements

---

## 🚫 Données INTERDITES d'accès (Confidentialité)

### ❌ CVs & Candidatures
| Donnée | Raison |
|--------|--------|
| Fichiers CV (PDF, DOCX) | Propriété de l'entreprise cliente |
| Contenu extrait du CV | Données personnelles candidat |
| Score IA détaillé | Stratégie RH de l'entreprise |
| Rapport d'analyse IA | Contient infos personnelles |
| Notes des recruteurs | Confidentialité RH |

### ❌ Candidats
| Donnée | Raison |
|--------|--------|
| Email candidat | RGPD - données personnelles |
| Téléphone | RGPD |
| LinkedIn URL | Données personnelles |
| Nom complet | Peut voir uniquement stats anonymisées |

### ❌ Offres d'emploi
| Donnée | Raison |
|--------|--------|
| Description complète | Stratégie RH confidentielle |
| Critères de scoring | Propriété intellectuelle client |
| Benchmarks IA | Configuration métier |
| Email recruteur spécifique | Donnée interne |

### ❌ Communications
| Donnée | Raison |
|--------|--------|
| Corps des emails reçus | Confidentialité |
| Historique d'échanges | Propriété client |

---

## ✅ Données AUTORISÉES

### Entreprises (vue macro)
- ID entreprise
- Nom entreprise
- Domaine (ex: tech, finance)
- Date de création compte
- Plan d'abonnement
- Statut (actif, suspendu, trial)
- Nombre de recruteurs (count)
- Nombre d'offres actives (count)
- Nombre de candidatures totales (count) — **sans détails**

### Recruteurs (vue limitée)
- ID recruteur
- Email professionnel (pour support)
- Rôle (ADMIN, RECRUITER)
- Date dernière connexion
- Statut compte (actif, bloqué)
- **PAS d'accès** : actions effectuées sur candidats

### Métriques système
- Volume de candidatures (agrégé)
- Taux d'utilisation IA
- Performance queue processing
- Erreurs DLQ (sans payload client)
- Temps de réponse API

### Facturation
- Plan actuel
- Historique factures
- Usage (quotas consommés)
- Date fin période

---

## 📄 Pages Admin

### 1. Dashboard Admin (`/admin/dashboard`)

```
┌────────────────────────────────────────────────────────────────┐
│ Admin GAYA                              [Dernière MàJ: 14:32] │
├────────────────────────────────────────────────────────────────┤
│ MÉTRIQUES SYSTÈME                                             │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│ │ 47       │ │ 1,234    │ │ 99.2%    │ │ 3        │          │
│ │ Entreprises│ │ Candidatures│ │ Uptime   │ │ Erreurs DLQ│     │
│ │ actives  │ │ ce mois  │ │ 30 jours │ │ en attente│         │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘          │
├────────────────────────────────────────────────────────────────┤
│ GRAPHIQUES                                                    │
│ ┌────────────────────────┐ ┌────────────────────────┐         │
│ │ Inscriptions/mois      │ │ Usage IA (tokens)      │         │
│ └────────────────────────┘ └────────────────────────┘         │
├────────────────────────────────────────────────────────────────┤
│ ALERTES RÉCENTES                                              │
│ • ⚠️ 3 jobs en DLQ depuis +24h                                │
│ • ℹ️ Pic de trafic détecté (x2 normal)                        │
│ • ✓ Maintenance Redis terminée                                │
└────────────────────────────────────────────────────────────────┘
```

---

### 2. Entreprises (`/admin/companies`)

```
┌────────────────────────────────────────────────────────────────┐
│ Entreprises                           [Filtres] [Exporter]    │
├────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────────────────┐  │
│ │ Nom          │ Plan    │ Recruteurs │ Offres │ Statut   │  │
│ ├──────────────────────────────────────────────────────────┤  │
│ │ TechCorp     │ Pro     │ 8          │ 12     │ ● Actif  │  │
│ │ StartupXYZ   │ Trial   │ 2          │ 3      │ ● Trial  │  │
│ │ BigFinance   │ Enterprise│ 25       │ 45     │ ● Actif  │  │
│ └──────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
```

**Détail entreprise** (`/admin/companies/:id`) :
- Infos générales (nom, domaine, date création)
- Abonnement & facturation
- Stats d'usage (counts uniquement)
- Liste des recruteurs (email, rôle, dernière connexion)
- Actions : Suspendre, Réactiver, Changer plan

**⚠️ NON VISIBLE** :
- Contenu des offres
- Liste des candidats
- CVs
- Scores

---

### 3. Utilisateurs/Recruteurs (`/admin/users`)

```
┌────────────────────────────────────────────────────────────────┐
│ Utilisateurs                          [Recherche email...]    │
├────────────────────────────────────────────────────────────────┤
│ │ Email              │ Entreprise  │ Rôle   │ Dern. connexion│ │
│ ├──────────────────────────────────────────────────────────────┤
│ │ marie@tech.com     │ TechCorp    │ ADMIN  │ Il y a 2h     │ │
│ │ jean@startup.io    │ StartupXYZ  │ RECRUITER│ Il y a 3j   │ │
└────────────────────────────────────────────────────────────────┘
```

**Actions possibles** :
- Réinitialiser mot de passe (envoie email)
- Bloquer/Débloquer compte
- Révoquer toutes sessions

**⚠️ NON VISIBLE** :
- Actions effectuées par l'utilisateur
- Candidats consultés
- Offres créées (seulement le count)

---

### 4. Monitoring Technique (`/admin/monitoring`)

```
┌────────────────────────────────────────────────────────────────┐
│ Monitoring                                                    │
├────────────────────────────────────────────────────────────────┤
│ QUEUES                                                        │
│ ┌──────────────────────────────────────────────────────────┐  │
│ │ cv-processing    │ En attente: 12 │ Actifs: 3 │ Échecs: 1│ │
│ │ cv-processing-dlq│ En attente: 3  │ ────────  │ ──────── │ │
│ └──────────────────────────────────────────────────────────┘  │
│                                                                │
│ [Voir jobs DLQ] [Purger complétés]                            │
├────────────────────────────────────────────────────────────────┤
│ REDIS                                                         │
│ Mémoire: 256 Mo / 2 Go │ Connexions: 45 │ Ops/sec: 1.2k      │
├────────────────────────────────────────────────────────────────┤
│ BASE DE DONNÉES                                               │
│ Connexions actives: 23/100 │ Latence moy: 12ms               │
└────────────────────────────────────────────────────────────────┘
```

---

### 5. Dead Letter Queue (`/admin/dlq`)

Liste des jobs en échec pour retraitement.

```
┌────────────────────────────────────────────────────────────────┐
│ DLQ — Jobs en échec                    [Refresh] [Purger tout]│
├────────────────────────────────────────────────────────────────┤
│ │ Job ID        │ Entreprise │ Erreur (résumé) │ Tentatives │ │
│ ├──────────────────────────────────────────────────────────────┤
│ │ abc123...     │ TechCorp   │ AI_TIMEOUT      │ 3/3        │ │
│ │ def456...     │ StartupXYZ │ PDF_PARSE_ERROR │ 3/3        │ │
└────────────────────────────────────────────────────────────────┘
│ Actions: [Requeue] [Supprimer]                                │
```

**⚠️ Payload masqué** :
- L'admin voit : Job ID, Entreprise (nom), Type erreur, Timestamps
- L'admin NE voit PAS : Contenu du CV, Email candidat, Données extraites

---

### 6. Logs & Audit (`/admin/logs`)

```
┌────────────────────────────────────────────────────────────────┐
│ Logs système                          [Période] [Type] [Niveau]│
├────────────────────────────────────────────────────────────────┤
│ 14:32:01 │ INFO  │ auth │ Login: marie@tech.com              │
│ 14:31:45 │ WARN  │ queue│ Job timeout: abc123 (company: Tech) │
│ 14:30:12 │ ERROR │ ai   │ OpenRouter rate limit exceeded      │
│ 14:28:00 │ INFO  │ webhook│ Mailgun received (company: Startup)│
└────────────────────────────────────────────────────────────────┘
```

**Visible** : Événements système, erreurs techniques
**Masqué** : Contenu des requêtes, données personnelles

---

### 7. Facturation (`/admin/billing`)

```
┌────────────────────────────────────────────────────────────────┐
│ Facturation                                                   │
├────────────────────────────────────────────────────────────────┤
│ MRR: 12,450€ │ Clients payants: 32 │ Trial: 15               │
├────────────────────────────────────────────────────────────────┤
│ REVENUS PAR PLAN                                              │
│ ┌────────────────────────────────────────────────────────────┐│
│ │ [Bar chart: Starter €2k, Pro €5k, Enterprise €5.4k]       ││
│ └────────────────────────────────────────────────────────────┘│
├────────────────────────────────────────────────────────────────┤
│ DERNIÈRES TRANSACTIONS                                        │
│ │ TechCorp     │ Pro Plan │ 149€/mois │ Payé le 01/02       │ │
│ │ BigFinance   │ Enterprise│ 499€/mois│ Payé le 28/01       │ │
└────────────────────────────────────────────────────────────────┘
```

---

### 8. Configuration Plateforme (`/admin/settings`)

- **API Keys** : OpenRouter, Mailgun (masquées, modifiables)
- **Limites système** : Rate limits, taille max fichiers
- **Maintenance** : Mode maintenance, message custom
- **Emails système** : Templates notifications admin

---

## 🔒 Règles de Sécurité Backend

### Middleware d'accès Admin

```typescript
// Vérification rôle SUPER_ADMIN
@UseGuards(JwtGuard, SuperAdminGuard)
@Controller('admin')
export class AdminController {
  // ...
}
```

### Données filtrées automatiquement

```typescript
// Service qui masque les données sensibles
class AdminDataService {
  getCompanyStats(companyId: string) {
    return {
      id: company.id,
      name: company.name,
      // ✓ Counts uniquement
      recruitersCount: await this.countRecruiters(companyId),
      offersCount: await this.countOffers(companyId),
      applicationsCount: await this.countApplications(companyId),
      // ❌ PAS de détails
      // offers: [...] // INTERDIT
      // applications: [...] // INTERDIT
    };
  }
  
  getDlqEntries() {
    return entries.map(e => ({
      id: e.id,
      companyName: e.company?.name, // Nom seulement
      errorType: this.extractErrorType(e.failedReason),
      attemptsMade: e.attemptsMade,
      movedAt: e.movedAt,
      // ❌ payload: e.payload // MASQUÉ
    }));
  }
}
```

### Audit logging

Chaque action admin est loguée :
```typescript
await this.auditLog.create({
  adminId: req.user.id,
  action: 'COMPANY_SUSPENDED',
  targetType: 'company',
  targetId: companyId,
  timestamp: new Date(),
  ip: req.ip,
});
```

---

## 🎨 Design Admin (Variante sombre)

### Palette spécifique Admin

```css
:root {
  /* Mode sombre pour différencier de l'app client */
  --admin-bg: #0D1117;
  --admin-surface: #161B22;
  --admin-border: #30363D;
  --admin-text: #C9D1D9;
  --admin-accent: #58A6FF;
  --admin-warning: #F0883E;
  --admin-danger: #F85149;
  --admin-success: #3FB950;
}
```

### Distinction visuelle

L'interface Admin utilise un **mode sombre** pour la différencier clairement de l'interface Recruteur :
- Background : `#0D1117` (quasi noir)
- Headers : Bleu foncé avec badge "ADMIN"
- Alertes : Rouge/orange pour attirer l'attention sur les erreurs

---

## 📋 Résumé Accès

| Ressource | Recruiter | Admin Plateforme |
|-----------|-----------|------------------|
| CVs | ✅ Complet | ❌ Interdit |
| Candidats (détails) | ✅ Complet | ❌ Interdit |
| Candidats (count) | ✅ | ✅ |
| Offres (contenu) | ✅ | ❌ Interdit |
| Offres (count) | ✅ | ✅ |
| Scores IA | ✅ | ❌ |
| Notes recruteurs | ✅ | ❌ |
| Stats entreprise | ✅ | ✅ Agrégées |
| Gestion users | Équipe seulement | ✅ Toutes |
| DLQ technique | ❌ | ✅ (sans payload) |
| Facturation | Sa propre | ✅ Toutes |
| Config système | ❌ | ✅ |

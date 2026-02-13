-- Extensions (choix: pgcrypto ou uuid-ossp)
-- CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- OR
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -------------------------
-- Table: companies
-- -------------------------
CREATE TABLE companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  domain text,
  settings jsonb,
  website text,
  industry text,
  company_size text,
  business_email text,
  phone_number text,
  address text,
  linkedin text,
  twitter text,
  facebook text,
  logo_url text,
  plan text,
  is_premium boolean NOT NULL DEFAULT false
);
COMMENT ON TABLE companies IS 'Sociétés (tenant / organisation)';
COMMENT ON COLUMN companies.id IS 'Clé primaire (UUID) — identifiant unique généré automatiquement via gen_random_uuid()';
COMMENT ON COLUMN companies.name IS "Nom affiché de l'entreprise, utilisé dans l'interface et la recherche";
COMMENT ON COLUMN companies.domain IS 'Domaine optionnel (ex: example.com) utilisé pour le partitionnement des tenants ou pour les emails';
COMMENT ON COLUMN companies.settings IS "Objet JSON contenant les paramètres/flags spécifiques à l'entreprise (ex: feature toggles, préférences d'envoi d'email)";
COMMENT ON COLUMN companies.website IS "URL du site web de l'entreprise";
COMMENT ON COLUMN companies.industry IS "Secteur d'activité (ex: 'Software', 'Finance')";
COMMENT ON COLUMN companies.company_size IS "Taille de l'entreprise (ex: '1-10', '51-200')";
COMMENT ON COLUMN companies.business_email IS "Adresse email professionnelle de contact";
COMMENT ON COLUMN companies.phone_number IS "Numéro de téléphone de la société";
COMMENT ON COLUMN companies.address IS "Adresse postale de l'entreprise";
COMMENT ON COLUMN companies.linkedin IS "URL LinkedIn de l'entreprise";
COMMENT ON COLUMN companies.twitter IS "URL Twitter de l'entreprise";
COMMENT ON COLUMN companies.facebook IS "URL Facebook de l'entreprise";
COMMENT ON COLUMN companies.logo_url IS "URL vers le logo de l'entreprise";
COMMENT ON COLUMN companies.plan IS "Plan / niveau d'abonnement (ex: 'Premium Enterprise')";
COMMENT ON COLUMN companies.is_premium IS "Booléen indiquant si l'entreprise est en plan premium";

-- -------------------------
-- Table: recruiters
-- -------------------------
CREATE TABLE recruiters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL,
  responsible text,
  first_name text,
  last_name text,
  bio text,
  avatar_url text,
  is_verified boolean NOT NULL DEFAULT false,
  theme_pref text,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT
);
COMMENT ON TABLE recruiters IS "Recruteurs / utilisateurs appartenant à une entreprise (comptes pour se connecter au back-office)";
COMMENT ON COLUMN recruiters.company_id IS 'Clé étrangère vers companies(id) — entreprise à laquelle appartient l’utilisateur';
COMMENT ON COLUMN recruiters.email IS "Email utilisé pour l'authentification et les notifications (unique)";
COMMENT ON COLUMN recruiters.password_hash IS 'Mot de passe haché (stocke le hash, pas le mot de passe en clair)';
COMMENT ON COLUMN recruiters.role IS "Chaîne indiquant le rôle (ex: 'admin', 'recruiter'), utilisée pour l'autorisation";
COMMENT ON COLUMN recruiters.responsible IS "Nom ou étiquette optionnelle de la personne responsable / superviseur";
COMMENT ON COLUMN recruiters.first_name IS "Prénom du recruteur";
COMMENT ON COLUMN recruiters.last_name IS "Nom du recruteur";
COMMENT ON COLUMN recruiters.bio IS "Courte biographie / description";
COMMENT ON COLUMN recruiters.avatar_url IS "URL vers l'avatar/photographie du recruteur";
COMMENT ON COLUMN recruiters.is_verified IS "Indique si l'email/compte est vérifié";
COMMENT ON COLUMN recruiters.theme_pref IS "Préférence de thème ('light'|'dark'|'system')";

-- -------------------------
-- Table: recruiter_emails
-- -------------------------
CREATE TABLE recruiter_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recruiter_id uuid NOT NULL,
  email text NOT NULL,
  label text,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE,
  UNIQUE (recruiter_id, email)
);
COMMENT ON TABLE recruiter_emails IS "Adresses email de contact supplémentaires pour un recruteur (avec libellé)";
COMMENT ON COLUMN recruiter_emails.email IS "Adresse email de contact";
COMMENT ON COLUMN recruiter_emails.label IS "Libellé optionnel (ex: 'principal', 'secondaire')";
COMMENT ON COLUMN recruiter_emails.is_primary IS "Booléen indiquant si c'est l'adresse email principale";
COMMENT ON COLUMN recruiter_emails.created_at IS "Horodatage UTC de création de l'enregistrement";

-- -------------------------
-- Table: candidates
-- -------------------------
CREATE TABLE candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  first_name text,
  last_name text,
  phone text,
  linkedin_url text,
  total_experience_years integer,
  title text,
  location text,
  avatar_url text,
  gaya_score double precision,
  skills jsonb,
  latest_cv_url text,
  pipeline_state text NOT NULL DEFAULT 'Nouveau'
);
COMMENT ON COLUMN candidates.pipeline_state IS "État global du candidat dans le funnel (Nouveau | À évaluer | Préselectionnés | Entretien | Embauchés)";
COMMENT ON TABLE candidates IS "Candidats (dossiers de postulants)";
COMMENT ON COLUMN candidates.email IS "Email du candidat (utilisé pour contact et identifiant unique)";
COMMENT ON COLUMN candidates.first_name IS "Prénom du candidat";
COMMENT ON COLUMN candidates.last_name IS "Nom de famille du candidat";
COMMENT ON COLUMN candidates.phone IS "Numéro de téléphone (préférer format E.164)";
COMMENT ON COLUMN candidates.linkedin_url IS "URL du profil LinkedIn";
COMMENT ON COLUMN candidates.total_experience_years IS "Expérience totale en années (nombre entier)";
COMMENT ON COLUMN candidates.title IS "Intitulé ou poste actuel du candidat";
COMMENT ON COLUMN candidates.location IS "Localisation du candidat (ville, pays)";
COMMENT ON COLUMN candidates.avatar_url IS "URL vers l'image de profil / avatar";
COMMENT ON COLUMN candidates.gaya_score IS "Score GAYA calculé (ex: 0-100), utile pour le tri";
COMMENT ON COLUMN candidates.skills IS "Objet JSON listant les compétences et pondérations (ex: [{name:'React', weight:0.9}])";
COMMENT ON COLUMN candidates.latest_cv_url IS "URL vers le dernier CV téléchargé";

-- -------------------------
-- Table: job_offers
-- -------------------------
CREATE TABLE job_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  created_by_id uuid NOT NULL,
  title text NOT NULL,
  recruiter_email text,
  raw_description text NOT NULL,
  benchmarks jsonb,
  status text NOT NULL,
  contract_type text,
  work_location text,
  work_mode text,
  experience text,
  rating double precision DEFAULT 0,
  posted_at timestamptz,
  expires_at timestamptz,
  responsibilities jsonb,
  requirements jsonb,
  skills jsonb,
  pipeline_stats jsonb,
  team jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by_id) REFERENCES recruiters(id) ON DELETE RESTRICT
);
COMMENT ON TABLE job_offers IS "Offres d'emploi";
COMMENT ON COLUMN job_offers.company_id IS "Clé étrangère vers companies(id) — société propriétaire de l'offre";
COMMENT ON COLUMN job_offers.created_by_id IS "Clé étrangère vers recruiters(id) — auteur / créateur de l'offre";
COMMENT ON COLUMN job_offers.title IS "Intitulé du poste affiché";
COMMENT ON COLUMN job_offers.recruiter_email IS "Email du recruteur en charge (optionnel)";
COMMENT ON COLUMN job_offers.raw_description IS "Description complète du poste (HTML/markdown ou texte brut)";
COMMENT ON COLUMN job_offers.benchmarks IS "JSON contenant repères / objectifs chiffrés pour le poste";
COMMENT ON COLUMN job_offers.status IS "Statut de l'offre (ex: 'open', 'closed', 'draft')";
COMMENT ON COLUMN job_offers.contract_type IS "Type de contrat attendu (CDI, CDD, Stage, Alternance)";
COMMENT ON COLUMN job_offers.work_location IS "Lieu de travail (ex: 'Paris, France' ou 'Remote')";
COMMENT ON COLUMN job_offers.work_mode IS "Mode de travail accepté (Plein temps, Remote, Hybride)";
COMMENT ON COLUMN job_offers.experience IS "Niveau d'expérience requis (ex: 'Senior', 'Mid-Level')";
COMMENT ON COLUMN job_offers.rating IS "Note agrégée / score interne de l'offre";
COMMENT ON COLUMN job_offers.posted_at IS "Date/heure de publication effective de l'offre";
COMMENT ON COLUMN job_offers.expires_at IS "Date/heure d'expiration : l'offre n'est plus visible après ce moment";
COMMENT ON COLUMN job_offers.responsibilities IS "Liste JSON des responsabilités du poste";
COMMENT ON COLUMN job_offers.requirements IS "Liste JSON des exigences / compétences requises";
COMMENT ON COLUMN job_offers.skills IS "JSON décrivant les compétences et leur poids/importance";
COMMENT ON COLUMN job_offers.pipeline_stats IS "JSON avec métriques du pipeline (ex: candidats par étape)";
COMMENT ON COLUMN job_offers.team IS "Snapshot JSON de l'équipe de recrutement associée";

-- -------------------------
-- Table: job_offer_team
-- -------------------------
CREATE TABLE job_offer_team (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_offer_id uuid NOT NULL,
  recruiter_id uuid NOT NULL,
  role text,
  tag text,
  FOREIGN KEY (job_offer_id) REFERENCES job_offers(id) ON DELETE CASCADE,
  FOREIGN KEY (recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE
);
COMMENT ON TABLE job_offer_team IS "Table d'association liant recruteurs et offres (membres de l'équipe de recrutement)";
COMMENT ON COLUMN job_offer_team.job_offer_id IS "Référence vers job_offers.id — offre concernée";
COMMENT ON COLUMN job_offer_team.recruiter_id IS "Référence vers recruiters.id — recruteur membre de l'équipe";
COMMENT ON COLUMN job_offer_team.role IS "Rôle dans l'équipe de recrutement (ex: propriétaire, intervieweur)";
COMMENT ON COLUMN job_offer_team.tag IS "Tag court pour affichage (ex: 'Lead', 'Hiring Manager')";

-- -------------------------
-- Pipeline tables: pipeline_stages / pipeline_items / pipeline_events
-- -------------------------
CREATE TABLE pipeline_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_offer_id uuid NOT NULL,
  name text NOT NULL,
  slug text UNIQUE,
  position integer NOT NULL DEFAULT 0,
  color text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (job_offer_id) REFERENCES job_offers(id) ON DELETE CASCADE
);
COMMENT ON TABLE pipeline_stages IS "Étapes du pipeline de recrutement associées à une offre (ex: 'Screening', 'Interview')";
COMMENT ON COLUMN pipeline_stages.job_offer_id IS "Référence vers job_offers.id — offre propriétaire de l'étape";
COMMENT ON COLUMN pipeline_stages.name IS "Nom lisible de l'étape";
COMMENT ON COLUMN pipeline_stages.slug IS "Identifiant unique lisible pour l'URL ou stockage";
COMMENT ON COLUMN pipeline_stages.position IS "Position/order de l'étape (entier)";
COMMENT ON COLUMN pipeline_stages.color IS "Couleur d'affichage optionnelle (hex ou nom CSS)";
COMMENT ON COLUMN pipeline_stages.created_at IS "Horodatage UTC de création";
COMMENT ON COLUMN pipeline_stages.updated_at IS "Horodatage UTC de la dernière mise à jour";

CREATE TABLE pipeline_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL UNIQUE,
  stage_id uuid NOT NULL,
  position integer NOT NULL DEFAULT 0,
  assigned_to_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  FOREIGN KEY (stage_id) REFERENCES pipeline_stages(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_to_id) REFERENCES recruiters(id) ON DELETE SET NULL
);
COMMENT ON TABLE pipeline_items IS "Éléments du pipeline (une candidature positionnée dans une étape)";
COMMENT ON COLUMN pipeline_items.application_id IS "Référence unique vers applications.id (une application peut être dans une seule étape)";
COMMENT ON COLUMN pipeline_items.stage_id IS "Référence vers pipeline_stages.id — étape courante";
COMMENT ON COLUMN pipeline_items.position IS "Position/order dans l'étape pour le tri";
COMMENT ON COLUMN pipeline_items.assigned_to_id IS "Référence optionnelle vers recruiters.id — personne assignée";
COMMENT ON COLUMN pipeline_items.created_at IS "Horodatage UTC de création";
COMMENT ON COLUMN pipeline_items.updated_at IS "Horodatage UTC de la dernière mise à jour";

CREATE TABLE pipeline_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_item_id uuid NOT NULL,
  from_stage_id uuid,
  to_stage_id uuid,
  by_recruiter_id uuid,
  meta jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (pipeline_item_id) REFERENCES pipeline_items(id) ON DELETE CASCADE,
  FOREIGN KEY (from_stage_id) REFERENCES pipeline_stages(id) ON DELETE SET NULL,
  FOREIGN KEY (to_stage_id) REFERENCES pipeline_stages(id) ON DELETE SET NULL,
  FOREIGN KEY (by_recruiter_id) REFERENCES recruiters(id) ON DELETE SET NULL
);
COMMENT ON TABLE pipeline_events IS "Événements historique du pipeline (mouvements/interactions)";
COMMENT ON COLUMN pipeline_events.pipeline_item_id IS "Référence vers pipeline_items.id — élément concerné";
COMMENT ON COLUMN pipeline_events.from_stage_id IS "Étape source (nullable si création directe)";
COMMENT ON COLUMN pipeline_events.to_stage_id IS "Étape destination (nullable si suppression)";
COMMENT ON COLUMN pipeline_events.by_recruiter_id IS "Recruteur ayant effectué l'action";
COMMENT ON COLUMN pipeline_events.meta IS "Métadonnées JSON (durée, raison, notes...)";
COMMENT ON COLUMN pipeline_events.created_at IS "Horodatage UTC de l'événement";

-- Add useful indexes for pipeline
CREATE INDEX idx_pipeline_stages_job_offer_id ON pipeline_stages(job_offer_id);
CREATE INDEX idx_pipeline_items_stage_id ON pipeline_items(stage_id);
CREATE INDEX idx_pipeline_items_assigned_to_id ON pipeline_items(assigned_to_id);
CREATE INDEX idx_pipeline_events_pipeline_item_id ON pipeline_events(pipeline_item_id);

-- -------------------------
-- Table: applications
-- -------------------------
CREATE TABLE applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_offer_id uuid,
  candidate_id uuid NOT NULL,
  cv_file_url text,
  email_body text,
  score double precision,
  ai_analysis_report jsonb,
  status text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (job_offer_id) REFERENCES job_offers(id) ON DELETE SET NULL,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE RESTRICT
);
COMMENT ON TABLE applications IS "Candidatures soumises par des candidats pour des offres";
COMMENT ON COLUMN applications.job_offer_id IS "Référence optionnelle vers job_offers.id (nullable si l'offre a été supprimée)";
COMMENT ON COLUMN applications.candidate_id IS "Référence vers candidates.id (auteur de la candidature)";
COMMENT ON COLUMN applications.cv_file_url IS "Lien (URL) vers le fichier CV téléchargé";
COMMENT ON COLUMN applications.email_body IS "Contenu du message/email envoyé lors de la candidature (si existant)";
COMMENT ON COLUMN applications.score IS "Score numérique attribué à la candidature (ex: 0-100)";
COMMENT ON COLUMN applications.ai_analysis_report IS "Rapport JSON retourné par l'analyse IA (détails, entités, notes)";
COMMENT ON COLUMN applications.status IS "Statut courant de la candidature (ex: 'new', 'screening', 'interview', 'hired')";
COMMENT ON COLUMN applications.received_at IS "Horodatage de réception de la candidature";

-- -------------------------
-- Table: analysis_logs
-- -------------------------
CREATE TABLE analysis_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL,
  step text NOT NULL,
  error_message text,
  duration_ms integer,
  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);
COMMENT ON TABLE analysis_logs IS "Logs de diagnostic/étapes pour le traitement IA des candidatures";
COMMENT ON COLUMN analysis_logs.application_id IS "Référence vers applications.id — la candidature concernée";
COMMENT ON COLUMN analysis_logs.step IS "Nom de l'étape (ex: 'parse', 'extract-names', 'score')";
COMMENT ON COLUMN analysis_logs.error_message IS "Message d'erreur capturé si l'étape a échoué";
COMMENT ON COLUMN analysis_logs.duration_ms IS "Durée d'exécution de l'étape en millisecondes";

-- -------------------------
-- Table: candidate_notes
-- -------------------------
CREATE TABLE candidate_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL,
  author_id uuid,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (author_id) REFERENCES recruiters(id) ON DELETE SET NULL
);
COMMENT ON TABLE candidate_notes IS "Notes internes sur les candidats (visibles par l'équipe recrutement)";
COMMENT ON COLUMN candidate_notes.candidate_id IS "Référence vers candidates.id — candidat concerné";
COMMENT ON COLUMN candidate_notes.author_id IS "Référence vers recruiters.id — auteur de la note (nullable si supprimé)";
COMMENT ON COLUMN candidate_notes.content IS "Texte de la note interne";
COMMENT ON COLUMN candidate_notes.created_at IS "Horodatage UTC de création de la note";

-- -------------------------
-- Table: portals
-- -------------------------
CREATE TABLE portals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  hero_image_url text,
  cta_text text,
  cta_url text,
  form_config jsonb,
  settings jsonb,
  visibility text DEFAULT 'public',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
);
COMMENT ON TABLE portals IS "Portails publics / pages de candidature (ex: page carrière, page candidature dédiée)";
COMMENT ON COLUMN portals.company_id IS "Référence optionnelle vers companies(id) — société propriétaire du portail";
COMMENT ON COLUMN portals.title IS "Titre du portail (affiché en haut de la page)";
COMMENT ON COLUMN portals.slug IS "Identifiant URL unique du portail (ex: 'global-candidate-portal')";
COMMENT ON COLUMN portals.description IS "Brève description du portail";
COMMENT ON COLUMN portals.hero_image_url IS "URL vers l'image principale (bannière) du portail";
COMMENT ON COLUMN portals.cta_text IS "Texte du bouton d'appel à l'action (ex: 'Postuler')";
COMMENT ON COLUMN portals.cta_url IS "URL cible du CTA si applicable";
COMMENT ON COLUMN portals.form_config IS "Configuration JSON du formulaire de candidature (champs, règles, validations)";
COMMENT ON COLUMN portals.settings IS "Paramètres JSON additionnels du portail";
COMMENT ON COLUMN portals.visibility IS "Niveau de visibilité ('public'|'private'|'company')";
COMMENT ON COLUMN portals.is_active IS "Indique si le portail est actif et visible";
COMMENT ON COLUMN portals.created_at IS "Horodatage UTC de création";
COMMENT ON COLUMN portals.updated_at IS "Horodatage UTC de la dernière mise à jour";

-- -------------------------
-- Table: dlq_entries
-- -------------------------
CREATE TABLE dlq_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_job_id text,
  payload jsonb,
  failed_reason text,
  attempts_made integer NOT NULL DEFAULT 0,
  moved_at timestamptz NOT NULL DEFAULT now(),
  requeued boolean NOT NULL DEFAULT false,
  resolved_at timestamptz
);
COMMENT ON TABLE dlq_entries IS "Entrées de la file mort (DLQ) pour les tâches/jobs ayant échoué";
COMMENT ON COLUMN dlq_entries.original_job_id IS "Identifiant original du job (chaîne car peut provenir d'un système externe)";
COMMENT ON COLUMN dlq_entries.payload IS "Payload JSON original de la tâche qui a échoué";
COMMENT ON COLUMN dlq_entries.failed_reason IS "Raison de l'échec (texte libre)";
COMMENT ON COLUMN dlq_entries.attempts_made IS "Nombre de tentatives effectuées";
COMMENT ON COLUMN dlq_entries.moved_at IS "Horodatage du moment où l'entrée a été déplacée vers la DLQ";
COMMENT ON COLUMN dlq_entries.requeued IS "Booléen indiquant si l'entrée a été renvoyée en file d'attente";
COMMENT ON COLUMN dlq_entries.resolved_at IS "Horodatage de résolution, si applicable";

-- -------------------------
-- Table: refresh_tokens
-- -------------------------
CREATE TABLE refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE,
  recruiter_id uuid NOT NULL,
  session_id text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE
);
COMMENT ON TABLE refresh_tokens IS "Tokens de session longue durée (refresh tokens) utilisés pour renouveler l'authentification";
COMMENT ON COLUMN refresh_tokens.token IS "Valeur du refresh token (doit être stockée en sécurité)";
COMMENT ON COLUMN refresh_tokens.recruiter_id IS "Clé étrangère vers recruiters.id — propriétaire du token";
COMMENT ON COLUMN refresh_tokens.session_id IS "Identifiant de session unique pour corréler appareils et sessions";
COMMENT ON COLUMN refresh_tokens.expires_at IS "Date/heure d'expiration du refresh token";
COMMENT ON COLUMN refresh_tokens.revoked IS "Indique si le token a été révoqué";
COMMENT ON COLUMN refresh_tokens.created_at IS "Horodatage de création du token";
-- Add useful indexes
CREATE INDEX idx_job_offers_company_id ON job_offers(company_id);
CREATE INDEX idx_applications_job_offer_id ON applications(job_offer_id);
CREATE INDEX idx_candidates_location ON candidates(location);
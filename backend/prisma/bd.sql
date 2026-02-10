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
  settings jsonb
);
COMMENT ON TABLE companies IS 'Sociétés (tenant / organisation)';
COMMENT ON COLUMN companies.id IS 'Clé primaire (UUID)';
COMMENT ON COLUMN companies.name IS "Nom affiché de l'entreprise";
COMMENT ON COLUMN companies.domain IS 'Domaine optionnel utilisé pour le partitionnement des tenants';
COMMENT ON COLUMN companies.settings IS "Configuration JSON / paramètres de l'entreprise";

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
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT
);
COMMENT ON TABLE recruiters IS "Recruteurs / utilisateurs appartenant à une entreprise";
COMMENT ON COLUMN recruiters.company_id IS 'Clé étrangère vers companies(id)';
COMMENT ON COLUMN recruiters.email IS "Email de connexion (unique)";
COMMENT ON COLUMN recruiters.password_hash IS 'Mot de passe haché';
COMMENT ON COLUMN recruiters.role IS "Rôle (admin, recruteur, etc.)";
COMMENT ON COLUMN recruiters.responsible IS "Nom/étiquette optionnelle de la personne responsable";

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
COMMENT ON TABLE recruiter_emails IS "Adresses email de contact multiples pour un recruteur (étiquetées)";
COMMENT ON COLUMN recruiter_emails.is_primary IS "Indique l'email principal du recruteur";
COMMENT ON COLUMN recruiter_emails.created_at IS "Horodatage de création de l'enregistrement";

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
  latest_cv_url text
);
COMMENT ON TABLE candidates IS "Candidats (dossiers de postulants)";
COMMENT ON COLUMN candidates.email IS "Email du candidat (unique)";
COMMENT ON COLUMN candidates.gaya_score IS "Score GAYA numérique (0-100)";
COMMENT ON COLUMN candidates.skills IS "Tableau/objet JSON des compétences / pondérations";
COMMENT ON COLUMN candidates.latest_cv_url IS "Lien vers le CV le plus récent";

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
COMMENT ON COLUMN job_offers.recruiter_email IS "Email du recruteur en charge (optionnel)";
COMMENT ON COLUMN job_offers.raw_description IS "Description complète du poste (HTML/markdown ou texte)";
COMMENT ON COLUMN job_offers.contract_type IS "CDI, CDD, Stage, Alternance";
COMMENT ON COLUMN job_offers.work_location IS "Chaîne de localisation lisible (ville, télétravail, etc.)";
COMMENT ON COLUMN job_offers.work_mode IS "Plein temps, Télétravail, Hybride";
COMMENT ON COLUMN job_offers.posted_at IS "Horodatage de publication (optionnel)";
COMMENT ON COLUMN job_offers.expires_at IS "Date et heure d'expiration de l'offre";
COMMENT ON COLUMN job_offers.responsibilities IS "Tableau JSON des responsabilités";
COMMENT ON COLUMN job_offers.requirements IS "Tableau JSON des exigences";
COMMENT ON COLUMN job_offers.skills IS "JSON des compétences avec pondérations (ou simple liste)";
COMMENT ON COLUMN job_offers.pipeline_stats IS "Objet JSON contenant les métriques du pipeline";
COMMENT ON COLUMN job_offers.team IS "Instantané pré-calculé de l'équipe (JSON)";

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
COMMENT ON COLUMN job_offer_team.role IS "Rôle dans l'équipe de recrutement (ex: propriétaire, intervieweur)";
COMMENT ON COLUMN job_offer_team.tag IS "Tag court (ex: Lead, Hiring Manager)";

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
COMMENT ON COLUMN applications.cv_file_url IS "Lien stocké vers le CV du candidat";
COMMENT ON COLUMN applications.ai_analysis_report IS "Résultat d'analyse IA (JSON)";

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
COMMENT ON COLUMN analysis_logs.step IS "Nom de l'étape (ex: parse, extract-names, score)";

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
COMMENT ON COLUMN candidate_notes.author_id IS "FK vers recruiters (nullable si l'auteur est supprimé)";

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
COMMENT ON COLUMN dlq_entries.original_job_id IS "Identifiant original du job (chaîne car peut être externe)";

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
COMMENT ON TABLE refresh_tokens IS "Tokens de session longue durée (refresh tokens)";
COMMENT ON COLUMN refresh_tokens.session_id IS "Identifiant de session unique pour corréler les appareils/sessions";
-- Add useful indexes
CREATE INDEX idx_job_offers_company_id ON job_offers(company_id);
CREATE INDEX idx_applications_job_offer_id ON applications(job_offer_id);
CREATE INDEX idx_candidates_location ON candidates(location);
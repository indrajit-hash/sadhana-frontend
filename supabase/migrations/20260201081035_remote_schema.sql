


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."agencies" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "email" "text",
    "website" "text",
    "phone" "text",
    "country_hq" "text",
    "city_hq" "text",
    "years_operating" integer,
    "avg_hourly_rate_usd" numeric(10,2),
    "junior_dev_count" integer,
    "senior_dev_count" integer,
    "secondary_services" "text",
    "projects_completed" integer,
    "has_international_customers" boolean,
    "brochure_url" "text",
    "github_handle" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."agencies" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."agency_technologies" (
    "agency_id" "uuid" NOT NULL,
    "technology_id" "uuid" NOT NULL
);


ALTER TABLE "public"."agency_technologies" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."candidate_applications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "candidate_id" "uuid" NOT NULL,
    "job_requisition_id" "uuid",
    "client_id" "uuid",
    "end_user_client_id" "uuid",
    "position_name" "text",
    "status" "text",
    "general_interview_score" "text",
    "jr_specific_interview_score" "text",
    "client_feedback" "text",
    "internal_notes" "text",
    "sourcer_id" "uuid",
    "cnx_requisition_id" "text",
    "applied_at" timestamp with time zone,
    "status_changed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."candidate_applications" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."candidate_skills" (
    "candidate_id" "uuid" NOT NULL,
    "skill_id" "uuid" NOT NULL
);


ALTER TABLE "public"."candidate_skills" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."candidate_sources" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "source_type" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."candidate_sources" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."candidate_status_definitions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "status_name" "text" NOT NULL,
    "description" "text",
    "sort_order" integer,
    "is_terminal" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."candidate_status_definitions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."candidate_status_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "candidate_id" "uuid" NOT NULL,
    "application_id" "uuid",
    "old_status" "text",
    "new_status" "text" NOT NULL,
    "changed_by" "uuid",
    "changed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "notes" "text"
);


ALTER TABLE "public"."candidate_status_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."candidate_technologies" (
    "candidate_id" "uuid" NOT NULL,
    "technology_id" "uuid" NOT NULL,
    "proficiency" "text",
    "years_exp" numeric(4,1)
);


ALTER TABLE "public"."candidate_technologies" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."candidates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "full_name" "text" NOT NULL,
    "first_name" "text",
    "email" "text",
    "phone" "text",
    "dob" "date",
    "pan_number" "text",
    "country_of_residence" "text",
    "city_of_residence" "text",
    "ready_to_relocate" boolean,
    "preferred_cities" "text",
    "work_permit_usa" boolean,
    "years_experience" numeric(4,1),
    "current_ctc_lpa" numeric(10,2),
    "expected_ctc_lpa" numeric(10,2),
    "current_ctc_usd" numeric(12,2),
    "hourly_rate_usd" numeric(10,2),
    "notice_period_days" integer,
    "shift_timings" "text",
    "highest_qualification" "text",
    "educational_qualification" "text",
    "career_gap_check" "text",
    "career_gap_reason" "text",
    "service_product_exp_check" "text",
    "previous_work_exp" "text",
    "tech_stack" "text",
    "resume_url" "text",
    "linkedin_url" "text",
    "github_id" "text",
    "work_samples_url" "text",
    "primary_os" "text",
    "languages_known" "text",
    "about_self" "text",
    "motivation_to_change" "text",
    "general_interview_score" "text",
    "jr_specific_interview_score" "text",
    "interview_recording_url" "text",
    "culture_screen_recording" "text",
    "general_status" "text",
    "gt_status" "text",
    "source_id" "uuid",
    "source_name" "text",
    "sourcer_id" "uuid",
    "sourcing_credit" "text",
    "poc_credit" "text",
    "suitable_for_jr" "text",
    "suitable_for_client" "text",
    "end_user_client" "text",
    "client_poc" "text",
    "position_name" "text",
    "interviewers" "text",
    "jr_status" "text",
    "next_action_on" "text",
    "cnx_comp_grade" "text",
    "cnx_requisition_id" "text",
    "cnx_recruiter" "text",
    "cnx_pseudo_client" "text",
    "cnx_job_function" "text",
    "cnx_form_screenshots" "text",
    "cnx_workday_link" "text",
    "cnx_amcat_screenshot" "text",
    "cnx_sourcing_status" "text",
    "af_realtime_updates" "text",
    "client_realtime_feedback" "text",
    "gt_comments" "text",
    "cogent_realtime_updates" "text",
    "sourcer_notes" "text",
    "airful_notes" "text",
    "skyline_screening_notes" "text",
    "comments" "text",
    "date_of_joining" "date",
    "final_joining_ctc" numeric(10,2),
    "closure_date" "date",
    "revenue_per_candidate" numeric(12,2),
    "est_revenue_per_candidate" numeric(12,2),
    "est_total_revenue" numeric(12,2),
    "offer_letter_url" "text",
    "whatsapp_link" "text",
    "created_by_name" "text",
    "modified_by_name" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "source_created_at" timestamp with time zone,
    "source_modified_at" timestamp with time zone,
    "resume_text" "text"
);


ALTER TABLE "public"."candidates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."cities" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "country_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."cities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."client_recruiters" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "client_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "phone" "text",
    "email" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."client_recruiters" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."clients" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "sourcing_status" "text",
    "spoc1_name" "text",
    "spoc1_email" "text",
    "spoc2_name" "text",
    "spoc2_email" "text",
    "notes" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."clients" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."closures" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "candidate_id" "uuid",
    "job_requisition_id" "uuid",
    "application_id" "uuid",
    "client_id" "uuid",
    "end_user_client_id" "uuid",
    "candidate_name" "text",
    "position_name" "text",
    "email" "text",
    "phone" "text",
    "preferred_city" "text",
    "jr_status" "text",
    "general_candidate_status" "text",
    "client_poc" "text",
    "final_joining_ctc" numeric(10,2),
    "revenue_per_candidate" numeric(12,2),
    "est_revenue_per_candidate" numeric(12,2),
    "est_total_revenue" numeric(12,2),
    "date_of_joining" "date",
    "closure_date" "date",
    "sourcing_credit" "text",
    "poc_credit" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."closures" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."compensation_modalities" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."compensation_modalities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."countries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "code_prefix" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."countries" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."demand_status_definitions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "status_name" "text" NOT NULL,
    "sort_order" integer,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."demand_status_definitions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."designations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."designations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."employment_types" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."employment_types" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."end_user_clients" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "parent_client_id" "uuid",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."end_user_clients" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."job_applications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "job_title" "text" NOT NULL,
    "job_slug" "text" NOT NULL,
    "full_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "phone" "text" NOT NULL,
    "current_city" "text" NOT NULL,
    "ready_to_relocate" "text",
    "linkedin_url" "text",
    "experience_years" numeric,
    "highest_qualification" "text" NOT NULL,
    "current_ctc" "text",
    "expected_ctc" "text",
    "hourly_rate" "text",
    "notice_period_days" integer,
    "skills" "jsonb" DEFAULT '[]'::"jsonb",
    "tech_stack" "jsonb" DEFAULT '[]'::"jsonb",
    "resume_url" "text",
    "resume_filename" "text",
    "portfolio_url" "text",
    "about_yourself" "text",
    "motivation" "text",
    "referral_source" "text",
    "status" "text" DEFAULT 'new'::"text",
    "notes" "text",
    CONSTRAINT "job_applications_status_check" CHECK (("status" = ANY (ARRAY['new'::"text", 'reviewing'::"text", 'shortlisted'::"text", 'interviewed'::"text", 'offered'::"text", 'hired'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."job_applications" OWNER TO "postgres";


COMMENT ON TABLE "public"."job_applications" IS 'Stores job applications submitted through the Airful website career form';



CREATE TABLE IF NOT EXISTS "public"."job_requisitions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "jr_number" "text" NOT NULL,
    "client_id" "uuid",
    "end_user_client_id" "uuid",
    "position_name_id" "uuid",
    "position_name_text" "text",
    "status_id" "uuid",
    "min_years_exp" numeric(4,1),
    "comp_range" "text",
    "num_open_positions" integer DEFAULT 1,
    "preferred_cities" "text",
    "preferred_countries" "text",
    "priority" integer,
    "engagement_type" "text",
    "nature_of_work" "text",
    "mandatory_technologies" "text",
    "optional_technologies" "text",
    "mandatory_skills" "text",
    "jd_details" "text",
    "search_strategy" "text",
    "hiring_industry_type" "text",
    "jr_journal" "text",
    "cnx_requisition_id" "text",
    "cnx_comp_grade" "text",
    "cnx_job_function" "text",
    "cnx_process" "text",
    "cnx_vertical" "text",
    "cnx_entity" "text",
    "cnx_workday_link" "text",
    "cnx_amcat_link" "text",
    "revenue_impact" numeric(12,2),
    "est_revenue_per_candidate" numeric(12,2),
    "est_total_revenue" numeric(12,2),
    "naukri_post_status" "text",
    "naukri_post_link" "text",
    "linkedin_post_status" "text",
    "linkedin_post_link" "text",
    "foundit_post_status" "text",
    "foundit_post_link" "text",
    "jr_lead_id" "uuid",
    "share_with_partners" boolean DEFAULT false,
    "target_closure_date" "date",
    "actual_closure_date" "date",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."job_requisitions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."jr_required_technologies" (
    "job_requisition_id" "uuid" NOT NULL,
    "technology_id" "uuid" NOT NULL,
    "is_mandatory" boolean DEFAULT true
);


ALTER TABLE "public"."jr_required_technologies" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."jr_sourcers" (
    "job_requisition_id" "uuid" NOT NULL,
    "team_member_id" "uuid" NOT NULL
);


ALTER TABLE "public"."jr_sourcers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."organizations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "domain" "text",
    "logo_url" "text",
    "settings" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."organizations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."position_names" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."position_names" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."skills" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."skills" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."sourcing_channels" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "channel_type" "text" NOT NULL,
    "name" "text" NOT NULL,
    "url" "text",
    "total_members" integer,
    "platform_name" "text",
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."sourcing_channels" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."sourcing_platforms" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "monthly_cost" numeric(10,2),
    "model" "text",
    "using_paid" boolean,
    "candidate_quality" "text",
    "useful_for_roles" "text",
    "pricing" "text",
    "country" "text",
    "web_link" "text",
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."sourcing_platforms" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_members" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "first_name" "text",
    "last_name" "text",
    "work_email" "text" NOT NULL,
    "phone" "text",
    "linkedin_url" "text",
    "current_location" "text",
    "main_toolkit" "text",
    "active_on_clients" "text",
    "availability" "text",
    "employment_status" "text",
    "weekly_capacity" "text",
    "dob" "date",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."team_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."technologies" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "category" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."technologies" OWNER TO "postgres";


ALTER TABLE ONLY "public"."agencies"
    ADD CONSTRAINT "agencies_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."agency_technologies"
    ADD CONSTRAINT "agency_technologies_pkey" PRIMARY KEY ("agency_id", "technology_id");



ALTER TABLE ONLY "public"."candidate_applications"
    ADD CONSTRAINT "candidate_applications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."candidate_skills"
    ADD CONSTRAINT "candidate_skills_pkey" PRIMARY KEY ("candidate_id", "skill_id");



ALTER TABLE ONLY "public"."candidate_sources"
    ADD CONSTRAINT "candidate_sources_organization_id_name_key" UNIQUE ("organization_id", "name");



ALTER TABLE ONLY "public"."candidate_sources"
    ADD CONSTRAINT "candidate_sources_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."candidate_status_definitions"
    ADD CONSTRAINT "candidate_status_definitions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."candidate_status_definitions"
    ADD CONSTRAINT "candidate_status_definitions_status_name_key" UNIQUE ("status_name");



ALTER TABLE ONLY "public"."candidate_status_history"
    ADD CONSTRAINT "candidate_status_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."candidate_technologies"
    ADD CONSTRAINT "candidate_technologies_pkey" PRIMARY KEY ("candidate_id", "technology_id");



ALTER TABLE ONLY "public"."candidates"
    ADD CONSTRAINT "candidates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."cities"
    ADD CONSTRAINT "cities_name_country_id_key" UNIQUE ("name", "country_id");



ALTER TABLE ONLY "public"."cities"
    ADD CONSTRAINT "cities_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."client_recruiters"
    ADD CONSTRAINT "client_recruiters_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."clients"
    ADD CONSTRAINT "clients_organization_id_name_key" UNIQUE ("organization_id", "name");



ALTER TABLE ONLY "public"."clients"
    ADD CONSTRAINT "clients_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."closures"
    ADD CONSTRAINT "closures_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."compensation_modalities"
    ADD CONSTRAINT "compensation_modalities_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."compensation_modalities"
    ADD CONSTRAINT "compensation_modalities_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."countries"
    ADD CONSTRAINT "countries_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."countries"
    ADD CONSTRAINT "countries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."demand_status_definitions"
    ADD CONSTRAINT "demand_status_definitions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."demand_status_definitions"
    ADD CONSTRAINT "demand_status_definitions_status_name_key" UNIQUE ("status_name");



ALTER TABLE ONLY "public"."designations"
    ADD CONSTRAINT "designations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."designations"
    ADD CONSTRAINT "designations_title_key" UNIQUE ("title");



ALTER TABLE ONLY "public"."employment_types"
    ADD CONSTRAINT "employment_types_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."employment_types"
    ADD CONSTRAINT "employment_types_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."end_user_clients"
    ADD CONSTRAINT "end_user_clients_organization_id_name_key" UNIQUE ("organization_id", "name");



ALTER TABLE ONLY "public"."end_user_clients"
    ADD CONSTRAINT "end_user_clients_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."job_applications"
    ADD CONSTRAINT "job_applications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."job_requisitions"
    ADD CONSTRAINT "job_requisitions_organization_id_jr_number_key" UNIQUE ("organization_id", "jr_number");



ALTER TABLE ONLY "public"."job_requisitions"
    ADD CONSTRAINT "job_requisitions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."jr_required_technologies"
    ADD CONSTRAINT "jr_required_technologies_pkey" PRIMARY KEY ("job_requisition_id", "technology_id");



ALTER TABLE ONLY "public"."jr_sourcers"
    ADD CONSTRAINT "jr_sourcers_pkey" PRIMARY KEY ("job_requisition_id", "team_member_id");



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."position_names"
    ADD CONSTRAINT "position_names_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."position_names"
    ADD CONSTRAINT "position_names_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."skills"
    ADD CONSTRAINT "skills_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."skills"
    ADD CONSTRAINT "skills_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."sourcing_channels"
    ADD CONSTRAINT "sourcing_channels_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."sourcing_platforms"
    ADD CONSTRAINT "sourcing_platforms_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_members"
    ADD CONSTRAINT "team_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."technologies"
    ADD CONSTRAINT "technologies_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."technologies"
    ADD CONSTRAINT "technologies_pkey" PRIMARY KEY ("id");



CREATE INDEX "idx_applications_candidate" ON "public"."candidate_applications" USING "btree" ("candidate_id");



CREATE INDEX "idx_applications_composite" ON "public"."candidate_applications" USING "btree" ("organization_id", "status", "created_at" DESC);



CREATE INDEX "idx_applications_jr" ON "public"."candidate_applications" USING "btree" ("job_requisition_id");



CREATE INDEX "idx_applications_status" ON "public"."candidate_applications" USING "btree" ("status");



CREATE INDEX "idx_candidate_tech_candidate" ON "public"."candidate_technologies" USING "btree" ("candidate_id");



CREATE INDEX "idx_candidate_tech_technology" ON "public"."candidate_technologies" USING "btree" ("technology_id");



CREATE INDEX "idx_candidates_city" ON "public"."candidates" USING "btree" ("city_of_residence");



CREATE INDEX "idx_candidates_country" ON "public"."candidates" USING "btree" ("country_of_residence");



CREATE INDEX "idx_candidates_ctc_lpa" ON "public"."candidates" USING "btree" ("current_ctc_lpa") WHERE ("current_ctc_lpa" IS NOT NULL);



CREATE INDEX "idx_candidates_email" ON "public"."candidates" USING "btree" ("email") WHERE ("email" IS NOT NULL);



CREATE INDEX "idx_candidates_experience" ON "public"."candidates" USING "btree" ("years_experience");



CREATE INDEX "idx_candidates_name_gin" ON "public"."candidates" USING "gin" ("to_tsvector"('"simple"'::"regconfig", COALESCE("full_name", ''::"text")));



CREATE INDEX "idx_candidates_notice" ON "public"."candidates" USING "btree" ("notice_period_days") WHERE ("notice_period_days" IS NOT NULL);



CREATE INDEX "idx_candidates_org" ON "public"."candidates" USING "btree" ("organization_id");



CREATE INDEX "idx_candidates_phone" ON "public"."candidates" USING "btree" ("phone") WHERE ("phone" IS NOT NULL);



CREATE INDEX "idx_candidates_search_composite" ON "public"."candidates" USING "btree" ("organization_id", "general_status", "years_experience", "city_of_residence");



CREATE INDEX "idx_candidates_status" ON "public"."candidates" USING "btree" ("general_status");



CREATE INDEX "idx_candidates_tech_stack_gin" ON "public"."candidates" USING "gin" ("to_tsvector"('"english"'::"regconfig", COALESCE("tech_stack", ''::"text")));



CREATE INDEX "idx_closures_client" ON "public"."closures" USING "btree" ("client_id");



CREATE INDEX "idx_closures_date" ON "public"."closures" USING "btree" ("closure_date" DESC);



CREATE INDEX "idx_closures_org" ON "public"."closures" USING "btree" ("organization_id");



CREATE INDEX "idx_job_applications_created_at" ON "public"."job_applications" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_job_applications_job_slug" ON "public"."job_applications" USING "btree" ("job_slug");



CREATE INDEX "idx_job_applications_status" ON "public"."job_applications" USING "btree" ("status");



CREATE INDEX "idx_jr_client" ON "public"."job_requisitions" USING "btree" ("client_id");



CREATE INDEX "idx_jr_number" ON "public"."job_requisitions" USING "btree" ("jr_number");



CREATE INDEX "idx_jr_org" ON "public"."job_requisitions" USING "btree" ("organization_id");



CREATE INDEX "idx_jr_status" ON "public"."job_requisitions" USING "btree" ("status_id");



CREATE INDEX "idx_status_history_candidate" ON "public"."candidate_status_history" USING "btree" ("candidate_id");



CREATE INDEX "idx_status_history_time" ON "public"."candidate_status_history" USING "btree" ("changed_at" DESC);



CREATE INDEX "idx_technologies_name" ON "public"."technologies" USING "btree" ("lower"("name"));



CREATE OR REPLACE TRIGGER "update_job_applications_updated_at" BEFORE UPDATE ON "public"."job_applications" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



ALTER TABLE ONLY "public"."agencies"
    ADD CONSTRAINT "agencies_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."agency_technologies"
    ADD CONSTRAINT "agency_technologies_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."agency_technologies"
    ADD CONSTRAINT "agency_technologies_technology_id_fkey" FOREIGN KEY ("technology_id") REFERENCES "public"."technologies"("id");



ALTER TABLE ONLY "public"."candidate_applications"
    ADD CONSTRAINT "candidate_applications_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id");



ALTER TABLE ONLY "public"."candidate_applications"
    ADD CONSTRAINT "candidate_applications_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "public"."candidate_applications"
    ADD CONSTRAINT "candidate_applications_end_user_client_id_fkey" FOREIGN KEY ("end_user_client_id") REFERENCES "public"."end_user_clients"("id");



ALTER TABLE ONLY "public"."candidate_applications"
    ADD CONSTRAINT "candidate_applications_job_requisition_id_fkey" FOREIGN KEY ("job_requisition_id") REFERENCES "public"."job_requisitions"("id");



ALTER TABLE ONLY "public"."candidate_applications"
    ADD CONSTRAINT "candidate_applications_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."candidate_applications"
    ADD CONSTRAINT "candidate_applications_sourcer_id_fkey" FOREIGN KEY ("sourcer_id") REFERENCES "public"."team_members"("id");



ALTER TABLE ONLY "public"."candidate_skills"
    ADD CONSTRAINT "candidate_skills_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."candidate_skills"
    ADD CONSTRAINT "candidate_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id");



ALTER TABLE ONLY "public"."candidate_sources"
    ADD CONSTRAINT "candidate_sources_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."candidate_status_history"
    ADD CONSTRAINT "candidate_status_history_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."candidate_applications"("id");



ALTER TABLE ONLY "public"."candidate_status_history"
    ADD CONSTRAINT "candidate_status_history_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id");



ALTER TABLE ONLY "public"."candidate_status_history"
    ADD CONSTRAINT "candidate_status_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "public"."team_members"("id");



ALTER TABLE ONLY "public"."candidate_technologies"
    ADD CONSTRAINT "candidate_technologies_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."candidate_technologies"
    ADD CONSTRAINT "candidate_technologies_technology_id_fkey" FOREIGN KEY ("technology_id") REFERENCES "public"."technologies"("id");



ALTER TABLE ONLY "public"."candidates"
    ADD CONSTRAINT "candidates_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."candidates"
    ADD CONSTRAINT "candidates_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "public"."candidate_sources"("id");



ALTER TABLE ONLY "public"."candidates"
    ADD CONSTRAINT "candidates_sourcer_id_fkey" FOREIGN KEY ("sourcer_id") REFERENCES "public"."team_members"("id");



ALTER TABLE ONLY "public"."cities"
    ADD CONSTRAINT "cities_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "public"."countries"("id");



ALTER TABLE ONLY "public"."client_recruiters"
    ADD CONSTRAINT "client_recruiters_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "public"."client_recruiters"
    ADD CONSTRAINT "client_recruiters_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."clients"
    ADD CONSTRAINT "clients_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."closures"
    ADD CONSTRAINT "closures_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."candidate_applications"("id");



ALTER TABLE ONLY "public"."closures"
    ADD CONSTRAINT "closures_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id");



ALTER TABLE ONLY "public"."closures"
    ADD CONSTRAINT "closures_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "public"."closures"
    ADD CONSTRAINT "closures_end_user_client_id_fkey" FOREIGN KEY ("end_user_client_id") REFERENCES "public"."end_user_clients"("id");



ALTER TABLE ONLY "public"."closures"
    ADD CONSTRAINT "closures_job_requisition_id_fkey" FOREIGN KEY ("job_requisition_id") REFERENCES "public"."job_requisitions"("id");



ALTER TABLE ONLY "public"."closures"
    ADD CONSTRAINT "closures_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."end_user_clients"
    ADD CONSTRAINT "end_user_clients_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."end_user_clients"
    ADD CONSTRAINT "end_user_clients_parent_client_id_fkey" FOREIGN KEY ("parent_client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "public"."job_requisitions"
    ADD CONSTRAINT "job_requisitions_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "public"."job_requisitions"
    ADD CONSTRAINT "job_requisitions_end_user_client_id_fkey" FOREIGN KEY ("end_user_client_id") REFERENCES "public"."end_user_clients"("id");



ALTER TABLE ONLY "public"."job_requisitions"
    ADD CONSTRAINT "job_requisitions_jr_lead_id_fkey" FOREIGN KEY ("jr_lead_id") REFERENCES "public"."team_members"("id");



ALTER TABLE ONLY "public"."job_requisitions"
    ADD CONSTRAINT "job_requisitions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."job_requisitions"
    ADD CONSTRAINT "job_requisitions_position_name_id_fkey" FOREIGN KEY ("position_name_id") REFERENCES "public"."position_names"("id");



ALTER TABLE ONLY "public"."job_requisitions"
    ADD CONSTRAINT "job_requisitions_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "public"."demand_status_definitions"("id");



ALTER TABLE ONLY "public"."jr_required_technologies"
    ADD CONSTRAINT "jr_required_technologies_job_requisition_id_fkey" FOREIGN KEY ("job_requisition_id") REFERENCES "public"."job_requisitions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."jr_required_technologies"
    ADD CONSTRAINT "jr_required_technologies_technology_id_fkey" FOREIGN KEY ("technology_id") REFERENCES "public"."technologies"("id");



ALTER TABLE ONLY "public"."jr_sourcers"
    ADD CONSTRAINT "jr_sourcers_job_requisition_id_fkey" FOREIGN KEY ("job_requisition_id") REFERENCES "public"."job_requisitions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."jr_sourcers"
    ADD CONSTRAINT "jr_sourcers_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id");



ALTER TABLE ONLY "public"."sourcing_channels"
    ADD CONSTRAINT "sourcing_channels_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."sourcing_platforms"
    ADD CONSTRAINT "sourcing_platforms_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."team_members"
    ADD CONSTRAINT "team_members_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



CREATE POLICY "Anyone can submit job applications" ON "public"."job_applications" FOR INSERT WITH CHECK (true);



CREATE POLICY "Authenticated users can view job applications" ON "public"."job_applications" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



ALTER TABLE "public"."job_applications" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

























































































































































GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";


















GRANT ALL ON TABLE "public"."agencies" TO "anon";
GRANT ALL ON TABLE "public"."agencies" TO "authenticated";
GRANT ALL ON TABLE "public"."agencies" TO "service_role";



GRANT ALL ON TABLE "public"."agency_technologies" TO "anon";
GRANT ALL ON TABLE "public"."agency_technologies" TO "authenticated";
GRANT ALL ON TABLE "public"."agency_technologies" TO "service_role";



GRANT ALL ON TABLE "public"."candidate_applications" TO "anon";
GRANT ALL ON TABLE "public"."candidate_applications" TO "authenticated";
GRANT ALL ON TABLE "public"."candidate_applications" TO "service_role";



GRANT ALL ON TABLE "public"."candidate_skills" TO "anon";
GRANT ALL ON TABLE "public"."candidate_skills" TO "authenticated";
GRANT ALL ON TABLE "public"."candidate_skills" TO "service_role";



GRANT ALL ON TABLE "public"."candidate_sources" TO "anon";
GRANT ALL ON TABLE "public"."candidate_sources" TO "authenticated";
GRANT ALL ON TABLE "public"."candidate_sources" TO "service_role";



GRANT ALL ON TABLE "public"."candidate_status_definitions" TO "anon";
GRANT ALL ON TABLE "public"."candidate_status_definitions" TO "authenticated";
GRANT ALL ON TABLE "public"."candidate_status_definitions" TO "service_role";



GRANT ALL ON TABLE "public"."candidate_status_history" TO "anon";
GRANT ALL ON TABLE "public"."candidate_status_history" TO "authenticated";
GRANT ALL ON TABLE "public"."candidate_status_history" TO "service_role";



GRANT ALL ON TABLE "public"."candidate_technologies" TO "anon";
GRANT ALL ON TABLE "public"."candidate_technologies" TO "authenticated";
GRANT ALL ON TABLE "public"."candidate_technologies" TO "service_role";



GRANT ALL ON TABLE "public"."candidates" TO "anon";
GRANT ALL ON TABLE "public"."candidates" TO "authenticated";
GRANT ALL ON TABLE "public"."candidates" TO "service_role";



GRANT ALL ON TABLE "public"."cities" TO "anon";
GRANT ALL ON TABLE "public"."cities" TO "authenticated";
GRANT ALL ON TABLE "public"."cities" TO "service_role";



GRANT ALL ON TABLE "public"."client_recruiters" TO "anon";
GRANT ALL ON TABLE "public"."client_recruiters" TO "authenticated";
GRANT ALL ON TABLE "public"."client_recruiters" TO "service_role";



GRANT ALL ON TABLE "public"."clients" TO "anon";
GRANT ALL ON TABLE "public"."clients" TO "authenticated";
GRANT ALL ON TABLE "public"."clients" TO "service_role";



GRANT ALL ON TABLE "public"."closures" TO "anon";
GRANT ALL ON TABLE "public"."closures" TO "authenticated";
GRANT ALL ON TABLE "public"."closures" TO "service_role";



GRANT ALL ON TABLE "public"."compensation_modalities" TO "anon";
GRANT ALL ON TABLE "public"."compensation_modalities" TO "authenticated";
GRANT ALL ON TABLE "public"."compensation_modalities" TO "service_role";



GRANT ALL ON TABLE "public"."countries" TO "anon";
GRANT ALL ON TABLE "public"."countries" TO "authenticated";
GRANT ALL ON TABLE "public"."countries" TO "service_role";



GRANT ALL ON TABLE "public"."demand_status_definitions" TO "anon";
GRANT ALL ON TABLE "public"."demand_status_definitions" TO "authenticated";
GRANT ALL ON TABLE "public"."demand_status_definitions" TO "service_role";



GRANT ALL ON TABLE "public"."designations" TO "anon";
GRANT ALL ON TABLE "public"."designations" TO "authenticated";
GRANT ALL ON TABLE "public"."designations" TO "service_role";



GRANT ALL ON TABLE "public"."employment_types" TO "anon";
GRANT ALL ON TABLE "public"."employment_types" TO "authenticated";
GRANT ALL ON TABLE "public"."employment_types" TO "service_role";



GRANT ALL ON TABLE "public"."end_user_clients" TO "anon";
GRANT ALL ON TABLE "public"."end_user_clients" TO "authenticated";
GRANT ALL ON TABLE "public"."end_user_clients" TO "service_role";



GRANT ALL ON TABLE "public"."job_applications" TO "anon";
GRANT ALL ON TABLE "public"."job_applications" TO "authenticated";
GRANT ALL ON TABLE "public"."job_applications" TO "service_role";



GRANT ALL ON TABLE "public"."job_requisitions" TO "anon";
GRANT ALL ON TABLE "public"."job_requisitions" TO "authenticated";
GRANT ALL ON TABLE "public"."job_requisitions" TO "service_role";



GRANT ALL ON TABLE "public"."jr_required_technologies" TO "anon";
GRANT ALL ON TABLE "public"."jr_required_technologies" TO "authenticated";
GRANT ALL ON TABLE "public"."jr_required_technologies" TO "service_role";



GRANT ALL ON TABLE "public"."jr_sourcers" TO "anon";
GRANT ALL ON TABLE "public"."jr_sourcers" TO "authenticated";
GRANT ALL ON TABLE "public"."jr_sourcers" TO "service_role";



GRANT ALL ON TABLE "public"."organizations" TO "anon";
GRANT ALL ON TABLE "public"."organizations" TO "authenticated";
GRANT ALL ON TABLE "public"."organizations" TO "service_role";



GRANT ALL ON TABLE "public"."position_names" TO "anon";
GRANT ALL ON TABLE "public"."position_names" TO "authenticated";
GRANT ALL ON TABLE "public"."position_names" TO "service_role";



GRANT ALL ON TABLE "public"."skills" TO "anon";
GRANT ALL ON TABLE "public"."skills" TO "authenticated";
GRANT ALL ON TABLE "public"."skills" TO "service_role";



GRANT ALL ON TABLE "public"."sourcing_channels" TO "anon";
GRANT ALL ON TABLE "public"."sourcing_channels" TO "authenticated";
GRANT ALL ON TABLE "public"."sourcing_channels" TO "service_role";



GRANT ALL ON TABLE "public"."sourcing_platforms" TO "anon";
GRANT ALL ON TABLE "public"."sourcing_platforms" TO "authenticated";
GRANT ALL ON TABLE "public"."sourcing_platforms" TO "service_role";



GRANT ALL ON TABLE "public"."team_members" TO "anon";
GRANT ALL ON TABLE "public"."team_members" TO "authenticated";
GRANT ALL ON TABLE "public"."team_members" TO "service_role";



GRANT ALL ON TABLE "public"."technologies" TO "anon";
GRANT ALL ON TABLE "public"."technologies" TO "authenticated";
GRANT ALL ON TABLE "public"."technologies" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";































drop extension if exists "pg_net";


  create policy "Allow public deletes from resumes"
  on "storage"."objects"
  as permissive
  for delete
  to anon, authenticated
using ((bucket_id = 'resumes'::text));



  create policy "Allow public reads from resumes"
  on "storage"."objects"
  as permissive
  for select
  to anon, authenticated
using ((bucket_id = 'resumes'::text));



  create policy "Allow public uploads to resumes"
  on "storage"."objects"
  as permissive
  for insert
  to anon, authenticated
with check ((bucket_id = 'resumes'::text));



  create policy "Anon delete on resumes"
  on "storage"."objects"
  as permissive
  for delete
  to public
using ((bucket_id = 'resumes'::text));



  create policy "Anon insert on resumes"
  on "storage"."objects"
  as permissive
  for insert
  to public
with check ((bucket_id = 'resumes'::text));



  create policy "Anyone can upload resumes"
  on "storage"."objects"
  as permissive
  for insert
  to public
with check ((bucket_id = 'resumes'::text));



  create policy "Authenticated users can read resumes"
  on "storage"."objects"
  as permissive
  for select
  to public
using (((bucket_id = 'resumes'::text) AND (auth.role() = 'authenticated'::text)));



  create policy "Public read access on resumes"
  on "storage"."objects"
  as permissive
  for select
  to public
using ((bucket_id = 'resumes'::text));




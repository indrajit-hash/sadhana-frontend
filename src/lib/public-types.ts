export interface PublicJR {
  id: string;
  jr_number: string | null;
  position_name_text: string | null;
  min_years_exp: number | null;
  comp_range: string | null;
  num_open_positions: number | null;
  preferred_cities: string | null;
  preferred_countries: string | null;
  engagement_type: string | null;
  mandatory_technologies: string | null;
  optional_technologies: string | null;
  jd_details: string | null;
  hiring_industry_type: string | null;
  created_at: string | null;
}

export interface ApplicationFormData {
  full_name: string;
  email: string;
  phone: string;
  city_of_residence: string;
  country_of_residence: string;
  years_experience: string;
  current_ctc_lpa: string;
  tech_stack: string;
  linkedin_url: string;
  highest_qualification: string;
  about_self: string;
}

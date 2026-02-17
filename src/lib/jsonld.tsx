const BASE_URL = "https://airful.work";

// ── Organization ──

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Airful",
    url: BASE_URL,
    logo: `${BASE_URL}/logoairful.png`,
    description:
      "Airful helps businesses find exceptional talent through staff augmentation, contract hiring, and executive search services.",
    contactPoint: {
      "@type": "ContactPoint",
      email: "hello@airful.io",
      contactType: "customer service",
    },
    sameAs: [
      "https://www.linkedin.com/company/airful",
      "https://www.instagram.com/airful.io",
    ],
  };
}

// ── WebSite ──

export function webSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Airful",
    url: BASE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${BASE_URL}/jobs?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

// ── BreadcrumbList ──

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

// ── FAQ ──

export function faqJsonLd(pairs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: pairs.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

// ── JobPosting (external jobs) ──

interface ExternalJobInput {
  title: string;
  company: string | null;
  description_plain: string | null;
  location: string | null;
  is_remote: boolean;
  job_type: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  apply_url: string | null;
  posted_at: string | null;
  expires_at: string | null;
  id: string;
}

const EMPLOYMENT_TYPE_MAP: Record<string, string> = {
  "Full-time": "FULL_TIME",
  "Part-time": "PART_TIME",
  "Contract": "CONTRACTOR",
  "Freelance": "CONTRACTOR",
  "Internship": "INTERN",
  "Temporary": "TEMPORARY",
  "Full Time": "FULL_TIME",
  "Part Time": "PART_TIME",
};

export function jobPostingJsonLd(job: ExternalJobInput) {
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description_plain?.slice(0, 5000) || job.title,
    datePosted: job.posted_at || undefined,
    validThrough: job.expires_at || undefined,
    url: `${BASE_URL}/jobs/${job.id}`,
  };

  if (job.company) {
    ld.hiringOrganization = {
      "@type": "Organization",
      name: job.company,
    };
  }

  if (job.job_type) {
    ld.employmentType = EMPLOYMENT_TYPE_MAP[job.job_type] || "OTHER";
  }

  if (job.is_remote) {
    ld.jobLocationType = "TELECOMMUTE";
  }

  if (job.location && job.location !== "Worldwide" && job.location !== "Remote") {
    ld.jobLocation = {
      "@type": "Place",
      address: { "@type": "PostalAddress", addressLocality: job.location },
    };
  }

  if (job.salary_min || job.salary_max) {
    ld.baseSalary = {
      "@type": "MonetaryAmount",
      currency: job.salary_currency || "USD",
      value: {
        "@type": "QuantitativeValue",
        ...(job.salary_min && { minValue: job.salary_min }),
        ...(job.salary_max && { maxValue: job.salary_max }),
        unitText: "YEAR",
      },
    };
  }

  if (job.apply_url) {
    ld.directApply = true;
  }

  return ld;
}

// ── JobPosting (internal JR) ──

interface JRInput {
  id: string;
  position_name_text: string | null;
  engagement_type: string | null;
  comp_range: string | null;
  preferred_cities: string | null;
  preferred_countries: string | null;
  jd_details: string | null;
  mandatory_technologies: string[] | null;
  created_at: string | null;
}

export function jrJobPostingJsonLd(jr: JRInput) {
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: jr.position_name_text || "Open Position",
    description: jr.jd_details?.slice(0, 5000) || jr.position_name_text || "Open Position",
    datePosted: jr.created_at || undefined,
    url: `${BASE_URL}/careers/${jr.id}`,
    hiringOrganization: organizationJsonLd(),
  };

  if (jr.engagement_type) {
    ld.employmentType = EMPLOYMENT_TYPE_MAP[jr.engagement_type] || "OTHER";
  }

  if (jr.preferred_cities) {
    ld.jobLocation = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: jr.preferred_cities,
        ...(jr.preferred_countries && { addressCountry: jr.preferred_countries }),
      },
    };
  }

  if (jr.mandatory_technologies?.length) {
    ld.skills = jr.mandatory_technologies.join(", ");
  }

  if (jr.comp_range) {
    ld.estimatedSalary = {
      "@type": "MonetaryAmount",
      currency: "USD",
      value: { "@type": "QuantitativeValue", value: jr.comp_range, unitText: "YEAR" },
    };
  }

  ld.directApply = true;

  return ld;
}

// ── Article (case studies) ──

export function articleJsonLd(opts: {
  title: string;
  description: string;
  url: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: opts.title,
    description: opts.description,
    url: opts.url,
    author: organizationJsonLd(),
    publisher: organizationJsonLd(),
  };
}

// ── Render helper ──

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

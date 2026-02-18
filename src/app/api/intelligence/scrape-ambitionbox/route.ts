import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import * as cheerio from "cheerio";

export const maxDuration = 60;

const ALL_ROLES = [
  { slug: "software-engineer", label: "Software Engineer" },
  { slug: "software-developer", label: "Software Developer" },
  { slug: "senior-software-engineer", label: "Senior Software Engineer" },
  { slug: "frontend-developer", label: "Frontend Developer" },
  { slug: "backend-developer", label: "Backend Developer" },
  { slug: "full-stack-developer", label: "Full Stack Developer" },
  { slug: "data-scientist", label: "Data Scientist" },
  { slug: "data-analyst", label: "Data Analyst" },
  { slug: "data-engineer", label: "Data Engineer" },
  { slug: "devops-engineer", label: "DevOps Engineer" },
  { slug: "cloud-engineer", label: "Cloud Engineer" },
  { slug: "machine-learning-engineer", label: "ML Engineer" },
  { slug: "product-manager", label: "Product Manager" },
  { slug: "ux-designer", label: "UX Designer" },
  { slug: "qa-engineer", label: "QA Engineer" },
  { slug: "mobile-developer", label: "Mobile Developer" },
  { slug: "react-developer", label: "React Developer" },
  { slug: "python-developer", label: "Python Developer" },
  { slug: "java-developer", label: "Java Developer" },
  { slug: "node-js-developer", label: "Node.js Developer" },
];

const BATCH_SIZE = 7;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function parseSalaryLPA(text: string): number | null {
  if (!text) return null;
  const cleaned = text.replace(/[₹,\s]/g, "").toLowerCase();
  const match = cleaned.match(/([\d.]+)\s*(l|lakh|lakhs|lpa)?/i);
  if (!match) return null;
  return parseFloat(match[1]);
}

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Batch support: ?batch=0 (default), ?batch=1, ?batch=2
  const batchParam = parseInt(
    request.nextUrl.searchParams.get("batch") || "0",
    10
  );
  const totalBatches = Math.ceil(ALL_ROLES.length / BATCH_SIZE);
  const batchIndex = Math.max(0, Math.min(batchParam, totalBatches - 1));
  const roles = ALL_ROLES.slice(
    batchIndex * BATCH_SIZE,
    (batchIndex + 1) * BATCH_SIZE
  );

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const expires = new Date(
    Date.now() + 8 * 24 * 60 * 60 * 1000
  ).toISOString(); // 8 days
  const rows: Array<Record<string, unknown>> = [];
  const errors: string[] = [];

  for (const role of roles) {
    try {
      const res = await fetch(
        `https://www.ambitionbox.com/salaries/${role.slug}-salary`,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml",
          },
          signal: AbortSignal.timeout(10000),
        }
      );

      if (!res.ok) {
        errors.push(`${role.slug}: HTTP ${res.status}`);
        await sleep(2000);
        continue;
      }

      const html = await res.text();
      const $ = cheerio.load(html);

      // Extract salary data from structured data or page content
      const jsonLd = $('script[type="application/ld+json"]').text();
      let salaryData: {
        min?: number;
        median?: number;
        max?: number;
        currency?: string;
      } = {};

      if (jsonLd) {
        try {
          const structured = JSON.parse(jsonLd);
          if (structured.estimatedSalary) {
            const s = Array.isArray(structured.estimatedSalary)
              ? structured.estimatedSalary[0]
              : structured.estimatedSalary;
            salaryData = {
              min: s.value?.minValue ?? s.minValue,
              median: s.value?.median ?? s.median,
              max: s.value?.maxValue ?? s.maxValue,
              currency: s.currency || "INR",
            };
          }
        } catch {
          // Fall back to HTML parsing
        }
      }

      // Fallback: parse from page text
      if (!salaryData.median) {
        const salaryText = $(".salary-main, .avg-salary, [class*=salary]")
          .first()
          .text();
        const parsed = parseSalaryLPA(salaryText);
        if (parsed) {
          salaryData.median = parsed;
        }
      }

      // Extract experience-wise breakdown if available
      const experienceBreakdown: Array<{
        experience: string;
        salary_lpa: number;
      }> = [];
      $("[class*=experience-salary], .exp-row, table tr").each((_i, el) => {
        const text = $(el).text();
        const expMatch = text.match(
          /(\d+[-–]\d+|\d+\+?)\s*(?:years?|yrs?)/i
        );
        const salMatch = text.match(/₹?\s*([\d.]+)\s*(?:L|Lakh|LPA)/i);
        if (expMatch && salMatch) {
          experienceBreakdown.push({
            experience: expMatch[1] + " years",
            salary_lpa: parseFloat(salMatch[1]),
          });
        }
      });

      // Extract top paying companies if listed
      const topCompanies: Array<{ company: string; salary_lpa: number }> = [];
      $("[class*=company-salary], .company-row").each((_i, el) => {
        const company = $(el)
          .find("[class*=company-name], .name")
          .text()
          .trim();
        const salText = $(el).find("[class*=salary], .amount").text();
        const sal = parseSalaryLPA(salText);
        if (company && sal) {
          topCompanies.push({ company, salary_lpa: sal });
        }
      });

      if (salaryData.median || experienceBreakdown.length > 0) {
        rows.push({
          category: "salary_benchmark",
          data: {
            role: role.label,
            avg_lpa: salaryData.median,
            min_lpa: salaryData.min,
            max_lpa: salaryData.max,
            currency: salaryData.currency || "INR",
            by_experience:
              experienceBreakdown.length > 0
                ? experienceBreakdown
                : undefined,
            top_companies:
              topCompanies.length > 0
                ? topCompanies.slice(0, 10)
                : undefined,
          },
          region: "india",
          role_category: role.slug.split("-")[0],
          source: "ambitionbox",
          collected_at: now,
          expires_at: expires,
        });
      }
    } catch (err) {
      errors.push(
        `${role.slug}: ${err instanceof Error ? err.message : "Unknown"}`
      );
    }

    await sleep(2000); // Polite delay between requests
  }

  // Delete only the roles in this batch, then insert fresh data
  if (rows.length > 0) {
    const batchSlugs = roles.map((r) => r.slug.split("-")[0]);
    for (const slug of batchSlugs) {
      await supabase
        .from("market_intelligence")
        .delete()
        .eq("source", "ambitionbox")
        .eq("role_category", slug);
    }

    const { error } = await supabase.from("market_intelligence").insert(rows);

    if (error) {
      console.error("AmbitionBox insert failed:", error);
      return NextResponse.json({ error: "Insert failed" }, { status: 500 });
    }
  }

  console.log(
    `AmbitionBox scrape batch ${batchIndex}/${totalBatches - 1}: ${rows.length} roles, ${errors.length} errors`
  );
  return NextResponse.json({
    success: true,
    batch: batchIndex,
    totalBatches,
    rows: rows.length,
    errors: errors.length > 0 ? errors : undefined,
  });
}

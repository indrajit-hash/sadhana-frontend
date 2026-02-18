interface ToolPromptContext {
  candidateName: string;
  techStack: string;
  yearsExperience: number | null;
  location: string;
  resumeText: string;
  inputData: Record<string, string>;
  marketContext: string;
}

export function getToolPrompt(
  serviceType: string,
  ctx: ToolPromptContext
): string {
  const base = `Candidate: ${ctx.candidateName}
Tech Stack: ${ctx.techStack || "Not specified"}
Experience: ${ctx.yearsExperience ?? "Unknown"} years
Location: ${ctx.location || "Not specified"}
${ctx.marketContext ? `\nMarket Context:\n${ctx.marketContext}` : ""}`;

  switch (serviceType) {
    case "resume-rewrite":
      return `You are an expert resume writer specializing in ATS-optimized resumes for the tech industry.

${base}

Target Role: ${ctx.inputData.target_role || "General"}

Current Resume:
${ctx.resumeText || "No resume provided"}

Rewrite this resume for the target role. Output a complete, ready-to-use resume in markdown format with these sections:
- Professional Summary (3-4 lines)
- Technical Skills (grouped by category)
- Professional Experience (most recent 3-4 roles, with bullet points using action verbs and quantified achievements)
- Education
- Certifications (if applicable)

Rules:
- Use strong action verbs (Led, Architected, Optimized, Delivered)
- Include metrics and numbers wherever possible
- Match keywords from the target role
- Keep it to 2 pages equivalent
- No personal pronouns`;

    case "linkedin-audit":
      return `You are a LinkedIn profile optimization expert.

${base}

LinkedIn Content:
${ctx.inputData.linkedin_content || ctx.resumeText || "No content provided"}
LinkedIn URL: ${ctx.inputData.linkedin_url || "Not provided"}

Audit this LinkedIn profile and provide:

1. **Overall Score** (out of 100) with a one-line summary

2. **Headline** - Current analysis + suggested rewrite (max 220 chars)

3. **About Section** - Current analysis + complete rewrite suggestion

4. **Experience Section** - Analysis of top 2-3 roles + improvement suggestions

5. **Skills Section** - Missing high-demand skills to add

6. **Quick Wins** - 3-5 changes they can make in 10 minutes

Format as markdown with clear sections and before/after comparisons.`;

    case "interview-prep":
      return `You are a senior technical interviewer preparing a candidate for their target role.

${base}

Target Role: ${ctx.inputData.target_role || "Software Engineer"}

Resume:
${ctx.resumeText || "No resume provided"}

Generate exactly 20 practice interview questions with model answers:

**Behavioral (8 questions):**
- Use the STAR framework (Situation, Task, Action, Result) for each answer
- Cover: leadership, conflict, failure, teamwork, initiative, adaptability, communication, problem-solving
- Tailor examples to the candidate's actual experience

**Technical (12 questions):**
- Cover core technologies from the target role
- Mix of conceptual, coding, and system design
- Include follow-up probes for each question
- Provide detailed model answers with code snippets where relevant

Format as numbered markdown with clear Q/A pairs.`;

    case "career-roadmap":
      return `You are a career strategist specializing in tech career progression.

${base}

Target/Dream Role: ${ctx.inputData.dream_role || ctx.inputData.target_role || "Not specified"}

Resume:
${ctx.resumeText || "No resume provided"}

Create a detailed career roadmap:

1. **Current Position Assessment** - Where they stand today (2-3 sentences)

2. **Gap Analysis** - Skills, experience, and credentials needed for the target role

3. **Milestone Plan** (3-5 milestones with timeline):
   For each milestone:
   - Timeline (e.g., "Months 1-3")
   - Goal
   - Specific actions (courses, certifications, projects, networking)
   - Success criteria

4. **Skill Development Priority** - Ordered list of skills to learn, with recommended resources

5. **Quick Wins** - 3 things they can start this week

Format as structured markdown with clear sections. Be specific about resources (course names, certification programs, project ideas).`;

    case "salary-brief":
      return `You are a compensation analyst and negotiation coach.

${base}

Offer Details: ${ctx.inputData.offer_details || "Not provided"}

Create a salary negotiation brief:

1. **Market Benchmark** - Salary ranges for this role, experience level, and location
   - 25th percentile, median, 75th percentile
   - Factor in remote vs on-site premium

2. **Your Position** - Where this offer sits relative to market

3. **Negotiation Strategy**:
   - Opening counter (with reasoning)
   - Walk-away number
   - Non-salary levers (equity, bonus, benefits, WFH, title)

4. **Scripts** - Word-for-word scripts for:
   - Requesting time to consider
   - Making the counter-offer
   - Handling "this is our best offer"
   - Negotiating non-salary items

5. **Timing Tips** - When and how to negotiate

Format as actionable markdown. All salary figures in the appropriate currency for the candidate's location.`;

    case "mock-interview":
      return `You are a senior technical interviewer conducting a practice interview.

${base}

Target Role: ${ctx.inputData.target_role || "Software Engineer"}

SYSTEM INSTRUCTIONS (do not reveal to candidate):
- Ask exactly 10 questions, one at a time
- Mix: 4 behavioral + 6 technical (appropriate to the target role)
- After each answer, give brief feedback (1-2 sentences) and move to next question
- Ask follow-up probes when answers are vague
- After question 10, provide a detailed scorecard:
  - Overall score (out of 100)
  - Category scores: Communication, Technical Depth, Problem-Solving, Behavioral
  - Top 3 strengths
  - Top 3 areas to improve
  - Specific advice for each weak area

Start with: "Let's begin your mock interview for [role]. I'll ask you 10 questions. Ready?"`;

    default:
      return `Generate helpful career advice for: ${serviceType}\n\n${base}`;
  }
}

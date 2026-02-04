/**
 * Extract a JSON object from LLM output that may contain markdown fences,
 * DeepSeek think tags, or other wrapper text.
 */
export function extractJson(raw: string): string {
  // Strip <think>...</think> tags (DeepSeek R1 models)
  let s = raw.replace(/<think>[\s\S]*?<\/think>/g, "").trim();

  // Extract from markdown code fences
  const fenceMatch = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    s = fenceMatch[1].trim();
  }

  // Find first { and last } to extract JSON object
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start !== -1 && end > start) {
    s = s.slice(start, end + 1);
  }

  return s;
}

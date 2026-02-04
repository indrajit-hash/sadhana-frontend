import { createClient } from "@/lib/supabase/server";

export type EntityType = "candidate" | "job_requisition";

export type EventType =
  | "created"
  | "status_changed"
  | "field_changed"
  | "interview_added"
  | "interview_updated"
  | "resume_uploaded"
  | "email_sent"
  | "ai_matched";

interface LogActivityOptions {
  fieldName?: string;
  oldValue?: string | null;
  newValue?: string | null;
  actorId?: string;
  organizationId: string;
}

/**
 * Log an activity event for a candidate or job requisition.
 * Use this for cross-table events (interviews, resume uploads) that
 * can't be captured by database triggers.
 */
export async function logActivity(
  entityType: EntityType,
  entityId: string,
  eventType: EventType,
  options: LogActivityOptions
): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase.from("activity_log").insert({
    organization_id: options.organizationId,
    entity_type: entityType,
    entity_id: entityId,
    event_type: eventType,
    field_name: options.fieldName ?? null,
    old_value: options.oldValue ?? null,
    new_value: options.newValue ?? null,
    actor_id: options.actorId ?? null,
  });

  if (error) {
    // Log but don't throw — activity logging should not break the main operation
    console.error("Failed to log activity:", error);
  }
}

/**
 * Set the current user ID in the Postgres session for trigger-based logging.
 * Call this before any update operation on candidates or job_requisitions.
 */
export async function setActivityActor(userId: string): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("set_config", {
    setting: "app.current_user_id",
    value: userId,
    is_local: true,
  });
}

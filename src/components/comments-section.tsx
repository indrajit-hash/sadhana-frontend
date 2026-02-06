"use client";

import { useState, useRef } from "react";
import { Send, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { createClient } from "@/lib/supabase/client";
import type { Comment } from "@/lib/types";
import { MentionAutocomplete, parseMentions, CommentBody } from "@/components/mention-autocomplete";

const supabase = createClient();

interface CommentsSectionProps {
  entityType: "candidate" | "job_requisition";
  entityId: string;
  initialComments: Comment[];
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function getInitials(name: string | null, email: string | null): string {
  if (name) {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  return (email?.charAt(0) || "?").toUpperCase();
}

function getDisplayName(author: Comment["author"]): string {
  if (!author) return "Unknown";
  return author.full_name || author.email?.split("@")[0] || "Unknown";
}

export function CommentsSection({ entityType, entityId, initialComments }: CommentsSectionProps) {
  const user = useAuth();
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async () => {
    const trimmed = body.trim();
    if (!trimmed) return;

    setSending(true);
    try {
      // Parse mentions from the comment body
      const { userIds: mentionedUserIds } = parseMentions(trimmed);

      const { data, error } = await supabase
        .from("comments")
        .insert({
          entity_type: entityType,
          entity_id: entityId,
          body: trimmed,
          author_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      // Build the comment with author info from current user context
      const newComment: Comment = {
        ...data,
        author: { full_name: user.displayName, email: user.email },
      };
      setComments((prev) => [...prev, newComment]);
      setBody("");

      // Only notify mentioned users (excluding self)
      const recipientIds = mentionedUserIds.filter((id) => id !== user.id);

      if (recipientIds.length > 0) {
        await supabase.from("notifications").insert(
          recipientIds.map((recipientId) => ({
            recipient_id: recipientId,
            type: "comment" as const,
            entity_type: entityType,
            entity_id: entityId,
            comment_id: data.id,
            actor_id: user.id,
          }))
        );
      }

      toast.success("Comment added");
    } catch {
      toast.error("Failed to add comment");
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    const { error } = await supabase.from("comments").delete().eq("id", commentId);
    if (error) {
      toast.error("Failed to delete comment");
      return;
    }
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    toast.success("Comment deleted");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between py-2 text-left"
      >
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Comments ({comments.length})
        </h3>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>

      {isExpanded && (
        <div className="rounded-lg border border-border bg-card p-4">
          {/* Comment list */}
          {comments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-2 mb-3">
              No comments yet. Start the discussion.
            </p>
          ) : (
            <div className="space-y-3 mb-4">
              {comments.map((comment) => (
                <div key={comment.id} className="group flex gap-2.5">
                  {/* Avatar */}
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary mt-0.5">
                    {getInitials(comment.author?.full_name ?? null, comment.author?.email ?? null)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium">
                        {getDisplayName(comment.author)}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {formatRelativeTime(comment.created_at)}
                      </span>

                      {comment.author_id === user.id && (
                        <button
                          onClick={() => handleDelete(comment.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity ml-auto"
                          title="Delete comment"
                        >
                          <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive transition-colors" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-foreground/90 whitespace-pre-wrap mt-0.5 leading-relaxed">
                      <CommentBody text={comment.body} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Input area */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Textarea
                ref={textareaRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Add a comment... Use @ to mention (⌘+Enter to send)"
                className="min-h-[60px] resize-none text-sm"
                rows={2}
              />
              <MentionAutocomplete
                textareaRef={textareaRef}
                value={body}
                onChange={setBody}
              />
            </div>
            <Button
              size="sm"
              onClick={handleSubmit}
              disabled={sending || !body.trim()}
              className="h-auto self-end"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

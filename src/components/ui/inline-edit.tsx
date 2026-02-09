"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Pencil, Loader2, ExternalLink, ChevronDown, ChevronUp, Check, ChevronsUpDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { LookupOption } from "@/lib/types";

interface BaseProps {
  label: string;
  fieldName: string;
  onSave: (fieldName: string, value: string | number | boolean | null) => Promise<boolean>;
  className?: string;
  readOnly?: boolean;
}

interface TextProps extends BaseProps {
  type: "text";
  value: string | null;
}

interface NumberProps extends BaseProps {
  type: "number";
  value: number | null;
}

interface TextareaProps extends BaseProps {
  type: "textarea";
  value: string | null;
}

interface DateProps extends BaseProps {
  type: "date";
  value: string | null;
}

interface BooleanProps extends BaseProps {
  type: "boolean";
  value: boolean | null;
}

interface SelectProps extends BaseProps {
  type: "select";
  value: string | null;
  options: LookupOption[];
}

interface UrlProps extends BaseProps {
  type: "url";
  value: string | null;
}

type InlineEditProps =
  | TextProps
  | NumberProps
  | TextareaProps
  | DateProps
  | BooleanProps
  | SelectProps
  | UrlProps;

export function InlineEdit(props: InlineEditProps) {
  const { label, fieldName, onSave, className, readOnly, type } = props;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<string>("");
  const [expanded, setExpanded] = useState(false);
  const [needsExpand, setNeedsExpand] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  const value = props.value;
  const displayValue = getDisplayValue(props);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      if (inputRef.current instanceof HTMLInputElement && type !== "date") {
        inputRef.current.select();
      }
    }
  }, [editing, type]);

  const startEditing = useCallback(() => {
    if (readOnly || saving) return;
    if (type === "text" || type === "url") {
      setDraft((value as string) ?? "");
    } else if (type === "number") {
      setDraft(value != null ? String(value) : "");
    } else if (type === "textarea") {
      setDraft((value as string) ?? "");
    } else if (type === "date") {
      setDraft((value as string) ?? "");
    }
    setEditing(true);
  }, [readOnly, saving, type, value]);

  const cancel = useCallback(() => {
    setEditing(false);
    setDraft("");
  }, []);

  const save = useCallback(
    async (newValue: string | number | boolean | null) => {
      // Don't save if value hasn't changed
      if (newValue === value || (newValue === "" && value === null)) {
        setEditing(false);
        return;
      }
      setSaving(true);
      const success = await onSave(fieldName, newValue === "" ? null : newValue);
      setSaving(false);
      if (success) {
        setEditing(false);
      }
    },
    [fieldName, onSave, value]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        cancel();
      } else if (e.key === "Enter" && type !== "textarea") {
        e.preventDefault();
        if (type === "number") {
          save(draft === "" ? null : Number(draft));
        } else {
          save(draft);
        }
      } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && type === "textarea") {
        e.preventDefault();
        save(draft);
      }
    },
    [cancel, draft, save, type]
  );

  const handleBlur = useCallback(() => {
    if (type === "number") {
      save(draft === "" ? null : Number(draft));
    } else {
      save(draft);
    }
  }, [draft, save, type]);

  // Boolean: always interactive toggle
  if (type === "boolean") {
    return (
      <div className={cn("flex items-center justify-between py-1.5", className)}>
        <span className="text-xs text-muted-foreground">{label}</span>
        <button
          type="button"
          disabled={readOnly || saving}
          onClick={async () => {
            const newVal = !(value ?? false);
            setSaving(true);
            await onSave(fieldName, newVal);
            setSaving(false);
          }}
          className={cn(
            "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "disabled:cursor-not-allowed disabled:opacity-50",
            value ? "bg-primary border-primary" : "bg-muted/50 border-border"
          )}
        >
          {saving ? (
            <Loader2 className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 animate-spin text-primary-foreground" />
          ) : (
            <span
              className={cn(
                "pointer-events-none block h-4 w-4 rounded-full shadow-sm transition-transform",
                value ? "bg-primary-foreground translate-x-4" : "bg-foreground/70 translate-x-0.5"
              )}
            />
          )}
        </button>
      </div>
    );
  }

  // Select: searchable combobox (Popover + Command)
  if (type === "select") {
    const selectValue = (value as string) ?? "";
    const options = (props as SelectProps).options;
    const selectedLabel = options.find((o) => o.value === selectValue)?.label;
    return (
      <div className={cn("space-y-1 py-1.5", className)}>
        <span className="text-xs text-muted-foreground">{label}</span>
        {readOnly ? (
          <p className="text-sm text-foreground">{displayValue}</p>
        ) : (
          <Popover open={editing} onOpenChange={setEditing}>
            <PopoverTrigger asChild>
              <button
                type="button"
                disabled={saving}
                className={cn(
                  "flex h-8 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 text-sm shadow-xs",
                  "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  !selectValue && "text-muted-foreground"
                )}
              >
                {saving ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <span className="truncate">{selectedLabel ?? "Not set"}</span>
                )}
                <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
              <Command>
                <CommandInput placeholder={`Search ${label.toLowerCase()}...`} />
                <CommandList>
                  <CommandEmpty>No match found.</CommandEmpty>
                  <CommandGroup>
                    <CommandItem
                      value="__not_set__"
                      onSelect={async () => {
                        setEditing(false);
                        setSaving(true);
                        await onSave(fieldName, null);
                        setSaving(false);
                      }}
                      className="text-muted-foreground"
                    >
                      Not set
                      {!selectValue && <Check className="ml-auto h-3.5 w-3.5" />}
                    </CommandItem>
                    {options.map((opt) => (
                      <CommandItem
                        key={opt.value}
                        value={opt.label}
                        onSelect={async () => {
                          setEditing(false);
                          setSaving(true);
                          await onSave(fieldName, opt.value);
                          setSaving(false);
                        }}
                      >
                        {opt.label}
                        {selectValue === opt.value && <Check className="ml-auto h-3.5 w-3.5" />}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        )}
      </div>
    );
  }

  // Detect if textarea content overflows the collapsed height
  useEffect(() => {
    if (type === "textarea" && value && textRef.current && !editing) {
      setNeedsExpand(textRef.current.scrollHeight > textRef.current.clientHeight);
    }
  }, [type, value, editing]);

  // All other types: display mode vs edit mode
  if (!editing) {
    // Textarea display: expandable with show more/less
    if (type === "textarea" && value) {
      return (
        <div className={cn("group space-y-1 py-1.5", className)}>
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground">{label}</span>
            {!readOnly && !saving && (
              <Pencil
                className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                onClick={startEditing}
              />
            )}
            {saving && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
          </div>
          <div className="relative">
            <div
              ref={textRef}
              className={cn(
                "text-sm text-foreground whitespace-pre-wrap overflow-hidden transition-[max-height] duration-200",
                !expanded && "max-h-[120px]"
              )}
            >
              {displayValue}
            </div>
            {!expanded && needsExpand && (
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-card to-transparent pointer-events-none" />
            )}
          </div>
          {needsExpand && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
            >
              {expanded ? (
                <>
                  <ChevronUp className="h-3 w-3" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" />
                  Show more
                </>
              )}
            </button>
          )}
        </div>
      );
    }

    return (
      <div
        className={cn("group space-y-1 py-1.5", !readOnly && "cursor-pointer", className)}
        onClick={readOnly ? undefined : startEditing}
      >
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground">{label}</span>
          {!readOnly && !saving && (
            <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          )}
          {saving && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
        </div>
        {type === "url" && value ? (
          <a
            href={value as string}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {displayValue}
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          <p className={cn("text-sm", value != null && value !== "" ? "text-foreground" : "text-muted-foreground italic")}>
            {displayValue}
          </p>
        )}
      </div>
    );
  }

  // Edit mode
  if (type === "textarea") {
    return (
      <div className={cn("space-y-1 py-1.5", className)}>
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground">{label}</span>
          {saving && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
        </div>
        <textarea
          ref={(el) => {
            (inputRef as React.RefObject<HTMLTextAreaElement | null>).current = el;
            // Auto-resize to content on mount
            if (el) {
              el.style.height = "auto";
              el.style.height = Math.max(120, Math.min(el.scrollHeight, 500)) + "px";
            }
          }}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            // Auto-resize on typing
            e.target.style.height = "auto";
            e.target.style.height = Math.max(120, Math.min(e.target.scrollHeight, 500)) + "px";
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          disabled={saving}
          className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none disabled:opacity-50 resize-y min-h-[120px] max-h-[500px]"
        />
        <p className="text-[10px] text-muted-foreground">Cmd+Enter to save, Esc to cancel</p>
      </div>
    );
  }

  // Text, number, date, url inputs
  return (
    <div className={cn("space-y-1 py-1.5", className)}>
      <div className="flex items-center gap-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        {saving && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
      </div>
      <Input
        ref={inputRef as React.RefObject<HTMLInputElement>}
        type={type === "number" ? "number" : type === "date" ? "date" : "text"}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          if (type === "date") {
            save(e.target.value || null);
          }
        }}
        onKeyDown={handleKeyDown}
        onBlur={type === "date" ? undefined : handleBlur}
        disabled={saving}
        className="h-8 text-sm"
      />
    </div>
  );
}

function getDisplayValue(props: InlineEditProps): string {
  const { type, value } = props;
  if (value == null || value === "") return "Not set";

  switch (type) {
    case "boolean":
      return value ? "Yes" : "No";
    case "number":
      return typeof value === "number" ? value.toLocaleString() : String(value);
    case "date":
      if (typeof value === "string") {
        try {
          return new Date(value).toLocaleDateString("en-IN", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
        } catch {
          return value;
        }
      }
      return String(value);
    case "select": {
      const opt = (props as SelectProps).options.find((o) => o.value === value);
      return opt?.label ?? String(value);
    }
    case "url":
      try {
        return new URL(value as string).hostname;
      } catch {
        return String(value);
      }
    default:
      return String(value);
  }
}

"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";

const supabase = createClient();

export interface MentionUser {
  id: string;
  display_name: string;
}

interface MentionAutocompleteProps {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (value: string) => void;
  onMentionInsert?: (user: MentionUser) => void;
}

export function MentionAutocomplete({
  textareaRef,
  value,
  onChange,
  onMentionInsert,
}: MentionAutocompleteProps) {
  const user = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const [users, setUsers] = useState<MentionUser[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<MentionUser[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mentionStart, setMentionStart] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch org users on mount
  useEffect(() => {
    async function fetchUsers() {
      if (!user.organizationId) return;
      const { data } = await supabase
        .from("profiles")
        .select("id, display_name")
        .eq("organization_id", user.organizationId)
        .neq("id", user.id)
        .order("display_name");
      if (data) {
        setUsers(data.filter((u) => u.display_name));
      }
    }
    fetchUsers();
  }, [user.organizationId, user.id]);

  // Filter users based on search query
  useEffect(() => {
    if (searchQuery) {
      const lower = searchQuery.toLowerCase();
      setFilteredUsers(
        users.filter((u) =>
          u.display_name?.toLowerCase().includes(lower)
        )
      );
    } else {
      setFilteredUsers(users);
    }
    setSelectedIndex(0);
  }, [searchQuery, users]);

  // Detect @ and show dropdown
  const handleInput = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const cursorPos = textarea.selectionStart;
    const textBeforeCursor = value.slice(0, cursorPos);

    // Find the last @ that isn't part of an existing mention
    const atIndex = textBeforeCursor.lastIndexOf("@");

    if (atIndex !== -1) {
      const textBetween = textBeforeCursor.slice(atIndex + 1);
      // Check if we're in a valid mention context (no spaces or special chars except what we're typing)
      const isValidMentionContext = /^[a-zA-Z0-9_\- ]*$/.test(textBetween);
      // Check the character before @ is either start or whitespace
      const charBefore = atIndex > 0 ? value[atIndex - 1] : " ";
      const isAtStart = charBefore === " " || charBefore === "\n" || atIndex === 0;

      if (isValidMentionContext && isAtStart && textBetween.length < 30) {
        setMentionStart(atIndex);
        setSearchQuery(textBetween);
        setShowDropdown(true);

        // Calculate dropdown position
        calculateDropdownPosition(textarea, atIndex);
        return;
      }
    }

    setShowDropdown(false);
    setMentionStart(null);
  }, [value, textareaRef]);

  // Calculate dropdown position relative to @ symbol
  const calculateDropdownPosition = (textarea: HTMLTextAreaElement, atIndex: number) => {
    // Get textarea position
    const rect = textarea.getBoundingClientRect();
    const style = window.getComputedStyle(textarea);
    const lineHeight = parseInt(style.lineHeight) || 20;
    const paddingLeft = parseInt(style.paddingLeft) || 0;
    const paddingTop = parseInt(style.paddingTop) || 0;

    // Simple estimation - position below textarea at start
    // For a more accurate position, we'd need a hidden div technique
    setDropdownPosition({
      top: rect.height + 4,
      left: paddingLeft,
    });
  };

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!showDropdown) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < filteredUsers.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredUsers.length - 1
        );
      } else if (e.key === "Enter" || e.key === "Tab") {
        if (filteredUsers.length > 0) {
          e.preventDefault();
          selectUser(filteredUsers[selectedIndex]);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        setShowDropdown(false);
      }
    },
    [showDropdown, filteredUsers, selectedIndex]
  );

  // Select user and insert mention
  const selectUser = (selectedUser: MentionUser) => {
    if (mentionStart === null) return;

    const textarea = textareaRef.current;
    if (!textarea) return;

    const cursorPos = textarea.selectionStart;
    const before = value.slice(0, mentionStart);
    const after = value.slice(cursorPos);

    // Insert mention in format @[Name](id) - will be parsed on display
    const mentionText = `@[${selectedUser.display_name}](${selectedUser.id}) `;
    const newValue = before + mentionText + after;

    onChange(newValue);
    setShowDropdown(false);
    setMentionStart(null);

    // Move cursor after mention
    setTimeout(() => {
      const newCursorPos = mentionStart + mentionText.length;
      textarea.focus();
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);

    onMentionInsert?.(selectedUser);
  };

  // Attach event listeners
  useEffect(() => {
    handleInput();
  }, [value, handleInput]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.addEventListener("keydown", handleKeyDown);
    return () => textarea.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown, textareaRef]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        textareaRef.current &&
        !textareaRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [textareaRef]);

  if (!showDropdown || filteredUsers.length === 0) return null;

  return (
    <div
      ref={dropdownRef}
      className="absolute z-50 w-56 max-h-48 overflow-y-auto rounded-md border border-border bg-popover shadow-lg"
      style={{ top: dropdownPosition.top, left: dropdownPosition.left }}
    >
      {filteredUsers.slice(0, 8).map((u, index) => (
        <button
          key={u.id}
          type="button"
          className={`w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2 ${
            index === selectedIndex ? "bg-accent" : ""
          }`}
          onClick={() => selectUser(u)}
          onMouseEnter={() => setSelectedIndex(index)}
        >
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
            {u.display_name
              ?.split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <span className="truncate">{u.display_name}</span>
        </button>
      ))}
    </div>
  );
}

// Utility to parse mentions from text and extract user IDs
export function parseMentions(text: string): { userIds: string[]; displayText: string } {
  const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g;
  const userIds: string[] = [];

  let match;
  while ((match = mentionRegex.exec(text)) !== null) {
    userIds.push(match[2]); // The ID is in the second capture group
  }

  // Replace @[Name](id) with @Name for display (actual rendering will handle highlighting)
  const displayText = text.replace(mentionRegex, "@$1");

  return { userIds: [...new Set(userIds)], displayText };
}

// Component to render comment body with highlighted mentions
export function CommentBody({ text }: { text: string }) {
  const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = mentionRegex.exec(text)) !== null) {
    // Add text before the mention
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    // Add the highlighted mention
    const displayName = match[1];
    parts.push(
      <span
        key={key++}
        className="inline-flex items-center rounded bg-primary/15 px-1 text-primary font-medium"
      >
        @{displayName}
      </span>
    );

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
}

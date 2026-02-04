# Sadhana Backlog

## Bugs

(none yet)

---

## Features

(none yet)

---

## Tech Debt

(none yet)

---

## Resolved

### BL-006: Duplicate candidate statuses in dropdown (FIXED)
- **Resolution:** Removed 7 duplicate statuses from PIPELINE_STAGES constant, added "Sent to Client" status
- **Files changed:** `src/lib/types.ts`

### BL-005: Sourcer dropdown missing values on candidate detail page (FIXED)
- **Resolution:** Fixed Select component in InlineEdit to include "Not set" option and properly handle empty/null values
- **Files changed:** `src/components/ui/inline-edit.tsx`

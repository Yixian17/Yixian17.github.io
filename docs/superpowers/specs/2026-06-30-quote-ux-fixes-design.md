# Quote Page UX Fixes

**Date:** 2026-06-30  
**Status:** Approved  
**Branch:** `feature/obj-3mf-support`

## Problems

1. Navigating to any page does not reset scroll position — users land mid-page.
2. Uploading a file to the quote dropzone shows a blank gap during parsing (no visible loading state), and the dropzone remains clickable while a file is being processed.
3. The 3D model viewer orbit controls are too sensitive and twitchy.

## Fixes

---

### Fix 1 — Global Scroll-to-Top

**File:** `src/App.tsx`

Add `<ScrollRestoration />` from `react-router-dom` inside the router. React Router fires `window.scrollTo(0, 0)` on every navigation automatically. No logic needed.

---

### Fix 2 — Dropzone Loading State + Clickable-While-Parsing Bug

**File:** `src/components/quote/FileDropzone.tsx`

**Blank gap (animation):** `AnimatePresence mode="wait"` exits the old content before entering the new content, producing a blank frame between the two. Remove `mode="wait"` so exit and enter animations run concurrently — no gap.

**Clickable-while-parsing bug:** Pass `disabled: status === 'parsing'` to `useDropzone()`. When disabled, react-dropzone ignores all click and drag events. The dropzone container also receives `pointer-events-none` and reduced opacity (`opacity-60`) while parsing to visually communicate the locked state.

---

### Fix 3 — Orbit Controls Tuning

**File:** `src/components/scene/ModelViewer.tsx`  
**File:** `src/pages/QuotePage.tsx` (hint text only)

| Prop | Before | After | Reason |
|------|--------|-------|--------|
| `dampingFactor` | `0.05` | `0.15` | Smoother deceleration after releasing mouse |
| `rotateSpeed` | *(default 1.0)* | `0.6` | 40% slower rotation, less sensitive |
| `zoomSpeed` | *(default 1.0)* | `0.8` | Slightly slower scroll zoom |
| `minDistance` | *(none)* | `1.5` | Prevents zooming inside the mesh |
| `maxDistance` | *(none)* | `12` | Prevents losing the model in empty space |

Hint text in `QuotePage.tsx` updated from:
> `"Drag to rotate · Scroll to zoom · Right-click to pan"`

To:
> `"Left drag to rotate · Scroll to zoom · Right drag to pan"`

## Files Changed

| File | Change |
|------|--------|
| `src/App.tsx` | Add `<ScrollRestoration />` |
| `src/components/quote/FileDropzone.tsx` | Remove `mode="wait"`, add `disabled` to dropzone, add visual locked state |
| `src/components/scene/ModelViewer.tsx` | Tune OrbitControls props |
| `src/pages/QuotePage.tsx` | Update hint text |

## Out of Scope

- Loading state for the 3D model viewer canvas (Suspense fallback) — not reported as a problem
- Any changes to pricing, order flow, or other pages

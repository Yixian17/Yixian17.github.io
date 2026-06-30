# OBJ & 3MF File Format Support

**Date:** 2026-06-30  
**Status:** Approved

## Problem

The quote page accepts `.obj` and `.3mf` file uploads but immediately throws an error because only the STL parser is implemented. Users with valid `.obj` or `.3mf` files cannot get a price estimate.

## Goal

Parse OBJ and 3MF files for volume estimation (pricing) and 3D preview, with the same output shape as the existing STL parser so no downstream changes are needed.

## Scope

- Add OBJ and 3MF parsing to `src/lib/stl-parser.ts`
- Add a single `parseModelFile(file)` dispatcher as the new public entry point
- Update `FileDropzone.tsx` to use the dispatcher and remove the STL-only guard
- Multi-body files: all mesh volumes are summed (total material for the print job)

## Out of Scope

- Material/texture loading (not needed for pricing)
- OBJ `.mtl` sidecar file support
- Changing the 3D viewer behaviour per format

## Architecture

### `src/lib/stl-parser.ts` additions

```
parseOBJFile(file: File): Promise<ParsedModel>
  - Reads file as text (OBJ is text-based)
  - Uses OBJLoader from three/addons/loaders/OBJLoader.js
  - Traverses returned THREE.Group, collects all Mesh BufferGeometries
  - Merges with mergeGeometries() from three/addons/utils/BufferGeometryUtils.js
  - Runs existing computeVolumeFromPositions() on merged geometry
  - Returns ParsedModel (same interface as STL)

parse3MFFile(file: File): Promise<ParsedModel>
  - Reads file as ArrayBuffer (3MF is a ZIP binary)
  - Uses ThreeMFLoader from three/addons/loaders/3MFLoader.js
  - Same traversal + merge + volume pattern as OBJ
  - Returns ParsedModel

parseModelFile(file: File): Promise<ParsedModel>
  - Public dispatcher — reads file extension
  - Routes to parseSTLFile / parseOBJFile / parse3MFFile
  - Throws descriptive error for unsupported extensions
```

### `src/components/quote/FileDropzone.tsx` changes

- Import `parseModelFile` instead of `parseSTLFile`
- Delete the `if (ext !== 'stl') throw ...` block (3 lines)
- No other changes needed

## Data Flow

```
User drops file
  → FileDropzone.onDrop()
    → parseModelFile(file)           ← new dispatcher
      → parseSTLFile / parseOBJFile / parse3MFFile
        → mergeGeometries (OBJ/3MF only)
        → computeVolumeFromPositions  ← unchanged
        → normalizeGeometryForDisplay ← unchanged
      → ParsedModel { geometry, volumeCm3, dimensions }
    → onFileParsed(model, file)      ← unchanged
  → ModelViewer renders geometry     ← unchanged
  → PriceBreakdown calculates price  ← unchanged
```

## Error Handling

- Unsupported extension → `parseModelFile` throws: `"Unsupported file format: .<ext>. Please upload an STL, OBJ, or 3MF file."`
- Parse failure → each parser wraps errors with format-specific message: `"Failed to parse OBJ file: <reason>"`
- Empty/no mesh found → throw: `"No printable geometry found in file."`

## Branching

- Feature branch: `feature/obj-3mf-support` (off `master`)
- Vercel preview deploy for playtesting
- Merge to `master` only after approval

## Files Changed

| File | Change |
|------|--------|
| `src/lib/stl-parser.ts` | Add `parseOBJFile`, `parse3MFFile`, `parseModelFile` |
| `src/components/quote/FileDropzone.tsx` | Swap import, remove STL-only guard |

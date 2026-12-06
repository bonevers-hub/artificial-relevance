# Architecture

The studio is a static application. It opens from the filesystem and from a static origin using the same relative assets. Use HTTP for stable origin storage. The initial repository contained the prototype, README, AGENTS instructions and an equivalent ZIP archive. The task adds the roadmap, technical documentation, browser tests and separate runtime files.

| File | Responsibility |
| --- | --- |
| `index.html` | Semantic document, eight module destinations, native controls and captions |
| `assets/studio.css` | Design tokens, responsive layout, focus and print styles |
| `src/locales.js` | Locale registry, complete dictionaries and currency formatting |
| `src/research.js` | Regions, source records, venue types and observation model |
| `src/plans.js` | Proposed plan, entitlement, quota and credit definitions |
| `src/concept.js` | Preference validation, recombination, brief composition and export signature |
| `src/studio.js` | DOM bindings, accessible controls, view rendering and browser exports |

Use deferred classic scripts in the order declared in `index.html`. Named model objects provide the cross-file boundary and component rendering lives in one isolated closure. Native module loading from `file://` varies by browser. The chosen script layout preserves the prototype’s double-click workflow without bundler tooling. The original ZIP preserves the earlier single-file release.

## State and exports

The studio reads `ar.preferences.v2` and validates each field, including choices created by v0.2. New objective and experimentation fields receive defaults. Stable choice and lock positions are retained. If storage access fails, the studio continues in memory. Briefs are regenerated after loading from the saved inputs.

Brief composition accepts the project state and returns its locale, title, structured sections, UTF-8 text and an input signature. Input signatures include exactly the brief parameters and resolved content language. Changing composition inputs marks the existing brief stale and disables export. Choosing an output locale recomposes immediately. An explicit locale stays independent of interface changes. An automatic locale follows the interface when the brief is current. The print layout isolates the current dossier. Ctrl+P on a stale brief displays the rebuild status.

## Extension points

- Use the data contracts in [Data sources](DATA_SOURCES.md) to feed reviewed report and observation records into Art Radar. A future ingestion job can sit behind editorial review. Keep the country filter for publisher location independent of the evidence geography.
- Preserve the current brief result shape when adding a provider adapter. Pass canonical project choices, the requested locale and verified citation IDs to provider-backed composition. Perform validation, credentials, cost controls and result attribution at the server boundary.
- A future Supabase storage adapter can implement project read/write and account or editorial scopes. Keep the current local reader as the offline path. Decide how users reconcile local and remote drafts before enabling sync.
- White Cube can build on independent artwork dimensions, installation constraints, asset references and spatial scenes. Use provider-neutral jobs for image and image-to-3D generation. Store status, provenance and cost along with each result. Use an explicit fallback for unsupported assets.
- Plans declare stable IDs and feature entitlement IDs. Each proposed quota and included-credit field is unset. A later metering system can key limits to a feature, period and unit. Enforce permission and credit use on the server and use idempotent job settlement. The current prototype exposes all working features.

Cloudflare-compatible static hosting can publish only the runtime files. Later read-only content may still be static. Server-side storage, ingestion and generation are separate decisions.

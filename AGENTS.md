# ARTIFICIAL RELEVANCE — development rules

Build a serious, partially satirical contemporary art intelligence platform for artists. Brand: ARTIFICIAL RELEVANCE. Tagline: Art is subjective. The art world isn't. Visual identity: editorial brutalism, Swiss modernist typography, museum catalogue and financial terminal. Colors: #EFEEE8, #171713, #ED492F, #B9B8AF. Preserve the six-block concept engine and the independent interface language, output language and research region settings.

## Localization invariants
- English and Ukrainian are equal active locales. Planned: German, French, Italian, Spanish, Japanese, Simplified Chinese, Korean, Polish, Portuguese. Do not add Russian. Keep localization available to all users, independent of subscription.
- Never use translated strings as database keys or domain IDs. Use stable IDs and locale dictionaries. Preserve selections and locks across locale changes.
- Keep output language independent from UI language and research geography. Future generated output should use the requested locale; retain source provenance and original source language.
- Add complete locale dictionaries, validate translation coverage and typography, then activate. Do not misrepresent untranslated fallback as complete localization.

## Scope and cost
Current v0.2 is standalone static HTML with no build requirements. No paid services or API keys without explicit user approval. Prioritize free-tier-compatible development. Keep prototype runnable without backend. Future research ingestion must respect source access and licensing, preserve dates and citations, distinguish institutional attention from market evidence, and never fabricate data. Current source directory is not live research. Current output is a rule-based draft, not AI. Never guarantee sales or gallery acceptance.

## Next task
Audit UI and localization, add reproducible browser tests, then implement a provenance-aware editorial research dataset and source registry. Keep changes reviewable. Do not implement paid API integrations yet.

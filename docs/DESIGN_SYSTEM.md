# Design system

Swiss modernist grids and museum catalogue typography frame the studio. The homepage sets an oversized two-line wordmark beside a generated installation study. Rules, aligned captions and module indices establish an editorial rhythm. Short studio copy and restrained institutional satire communicate the product’s point of view.

| Token | Value | Usage |
| --- | --- | --- |
| Museum Paper | `#EFEEE8` | Main surface and light text on institutional black |
| Institutional Black | `#171713` | Text, editorial rules and primary actions |
| Critical Red | `#ED492F` | Brand punctuation, artwork and small accents |
| Archive Grey | `#B9B8AF` | Grid dividers and supporting borders |

The CSS adds higher-contrast shades for prose and warnings. Accent color accompanies text or structure for state. Use the system sans stack for headlines and reading text, with monospace for labels and captions. Keep font loading local and optional. Test Cyrillic and plan installed Noto CJK fallbacks for Chinese, Japanese and Korean.

## Components

- The masthead and ruled navigation expose all eight modules with literal hash links. On narrow screens the navigation becomes a four-column grid.
- Buttons share square borders, 44 px action heights and visible keyboard focus. Use solid backgrounds for the primary action and a border for secondary actions.
- Concept blocks pair a native labeled select with a toggle that retains its accessible name and exposes `aria-pressed`. Toggled blocks use a filled background and disable their selects.
- Radar uses heading hierarchy, lists and a native expandable directory. Demo status is text with a red accent.
- The Dossier uses an editorial sheet and one export panel. Print styles isolate the brief and keep brief section headings with their text.
- The membership comparison uses adjacent paper and ink panels with equivalent hierarchy and stacked layouts at mobile sizes. The price and proposed status are visible without a purchase action.

Use subtle layout change across viewport sizes, honor reduced motion, and preserve readable line lengths. Treat generated images as illustration and identify their origin beside the image. Provide localized alternative text.

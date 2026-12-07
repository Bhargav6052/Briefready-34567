# BriefReady design system foundation

## Product identity

“From ambiguity to clarity.” The interface will show a source turning into organized, evidenced, human-approved requirements. The identity belongs to BriefReady and will not copy Markloom artwork, layout or brand.

## Semantic tokens

Initial CSS custom properties are in `src/app/globals.css`:

| Token | Value | Use |
| --- | --- | --- |
| Paper `--color-paper` | `#f7f3ed` | Warm page canvas |
| Surface `--color-surface` | `#fffdfa` | Elevated panels |
| Ink `--color-ink` | `#272321` | Primary text |
| Muted `--color-muted` | `#746b66` | Secondary text |
| Line `--color-line` | `#ded6cf` | Boundaries |
| BriefBrain `--color-brain` | `#742e45` | Analysis identity |
| BriefVoice `--color-voice` | `#69458e` | Voice identity |
| ScopeLock `--color-scope` | `#a34f3d` | Change management identity |
| ReadyCheck `--color-ready` | `#80652e` | Readiness identity |

Spacing uses a 4px base (`--space-1` through `--space-8`); controls and panels use 12px and 20px radii. Initial type pairing is system sans for interface text and Georgia for editorial display. Tokens are provisional until accessibility contrast testing in Milestone 2.

## Interaction requirements

- Status always uses text and icon/shape in addition to color.
- Default focus is clearly visible; all actions are keyboard operable; forms expose errors in text and associate labels.
- Respect `prefers-reduced-motion`; motion never gates access to core functions.
- Client and developer views share the same requirements but use vocabulary appropriate to each role.
- Show evidence beside claims and clearly mark AI suggestions, human decisions, unresolved items, loading, empty, error and offline states.
- Do not render data visualizations without real project records; provide a semantic list/table alternative.

## Milestone boundary

The current page is a development foundation status page. Product navigation, marketing copy, detailed components, animation, artwork and workspace layouts are reserved for Milestone 2 review.

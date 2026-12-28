# Contrast report

Written from `python3 ~/.claude/skills/replica-design/contrast.py replica/design/tokens.json`. Run it again after any colour change.

**130 pairs, 0 failing WCAG AA.** Text needs 4.5:1. Lines, outlines and chart colours, marked "ui", need 3:1.

## Light, 65 pairs

| text or line | on | ratio | needs |
| --- | --- | --- | --- |
| text | bg | 16.15 | 4.5 |
| text | surface | 18.86 | 4.5 |
| text | surface-raised | 18.86 | 4.5 |
| text | field | 16.60 | 4.5 |
| text | accent-soft | 14.40 | 4.5 |
| text | rest-soft | 14.66 | 4.5 |
| text | danger-soft | 15.52 | 4.5 |
| text | warning-soft | 16.10 | 4.5 |
| text-muted | bg | 6.11 | 4.5 |
| text-muted | surface | 7.14 | 4.5 |
| text-muted | surface-raised | 7.14 | 4.5 |
| text-muted | field | 6.28 | 4.5 |
| text-muted | accent-soft | 5.45 | 4.5 |
| text-muted | rest-soft | 5.55 | 4.5 |
| pencil | bg | 5.33 | 4.5 |
| pencil | surface | 6.22 | 4.5 |
| pencil | surface-raised | 6.22 | 4.5 |
| pencil | field | 5.47 | 4.5 |
| ink | bg | 16.15 | 4.5 |
| ink | surface | 18.86 | 4.5 |
| ink | field | 16.60 | 4.5 |
| on-ink | ink | 18.86 | 4.5 |
| on-accent | accent | 16.20 | 4.5 |
| accent | bg | 13.87 | 4.5 |
| accent | surface | 16.20 | 4.5 |
| accent | surface-raised | 16.20 | 4.5 |
| on-rest | rest | 7.54 | 4.5 |
| on-rest | rest-deep | 10.47 | 4.5 |
| rest-text | bg | 6.46 | 4.5 |
| rest-text | surface | 7.54 | 4.5 |
| rest-text | rest-soft | 5.86 | 4.5 |
| on-record | record | 9.68 | 4.5 |
| record-text | bg | 6.13 | 4.5 |
| record-text | surface | 7.16 | 4.5 |
| record-text | surface-raised | 7.16 | 4.5 |
| on-danger | danger | 6.97 | 4.5 |
| danger | bg | 5.97 | 4.5 |
| danger | surface | 6.97 | 4.5 |
| danger | surface-raised | 6.97 | 4.5 |
| danger | danger-soft | 5.73 | 4.5 |
| warning | bg | 6.31 | 4.5 |
| warning | surface | 7.36 | 4.5 |
| warning | warning-soft | 6.29 | 4.5 |
| success | bg | 5.68 | 4.5 |
| success | surface | 6.63 | 4.5 |
| on-plate-dark | plate-red | 5.88 | 4.5 |
| on-plate-dark | plate-blue | 6.09 | 4.5 |
| on-plate-dark | plate-green | 5.03 | 4.5 |
| on-plate-dark | plate-black | 13.46 | 4.5 |
| on-plate-light | plate-yellow | 10.45 | 4.5 |
| on-plate-light | plate-white | 17.82 | 4.5 |
| on-plate-light | plate-steel | 6.39 | 4.5 |
| border-input | bg | 3.85 | 3 |
| border-input | surface | 4.49 | 3 |
| border-input | surface-raised | 4.49 | 3 |
| border-input | field | 3.95 | 3 |
| focus | bg | 16.15 | 3 |
| focus | surface | 18.86 | 3 |
| focus | field | 16.60 | 3 |
| ink | surface | 18.86 | 3 |
| body-line | surface | 3.72 | 3 |
| data-1 | surface | 6.33 | 3 |
| data-2 | surface | 4.83 | 3 |
| data-3 | surface | 3.17 | 3 |
| data-4 | surface | 3.55 | 3 |

## Dark, 65 pairs

| text or line | on | ratio | needs |
| --- | --- | --- | --- |
| text | bg | 19.52 | 4.5 |
| text | surface | 16.45 | 4.5 |
| text | surface-raised | 14.26 | 4.5 |
| text | field | 13.36 | 4.5 |
| text | accent-soft | 11.66 | 4.5 |
| text | rest-soft | 12.17 | 4.5 |
| text | danger-soft | 14.12 | 4.5 |
| text | warning-soft | 12.72 | 4.5 |
| text-muted | bg | 9.76 | 4.5 |
| text-muted | surface | 8.23 | 4.5 |
| text-muted | surface-raised | 7.13 | 4.5 |
| text-muted | field | 6.68 | 4.5 |
| text-muted | accent-soft | 5.83 | 4.5 |
| text-muted | rest-soft | 6.09 | 4.5 |
| pencil | bg | 8.37 | 4.5 |
| pencil | surface | 7.06 | 4.5 |
| pencil | surface-raised | 6.12 | 4.5 |
| pencil | field | 5.73 | 4.5 |
| ink | bg | 19.52 | 4.5 |
| ink | surface | 16.45 | 4.5 |
| ink | field | 13.36 | 4.5 |
| on-ink | ink | 17.53 | 4.5 |
| on-accent | accent | 17.04 | 4.5 |
| accent | bg | 18.97 | 4.5 |
| accent | surface | 15.99 | 4.5 |
| accent | surface-raised | 13.86 | 4.5 |
| on-rest | rest | 9.72 | 4.5 |
| on-rest | rest-deep | 12.44 | 4.5 |
| rest-text | bg | 11.92 | 4.5 |
| rest-text | surface | 10.05 | 4.5 |
| rest-text | rest-soft | 7.43 | 4.5 |
| on-record | record | 10.89 | 4.5 |
| record-text | bg | 12.38 | 4.5 |
| record-text | surface | 10.44 | 4.5 |
| record-text | surface-raised | 9.05 | 4.5 |
| on-danger | danger | 8.24 | 4.5 |
| danger | bg | 9.23 | 4.5 |
| danger | surface | 7.78 | 4.5 |
| danger | surface-raised | 6.74 | 4.5 |
| danger | danger-soft | 6.68 | 4.5 |
| warning | bg | 11.60 | 4.5 |
| warning | surface | 9.78 | 4.5 |
| warning | warning-soft | 7.56 | 4.5 |
| success | bg | 11.09 | 4.5 |
| success | surface | 9.35 | 4.5 |
| on-plate-dark | plate-red | 5.88 | 4.5 |
| on-plate-dark | plate-blue | 6.09 | 4.5 |
| on-plate-dark | plate-green | 5.03 | 4.5 |
| on-plate-dark | plate-black | 7.85 | 4.5 |
| on-plate-light | plate-yellow | 10.45 | 4.5 |
| on-plate-light | plate-white | 17.82 | 4.5 |
| on-plate-light | plate-steel | 6.39 | 4.5 |
| border-input | bg | 5.95 | 3 |
| border-input | surface | 5.01 | 3 |
| border-input | surface-raised | 4.34 | 3 |
| border-input | field | 4.07 | 3 |
| focus | bg | 19.52 | 3 |
| focus | surface | 16.45 | 3 |
| focus | field | 13.36 | 3 |
| ink | surface | 16.45 | 3 |
| body-line | surface | 5.51 | 3 |
| data-1 | surface | 3.73 | 3 |
| data-2 | surface | 3.76 | 3 |
| data-3 | surface | 6.35 | 3 |
| data-4 | surface | 6.95 | 3 |

## Not in this list, and why

| pair | reason |
| --- | --- |
| disabled controls | drawn at half strength; WCAG leaves them out |
| `border` on any surface | separates areas only, never the sign of a control |
| planned bars in the strip | the count is also given as text and to screen readers |
| muscle colours on `body-base` | the two ramps are checked separately for even steps and colour blindness; numbers stand beside the diagram |
| axis grid lines | recessive on purpose; values are written out |

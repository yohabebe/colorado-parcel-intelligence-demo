# Release roadmap — test / deploy / review / fix

## Now: Dec 23 layout release
- Address abbreviations tolerated in hosted portal search; no fabricated record on failure.
- Draggable add/remove vertical and horizontal dividers, recalculated zone areas, keyboard sliders, local state and downloadable layout.
- Stable public URLs; private Express and Reno beta stays access-controlled.

## Dec 24–26 (target): test and harden
- Test distinct Denver/Aurora addresses and parcel IDs against official property records; log GIS failures and source dates.
- Test geometry, divider resize, zero footprint, mobile touch, saved state and downloads. Review and fix blockers before adding scope.

## Dec 27–29 (target): practical planning
- Express: measured/irregular lot envelope, front-edge selection, 2–3 placement alternatives, room labels, manual dimensions and PDF-ready study.
- Reno: existing stair/mechanical obstacles, door/window objects, room dimensions, reference overlay, user-entered egress review.
- Parcel: jurisdiction links, evidence/unknowns and reliable handoff to Express. Do not imply automatic zoning or permit approval.

## Dec 30–31 (target): controlled tester release
- Run small-scale developer/homeowner tests, record reproducible issues, revise and deploy.
- Review private hosting migration of full Python solver, source privacy, data usage and authentication. Public demo remains lightweight.

These are targets, not guarantees or implemented features. Ship only after regression checks and an observed usable workflow.

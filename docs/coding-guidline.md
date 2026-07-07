## UI Button Corner Rule

- For consistency with SCM and production pages, standard action buttons should use rounded corners.
- Default button corner style: `border-radius: 8px;`
- This applies to filter/action buttons such as Apply Filter, Reset, and similar primary/secondary actions.

## UI Gradient Background Rule

- For page-level visual consistency, use the same vertical gradient direction as SCM pages.
- Default page background gradient:
	- `background: linear-gradient(180deg, #eef2f7 0%, #22c4ec 100%);`
- Recommended CSS variable pattern:
	- `--bg: #22c4ec;`
	- `body { background: linear-gradient(180deg, #eef2f7 0%, var(--bg) 100%); }`
- Apply this to main management/list pages unless a module-specific design rule overrides it.

# End-of-Day Sync

## Purpose

Describe how FactoryDB and HQDB are reconciled at the end of day.

## Schedule

- Sync window: TBD
- Trigger: TBD (manual, scheduled, or both)
- Direction: TBD (FactoryDB -> HQDB, HQDB -> FactoryDB, or bi-directional)

## Scope

### FactoryDB -> HQDB

- Tables/documents: TBD
- Purchase transport / coil receipt movement logs: `coil_move_f`, `coil_move_detail_f`

### HQDB -> FactoryDB

- Tables/documents: TBD
- Purchase transport / coil receipt movement logs: `coil_move`, `coil_move_detail`

### Purchase Transport (source: coil_purchase)

- Physical receipt records are operationally stored in movement tables.
- HQDB uses `coil_move` + `coil_move_detail`.
- FactoryDB uses `coil_move_f` + `coil_move_detail_f`.
- Current HQ coil receipt entry is handled by legacy VB flow, not by NodeHome screens.
- VB.NET repository path: `C:\Users\Dell\Documents\lin_2025`.
- VB.NET project path: `C:\Users\Dell\Documents\lin_2025\lin_2025`.
- Coil receipt form path: `C:\Users\Dell\Documents\lin_2025\lin_2025\CoilMove.vb`.
- Data is aligned during end-of-day sync; do not assume daytime real-time replication.

## Matching Keys

- Header-level key: TBD
- Detail-level key: TBD
- Fallback key strategy: TBD

## Conflict Rules

- If target missing: insert.
- If target exists and source is newer: update (if allowed).
- If both changed: log conflict and require manual review.
- Never silently overwrite approved records without explicit rule.

## Validation And Logging

- Record sync batch id, start/end timestamps, and operator/job id.
- Log inserted, updated, skipped, and conflicted counts.
- Keep retry-safe (idempotent) behavior where possible.

## Notes To Expand

- Add exact SQL/procedure/script names.
- Add rollback/recovery procedure.
- Add cut-off time and late-entry handling.

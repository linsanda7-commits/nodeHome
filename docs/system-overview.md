# System Overview

## Applications

- factory-node: Factory operations API and web workflows.
- factory-vb: Legacy Factory desktop workflows.
- hq-node: HQ operations/reporting API and web workflows.
- hq-vb: Legacy HQ desktop workflows.

## Databases

- FactoryDB is used by Factory applications during the day.
- HQDB is used by HQ applications during the day.
- FactoryDB and HQDB are separate in daytime operations.
- Data is combined during end-of-day sync.

## Core Principles

- Business documents create SCM jobs automatically unless documented otherwise.
- SCM jobs are operational records.
- Transport plan is a planning and assignment artifact.
- Partial transport is supported.
- Partial production is supported.

## Current Operational Ownership Notes

- Current NodeHome project usage is on the HQ side.
- For purchase transport with source `coil_purchase`, HQ coil receipt entry is handled by legacy VB (`CoilMove.vb`).
- VB.NET repository path: `C:\Users\Dell\Documents\lin_2025`.
- VB.NET project path: `C:\Users\Dell\Documents\lin_2025\lin_2025`.
- Coil receipt form path: `C:\Users\Dell\Documents\lin_2025\lin_2025\CoilMove.vb`.
- HQ receipt movement logs are stored in `coil_move` and `coil_move_detail`.
- Factory-side movement logs are stored in `coil_move_f` and `coil_move_detail_f`.
- HQ/Factory movement data is reconciled by end-of-day sync; daytime operations should not assume real-time cross-site replication.

## Notes To Expand

- Add environment names, server addresses, and deployment flow.
- Add ownership matrix for key business documents.
- Add links to detailed sync and integration docs.

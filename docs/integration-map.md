# Integration Map

## Purpose

Map business document events to SCM and transport behavior across applications.

## Main Flows

1. Purchase Invoice approval -> create Transport SCM Job.
2. Production Order creation -> create Production SCM Job.
3. Production completion -> create Transport SCM Job.
4. Transport Plan entry -> assign SCM jobs and detail quantities.
5. Warehouse Receipt -> complete related Transport SCM Job (per business rule).
6. End-of-day sync -> reconcile data between FactoryDB and HQDB.

## System Responsibilities

## factory-node

- Owns: TBD
- Reads: TBD
- Writes: TBD

## factory-vb

- Owns: TBD
- Reads: TBD
- Writes: TBD

## hq-node

- Owns: HQ Node-side SCM planning and tracking workflows in NodeHome.
- Reads: HQDB operational/planning data.
- Writes: HQDB planning and SCM workflow data used by transport assignment and end-of-day sync.

## hq-vb

- Owns: HQ operational receipt entry for coil movement (purchase transport source: coil_purchase).
- Reads: HQ operational purchase and movement context.
- Writes: `coil_move`, `coil_move_detail` as HQ receipt movement logs.

## Legacy Integration Note

- Current HQ coil receipt is entered through external VB.NET code, outside this NodeHome repository.
- VB.NET repository path: `C:\Users\Dell\Documents\lin_2025`.
- VB.NET project path: `C:\Users\Dell\Documents\lin_2025\lin_2025`.
- Coil receipt form path: `C:\Users\Dell\Documents\lin_2025\lin_2025\CoilMove.vb`.

## Status Mapping (Draft)

- transport_plan.status: PLANNED, LOADING, ON_ROUTE, COMPLETED, CANCELLED.
- transport_plan_job.status: PLANNED, LOADED, DELIVERED.
- scm_job.status: OPEN, PARTIAL, COMPLETED, CANCELLED.

## Notes To Expand

- Add API endpoints and batch job names.
- Add document number mapping between systems.
- Add error escalation and owner per flow.

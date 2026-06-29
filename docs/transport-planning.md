## Transport Planning

A transport plan groups multiple SCM jobs into one dispatch schedule for a truck and driver.

## Eligible SCM Jobs

The transport plan form must show:
- Transport-oriented SCM jobs with status OPEN or PARTIAL.
- PRODUCTION SCM jobs with status OPEN, PARTIAL, or COMPLETED.

## Assignment Model (Refactored)

Transport assignment is now captured at detail-line level.

Tables:
- `transport_plan`: Header (plan no, truck, driver, dates, route, plan status).
- `transport_plan_job`: Job-level link per selected SCM job (sequence, status, and summary qty).
- `transport_plan_job_detail`: Item-level quantity assignment for each selected SCM job detail line.

For each selected SCM job:
- User assigns quantity per `scm_job_detail` line.
- `transport_plan_job.qty_assigned` is stored as the sum of all assigned detail lines for that row.
- Remaining quantity is calculated against non-cancelled transport plans.

## UI Behavior

In transport plan form:
- Selecting an SCM job shows all its detail lines.
- User enters assignment quantity per line.
- Total row quantity is auto-summed from detail lines.
- Edit mode reloads existing detail assignments.

## Operational Note

Transport plan remains a planning artifact.
Physical movement and execution should still be recorded in operational movement logs such as coil_move.

## Operational Data Entry

Transport plans only schedule work.

Actual execution is recorded in operational movement tables.

For coil transport:

- HQ enters movement into `coil_move_detail`.
- Factory enters receiving movement into `coil_move_detail_f`.

These records represent the physical execution of transport rather than the transport plan itself.
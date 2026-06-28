This workspace is part of a 4-project Factory/HQ system.

Architecture
- factory-node and factory-vb use FactoryDB.
- hq-node and hq-vb use HQDB.
- FactoryDB and HQDB are separate during the day.
- Data is combined only during end-of-day sync.
- Do not assume real-time cross-site replication.

SCM rules
- Business documents create SCM jobs automatically unless documented otherwise.
- SCM jobs are operational records.
- Transport plans assign SCM jobs and quantities; they do not create SCM jobs.
- Keep status concepts separate: transport_plan.status, transport_plan_job.status, scm_job.status.
- Support partial transport and partial production.

Coding rules
- This ERP uses MVC and MariaDB.
- Keep database access in models/data layer.
- Avoid duplicated SQL; prefer reusable query helpers.
- Before changing cross-system logic, state Factory-only, HQ-only, or end-of-day sync impact.
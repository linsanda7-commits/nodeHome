# scm_job

Purpose

Represents operational work that must be tracked.

Job Types

- TRANSPORT
- PRODUCTION
- DELIVERY
- RECEIVING

SCM jobs are automatically created from business documents.

They are never financial documents.

Each SCM job may have many scm_job_detail rows.

Status

WAITING

ASSIGNED

IN_PROGRESS

COMPLETED

CANCELLED
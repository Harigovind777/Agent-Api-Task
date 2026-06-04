# Agent-Ready Task API

A portfolio-ready Express API for task management with agent-readable endpoints.

It supports normal REST clients and AI-agent style clients that need a manifest, strict payload shapes, task summaries, and structured action plans.

## Highlights

- CRUD task API with validation
- Filtering by status, assignee, priority, tag, and search text
- Task comments and activity history
- Summary statistics endpoint
- Agent manifest endpoint for tool discovery
- Agent instruction endpoint that can plan or execute task creation
- Lightweight in-memory storage for easy local demos

## Install

```bash
npm install
```

## Run

```bash
npm start
```

The API runs at:

```txt
http://localhost:4000
```

## Endpoints

- `GET /api` - service overview
- `GET /api/health` - health check
- `GET /api/tasks` - list all tasks
- `GET /api/tasks?status=open&priority=high` - filter tasks
- `GET /api/tasks/stats/summary` - task counts by status and priority
- `GET /api/tasks/:id` - get a task by ID
- `POST /api/tasks` - create a task
- `PATCH /api/tasks/:id` - update a task
- `PUT /api/tasks/:id` - update a task
- `DELETE /api/tasks/:id` - delete a task
- `POST /api/tasks/:id/comments` - add a comment
- `GET /api/tasks/agent/manifest` - agent-readable tool manifest
- `POST /api/tasks/agent/run` - submit an agent instruction

## Create a task

```json
{
  "title": "Finish ticket review",
  "description": "Review the new task API implementation.",
  "status": "open",
  "assignee": "agent",
  "dueDate": "2026-06-05",
  "tags": ["review", "backend"],
  "metadata": {
    "priority": "high",
    "category": "engineering"
  }
}
```

```bash
curl -X POST http://localhost:4000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Finish ticket review","metadata":{"priority":"high"}}'
```

## Agent workflow

Ask the API to turn a natural-language instruction into a task plan:

```bash
curl -X POST http://localhost:4000/api/tasks/agent/run \
  -H "Content-Type: application/json" \
  -d '{"instruction":"Create an urgent task assigned to backend team due 2026-06-10 to document the API"}'
```

Create the task directly from the instruction:

```bash
curl -X POST http://localhost:4000/api/tasks/agent/run \
  -H "Content-Type: application/json" \
  -d '{"instruction":"Create an urgent task assigned to backend team due 2026-06-10 to document the API","execute":true}'
```

## Task schema

```json
{
  "id": "task-...",
  "title": "string",
  "description": "string",
  "status": "open | in-progress | blocked | done",
  "assignee": "string",
  "dueDate": "YYYY-MM-DD or null",
  "tags": ["string"],
  "metadata": {
    "priority": "low | medium | high | urgent",
    "category": "string"
  },
  "comments": [],
  "activity": [],
  "createdAt": "ISO timestamp",
  "updatedAt": "ISO timestamp"
}
```

## Why this looks good on GitHub

- Shows REST API design beyond basic CRUD
- Includes agent-ready discovery through `/api/tasks/agent/manifest`
- Demonstrates validation, filtering, structured errors, and activity logs
- Easy to extend with PostgreSQL, Prisma, JWT auth, Swagger, and MCP support

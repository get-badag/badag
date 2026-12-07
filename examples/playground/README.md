# Playground

Cloudflare Workers playground built with the [`cf` CLI](https://developers.cloudflare.com/cf/).

## Durable Object orchestration

`src/orchestrator.ts` defines a native Cloudflare `DurableObject` named `Orchestrator`. It uses `drizzle-orm/durable-sqlite` over `ctx.storage.sql`, with the schema and migrations from `@badag/db-schema`:

- `@badag/db-schema/orchestrator-db` supplies the Drizzle schema.
- `@badag/db-schema/orchestrator-db/migrations` supplies the journal and SQL; `migrate()` from `drizzle-orm/durable-sqlite/migrator` applies them in the constructor under `blockConcurrencyWhile`.

`src/index.ts` forwards `/tasks*` to a single named instance (`idFromName("orchestrator")`). There is no RivetKit dependency.

`vite.config.ts` maps Drizzle's `.sql` migration imports to modules exporting the SQL text, since Vite would otherwise emit them as asset URLs.

## Routes

| Route               | Method | Description                        |
| ------------------- | ------ | ---------------------------------- |
| `/tasks?dagRunId=1` | `GET`  | List task executions for a DAG run |
| `/tasks`            | `POST` | Create a task execution            |
| `/tasks/status`     | `POST` | Update a task execution's status   |

`POST /tasks`:

```json
{ "dagRunId": 1, "taskKey": "extract", "input": { "region": "us" } }
```

`POST /tasks/status`:

```json
{ "id": 1, "status": "running" }
```

Statuses are the orchestrator-db lifecycle values (`pending`, `queued`, `running`, `succeeded`, `failed`, `skipped`, `cancelled`).

## Run

```sh
cd examples/playground
bun run dev
```

Then:

```sh
curl -X POST "http://localhost:5173/tasks" \
  -H 'content-type: application/json' \
  -d '{"dagRunId":1,"taskKey":"extract","input":{"region":"us"}}'
curl "http://localhost:5173/tasks?dagRunId=1"
curl -X POST "http://localhost:5173/tasks/status" \
  -H 'content-type: application/json' \
  -d '{"id":1,"status":"running"}'
```

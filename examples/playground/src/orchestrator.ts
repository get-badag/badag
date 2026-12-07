import { constants, schema } from "@badag/db-schema/orchestrator-db";
import migrations from "@badag/db-schema/orchestrator-db/migrations";
import { type } from "arktype";
import { DurableObject } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/durable-sqlite";
import type { DrizzleSqliteDODatabase } from "drizzle-orm/durable-sqlite";
import { migrate } from "drizzle-orm/durable-sqlite/migrator";

const createTaskRequestSchema = type({
    dagRunId: "number.integer",
    taskKey: type("string")
        .atLeastLength(1)
        .atMostLength(constants.TASK_KEY_MAX_LENGTH),
    "input?": "Record<string, unknown>",
});

const updateTaskStatusRequestSchema = type({
    id: "number.integer",
    status: type.enumerated(...constants.LIST_TASK_EXECUTION_STATUS),
});

async function readJson(request: Request): Promise<unknown> {
    try {
        return await request.json();
    } catch {
        return undefined;
    }
}

export class Orchestrator extends DurableObject<Env> {
    #db: DrizzleSqliteDODatabase<typeof schema>;

    constructor(ctx: DurableObjectState, env: Env) {
        super(ctx, env);
        this.#db = drizzle(ctx.storage, { schema });

        ctx.blockConcurrencyWhile(async () => {
            await migrate(this.#db, migrations);
        });
    }

    async fetch(request: Request): Promise<Response> {
        const url = new URL(request.url);

        if (url.pathname === "/tasks") {
            return this.#handleTasks(request, url);
        }

        if (url.pathname === "/tasks/status") {
            return this.#handleTaskStatus(request);
        }

        return Response.json({ error: "Not found" }, { status: 404 });
    }

    async #handleTasks(request: Request, url: URL): Promise<Response> {
        if (request.method === "GET") {
            const raw = url.searchParams.get("dagRunId");
            const dagRunId = raw === null ? Number.NaN : Number(raw);

            if (!Number.isInteger(dagRunId)) {
                return Response.json(
                    { error: "dagRunId must be an integer" },
                    { status: 400 }
                );
            }

            const rows = await this.#db
                .select()
                .from(schema.taskExecutions)
                .where(eq(schema.taskExecutions.dagRunId, dagRunId))
                .orderBy(schema.taskExecutions.id);

            return Response.json(rows);
        }

        if (request.method !== "POST") {
            return new Response("Method Not Allowed", { status: 405 });
        }

        const parsed = createTaskRequestSchema(await readJson(request));

        if (parsed instanceof type.errors) {
            return Response.json({ error: parsed.summary }, { status: 400 });
        }

        const [row] = await this.#db
            .insert(schema.taskExecutions)
            .values({
                dagRunId: parsed.dagRunId,
                taskKey: parsed.taskKey,
                input: parsed.input,
            })
            .returning();

        return Response.json(row, { status: 201 });
    }

    async #handleTaskStatus(request: Request): Promise<Response> {
        if (request.method !== "POST") {
            return new Response("Method Not Allowed", { status: 405 });
        }

        const parsed = updateTaskStatusRequestSchema(await readJson(request));

        if (parsed instanceof type.errors) {
            return Response.json({ error: parsed.summary }, { status: 400 });
        }

        const [row] = await this.#db
            .update(schema.taskExecutions)
            .set({ status: parsed.status, updatedAt: new Date() })
            .where(eq(schema.taskExecutions.id, parsed.id))
            .returning();

        return Response.json(row);
    }
}

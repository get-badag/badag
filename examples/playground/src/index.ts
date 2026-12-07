export { Orchestrator } from "./orchestrator.ts";

export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        if (url.pathname === "/tasks" || url.pathname === "/tasks/status") {
            const id = env.ORCHESTRATOR.idFromName("orchestrator");

            return env.ORCHESTRATOR.get(id).fetch(request);
        }

        return Response.json({ error: "Not found" }, { status: 404 });
    },
} satisfies ExportedHandler<Env>;

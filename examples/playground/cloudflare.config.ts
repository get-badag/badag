import { bindings, defineConfig, defineWorker, exports } from "cf/config";

import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

const WORKER_NAME = "playground";
const ORCHESTRATOR_CLASSNAME = "Orchestrator";

export const worker = defineWorker({
    entrypoint,
    name: WORKER_NAME,
    compatibilityDate: "2026-11-27",
    env: {
        ORCHESTRATOR: bindings.durableObject({
            worker: WORKER_NAME,
            exportName: ORCHESTRATOR_CLASSNAME,
        }),
    },
    exports: {
        [ORCHESTRATOR_CLASSNAME]: exports.durableObject({ storage: "sqlite" }),
    },
});

export default defineConfig({ worker });

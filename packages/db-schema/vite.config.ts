import { defineConfig } from "vite-plus";

export default defineConfig({
    pack: {
        entry: {
            "main-db": "./src/main-db/index.ts",
            "orchestrator-db": "./src/orchestrator-db/index.ts",
            "main-db/migrations": "./src/main-db/migrations/migrations.ts",
            "orchestrator-db/migrations":
                "./src/orchestrator-db/migrations/migrations.ts",
        },
        // Drizzle's generated `migrations.js` imports the `.sql` files as
        // default exports, so the SQL is inlined as text into the bundle.
        loader: { ".sql": "text" },
        // The oxc generator needs isolated declarations, which Drizzle table
        // definitions can't express; tsrs is the repo's TypeScript 7 compiler,
        // and only the TS entries get declarations (the migration entries are
        // plain generated JS).
        dts: {
            generator: "tsgo",
            tsgo: { path: "./node_modules/tsrs/bin/tsrs" },
        },
    },
});

declare module "@badag/db-schema/orchestrator-db/migrations" {
    interface MigrationJournalEntry {
        idx: number;
        tag: string;
        when: number;
        breakpoints: boolean;
    }

    const migrations: {
        journal: { entries: MigrationJournalEntry[] };
        migrations: Record<string, string>;
    };

    export default migrations;
}

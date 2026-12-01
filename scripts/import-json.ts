import { closeDatabase, database } from "../src/db/client.ts";
import { preferences } from "../src/db/schema.ts";

const directories = [
    ["users", "user"],
    ["guilds", "guild"],
    ["pk-systems", "pk-system"],
] as const;

try {
    const count = database().transaction((tx) => {
        let processed = 0;
        for (const [directory, scope] of directories) {
            const path = "data/" + directory;
            let entries;
            try {
                entries = Array.from(Deno.readDirSync(path));
            } catch (error) {
                if (error instanceof Deno.errors.NotFound) continue;
                throw error;
            }

            for (const entry of entries) {
                if (!entry.isFile || !entry.name.endsWith(".json")) continue;
                const filename = path + "/" + entry.name;
                const id = entry.name.slice(0, -5);
                let data;
                try {
                    data = JSON.parse(Deno.readTextFileSync(filename));
                } catch {
                    throw new Error("Could not read JSON record " + filename);
                }
                if (
                    !id || !data || typeof data !== "object" ||
                    Array.isArray(data)
                ) {
                    throw new Error("Invalid preference record " + filename);
                }
                tx.insert(preferences).values({ scope, id, data })
                    .onConflictDoNothing().run();
                processed++;
            }
        }
        return processed;
    }, { behavior: "immediate" });
    console.log(
        "Processed " + count +
            " JSON records. Existing SQLite records take precedence.",
    );
} finally {
    closeDatabase();
}

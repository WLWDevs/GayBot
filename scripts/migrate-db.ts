import { migrate } from "drizzle-orm/node-sqlite/migrator";
import { closeDatabase, database } from "../src/db/client.ts";

try {
    migrate(database(), { migrationsFolder: "drizzle" });
    console.log("Database migrations applied.");
} finally {
    closeDatabase();
}

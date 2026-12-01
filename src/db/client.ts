import { DatabaseSync } from "node:sqlite";
import { drizzle } from "drizzle-orm/node-sqlite";
import { databasePath } from "./path.ts";

let connection: ReturnType<typeof connect> | undefined;

function connect() {
    Deno.mkdirSync("data", { recursive: true });
    const client = new DatabaseSync(databasePath);
    try {
        client.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;");
        return { client, db: drizzle({ client }) };
    } catch (error) {
        client.close();
        throw error;
    }
}

export function database() {
    return (connection ??= connect()).db;
}

export function closeDatabase() {
    connection?.client.close();
    connection = undefined;
}

import { backup, DatabaseSync } from "node:sqlite";

export async function createSnapshot(source: string, destination: string) {
    const db = new DatabaseSync(source, { readOnly: true });
    try {
        db.exec("PRAGMA busy_timeout = 5000;");
        await backup(db, destination);
    } finally {
        db.close();
    }
}

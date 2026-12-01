import { backupKey, decryptBackup } from "./backup-crypto.ts";

const [filename, destination] = Deno.args;
if (!filename || !destination || Deno.args.length !== 2) {
    throw new Error("Pass the encrypted backup and a new destination path");
}
const snapshot = await decryptBackup(
    await Deno.readFile(filename),
    await backupKey(),
);
await Deno.writeFile(destination, snapshot, { createNew: true, mode: 0o600 });

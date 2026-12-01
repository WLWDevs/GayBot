import { backupKey, encryptBackup } from "./backup-crypto.ts";
import { createSnapshot } from "./sqlite-snapshot.ts";
import { databasePath } from "../src/db/path.ts";
import { join } from "node:path";

function required(name: string) {
    const value = Deno.env.get(name);
    if (!value) throw new Error("Set " + name);
    return value;
}

const key = await backupKey();
const account = required("R2_ACCOUNT_ID");
if (!/^[a-f0-9]{32}$/i.test(account)) throw new Error("Invalid R2_ACCOUNT_ID");
const bucket = required("R2_BUCKET");
const accessKey = required("R2_ACCESS_KEY_ID");
const secretKey = required("R2_SECRET_ACCESS_KEY");
const timestamp = new Date().toISOString().replaceAll(":", "-");
const object = "sqlite/" + timestamp + ".sqlite.aes256gcm";
const directory = await Deno.makeTempDir({ prefix: "gaybot-backup-" });
const snapshot = join(directory, "snapshot.sqlite");
const file = join(directory, "snapshot.aes256gcm");

try {
    await createSnapshot(databasePath, snapshot);
    const encrypted = await encryptBackup(await Deno.readFile(snapshot), key);
    await Deno.remove(snapshot);
    await Deno.writeFile(file, encrypted, { mode: 0o600 });
    const uploaded = await new Deno.Command("aws", {
        args: [
            "--endpoint-url",
            "https://" + account + ".r2.cloudflarestorage.com",
            "--region",
            "auto",
            "--no-cli-pager",
            "s3",
            "cp",
            file,
            "s3://" + bucket + "/" + object,
            "--only-show-errors",
        ],
        clearEnv: true,
        env: {
            PATH: required("PATH"),
            AWS_ACCESS_KEY_ID: accessKey,
            AWS_SECRET_ACCESS_KEY: secretKey,
            AWS_EC2_METADATA_DISABLED: "true",
            AWS_CONFIG_FILE: "/dev/null",
            AWS_SHARED_CREDENTIALS_FILE: "/dev/null",
        },
    }).spawn().status;
    if (!uploaded.success) throw new Error("R2 upload failed");
    console.log("Uploaded " + object);
} finally {
    await Deno.remove(directory, { recursive: true });
}

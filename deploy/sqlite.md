# SQLite and daily R2 backups

## Import the existing data

1. Stop all bot shards and keep a copy of `data/`.
2. From the repository root, run `deno task db:migrate` to create or upgrade `data/gaybot.sqlite`.
3. Run `deno task db:import` before restarting the bot. It imports `data/users`, `data/guilds` and `data/pk-systems` in one transaction. A failed import rolls back, and a retry preserves records already present in SQLite.
4. Start the bot and check identity profiles and both types of opt-outs. All shards on the host share the same database file. Keep it on a local filesystem.

## Schedule backups

On the Linux bot host, install AWS CLI v2 and `flock`. Copy `.env.backup.example` to `.env.backup` and restrict access to the service account. Set the R2 account ID, private bucket and bucket-scoped S3 credentials. Generate a 32-byte key with `openssl rand -base64 32` and set `BACKUP_KEY_BASE64`. Keep a separate secure copy of that key and retain old keys for as long as their backups exist. [Cloudflare R2 upload documentation](https://developers.cloudflare.com/r2/objects/upload-objects/)

Run `deno task db:backup` once and check for a new R2 object under `sqlite/`. Add [sqlite-backup.cron](sqlite-backup.cron) to the bot service account's crontab. It runs at 03:15 in the host's timezone. Adjust the executable and repository paths for the host and ensure the service account can write to `data/` and `logs/`.

The job uses SQLite's online backup API to create a consistent binary snapshot. It writes the snapshot to a private temporary directory, encrypts it with AES-256-GCM using a fresh nonce, removes the plaintext snapshot, and uploads the encrypted copy. Size the host's temporary storage and memory for the database. [SQLite backup documentation](https://www.sqlite.org/backup.html)

## Verify a restore

Download a backup and set the corresponding key in `.env.backup`. The decrypt command authenticates the backup before writing the file and refuses to overwrite an existing destination.

```sh
deno task db:decrypt ./downloaded.sqlite.aes256gcm ./restored.sqlite
sqlite3 ./restored.sqlite 'PRAGMA integrity_check; SELECT scope, count(*) FROM preferences GROUP BY scope;'
```

To replace the live database, stop all shards and preserve the old database and any `-wal` and `-shm` files together. Move them aside before placing the verified snapshot at `data/gaybot.sqlite`, then run `deno task db:migrate` and start the bot.

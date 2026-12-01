/*
 * Copyright (c) 2026 Aria Rees & Clove Nytrix Doughmination Twilight
 * Licensed under the MIT Licence.
 * See LICENCE in the project root for full licence information.
 */

import { and, eq } from "drizzle-orm";
import { database } from "../db/client.ts";
import { preferences } from "../db/schema.ts";

export interface IdentityData {
    pronouns?: string;
    gender?: string;
    sexuality?: string;
    romantic?: string;
    flag?: string;
    bio?: string;
    updated_at: string;
}

export interface ReactionData {
    /** Emoji titles (matching emoji-config.json "title" field) that are blocked. */
    disabled_emojis: string[];
}

export interface UserFile {
    identity?: IdentityData;
    reactions?: ReactionData;
    /** Subcommand keys (e.g. "yuri kiss") the user has opted out of being targeted by. */
    disabled_commands?: string[];
}

export interface GuildFile {
    reactions?: ReactionData;
    /** Subcommand keys (e.g. "yuri kiss") disabled server-wide by an admin. */
    disabled_commands?: string[];
}

/** Preferences attached to a PluralKit system hid (applies to every account in it). */
export interface PkSystemFile {
    reactions?: ReactionData;
}

interface Records {
    user: UserFile;
    guild: GuildFile;
    "pk-system": PkSystemFile;
}

function recordKey(scope: keyof Records, id: string) {
    return and(eq(preferences.scope, scope), eq(preferences.id, id));
}

export async function readRecord<S extends keyof Records>(
    scope: S,
    id: string,
): Promise<Records[S]> {
    const row = database().select({ data: preferences.data })
        .from(preferences).where(recordKey(scope, id)).get();
    return (row?.data ?? {}) as Records[S];
}

// Begin the write transaction before reading, including for new records.
export async function updateRecord<S extends keyof Records, R>(
    scope: S,
    id: string,
    update: (data: Records[S]) => R,
): Promise<R> {
    const { result } = database().transaction((tx) => {
        const key = recordKey(scope, id);
        const row = tx.select({ data: preferences.data }).from(preferences)
            .where(key).get();
        const data = (row?.data ?? {}) as Records[S];
        const result = update(data);
        if (Object.keys(data).length === 0) {
            tx.delete(preferences).where(key).run();
        } else {
            tx.insert(preferences).values({ scope, id, data })
                .onConflictDoUpdate({
                    target: [preferences.scope, preferences.id],
                    set: { data },
                }).run();
        }
        return { result };
    }, { behavior: "immediate" });
    return result;
}

export const readUserFile = (id: string) => readRecord("user", id);
export const readGuildFile = (id: string) => readRecord("guild", id);

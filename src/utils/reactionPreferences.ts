/*
 * Copyright (c) 2026 Aria Rees & Clove Nytrix Doughmination Twilight
 * Licensed under the MIT Licence.
 * See LICENCE in the project root for full licence information.
 */

// Reaction preference layer — three scopes (user, guild, PK system) all stored
// the same way: a `disabled_emojis` array of *titles* (not raw emoji strings).
// We store titles because emoji-config.json is the source of truth for what
// emoji corresponds to what name — if we ever swap the lesbian flag emoji for
// a better one, the user's "Lesbian Flag" opt-out keeps working.
//
// The actual reaction-fire decision is the isReactionAllowed gate at the bottom.
// Everything above it is plumbing for getting/setting prefs at each scope.

import { readRecord, updateRecord, type ReactionData } from "./dataManager.ts";
import emojiConfigData from "../configs/emoji-config.json" with {type: "json"};

// Re-exported so callers don't have to know that the type lives in dataManager.
// Same pattern as identityManager — this file is the public surface for
// reaction prefs, dataManager is the storage layer underneath.
export type { ReactionData };

// ─── Emoji config helpers ─────────────────────────────────────────────────────

// Mirror of one entry in configs/emoji-config.json. The JSON import is
// statically typed as `any` by default, so we cast through this interface
// to get autocomplete elsewhere in the codebase.
interface EmojiConfig {
    emoji: string; // the actual unicode/custom emoji to fire
    title: string; // human-readable name, used as the opt-out key
    keywords: string[]; // trigger words scanned in messageCreate
}

const emojiConfig: EmojiConfig[] = emojiConfigData as EmojiConfig[];

/** All known emoji titles, in config order. Used to "disable everything". */
export const ALL_EMOJI_TITLES: string[] = emojiConfig.map((e) => e.title);

/** Convert a title (e.g. "Lesbian Flag") to its emoji string. Returns null if not found. */
export function titleToEmoji(title: string): string | null {
    return emojiConfig.find((e) => e.title === title)?.emoji ?? null;
}

/** Convert an emoji string to its title. Returns null if not found. */
export function emojiToTitle(emoji: string): string | null {
    return emojiConfig.find((e) => e.emoji === emoji)?.title ?? null;
}

type ReactionScope = "user" | "guild" | "pk-system";

function reactionPreferences(scope: ReactionScope) {
    return {
        async get(id: string): Promise<ReactionData> {
            return (await readRecord(scope, id)).reactions ?? { disabled_emojis: [] };
        },
        update(id: string, change: (titles: string[]) => string[]) {
            return updateRecord(scope, id, (data) => {
                data.reactions = { disabled_emojis: change(data.reactions?.disabled_emojis ?? []) };
                return data.reactions;
            });
        },
    };
}

const user = reactionPreferences("user");
export const getUserReactionPrefs = user.get;
export const disableAllUserReactions = (id: string) => user.update(id, () => [...ALL_EMOJI_TITLES]);
export const enableAllUserReactions = (id: string) => user.update(id, () => []);
export const disableUserEmojis = (id: string, titles: string[]) =>
    user.update(id, (current) => [...new Set([...current, ...titles])]);
export const enableUserEmojis = (id: string, titles: string[]) =>
    user.update(id, (current) => current.filter((title) => !titles.includes(title)));

const guild = reactionPreferences("guild");
export const getGuildReactionPrefs = guild.get;
export const disableAllGuildReactions = (id: string) => guild.update(id, () => [...ALL_EMOJI_TITLES]);
export const enableAllGuildReactions = (id: string) => guild.update(id, () => []);
export const disableGuildEmojis = (id: string, titles: string[]) =>
    guild.update(id, (current) => [...new Set([...current, ...titles])]);
export const enableGuildEmojis = (id: string, titles: string[]) =>
    guild.update(id, (current) => current.filter((title) => !titles.includes(title)));

const system = reactionPreferences("pk-system");
export const getSystemReactionPrefs = system.get;
export const disableAllSystemReactions = (id: string) => system.update(id, () => [...ALL_EMOJI_TITLES]);
export const enableAllSystemReactions = (id: string) => system.update(id, () => []);
export const disableSystemEmojis = (id: string, titles: string[]) =>
    system.update(id, (current) => [...new Set([...current, ...titles])]);
export const enableSystemEmojis = (id: string, titles: string[]) =>
    system.update(id, (current) => current.filter((title) => !titles.includes(title)));

export async function getDisabledReactionTitles(
    userId: string,
    guildId: string | null,
    systemId?: string | null,
): Promise<Set<string>> {
    const prefs = await Promise.all([
        getUserReactionPrefs(userId),
        guildId ? getGuildReactionPrefs(guildId) : undefined,
        systemId ? getSystemReactionPrefs(systemId) : undefined,
    ]);
    return new Set(prefs.flatMap((entry) => entry?.disabled_emojis ?? []));
}

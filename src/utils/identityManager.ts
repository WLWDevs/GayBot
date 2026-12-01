/*
 * Copyright (c) 2026 Aria Rees & Clove Nytrix Doughmination Twilight
 * Licensed under the MIT Licence.
 * See LICENCE in the project root for full licence information.
 */

import {
    type IdentityData,
    readUserFile,
    updateRecord,
} from "./dataManager.ts";

export type { IdentityData };

export async function getIdentity(
    userId: string,
): Promise<IdentityData | null> {
    return (await readUserFile(userId)).identity ?? null;
}

export function setIdentity(
    userId: string,
    fields: Partial<Omit<IdentityData, "updated_at">>,
): Promise<IdentityData> {
    return updateRecord("user", userId, (data) => {
        data.identity = {
            ...data.identity,
            ...fields,
            updated_at: new Date().toISOString(),
        };
        return data.identity;
    });
}

export function clearIdentity(userId: string): Promise<boolean> {
    return updateRecord("user", userId, (data) => {
        if (!data.identity) return false;
        delete data.identity;
        return true;
    });
}

import { primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type {
    GuildFile,
    PkSystemFile,
    UserFile,
} from "../utils/dataManager.ts";

export const preferences = sqliteTable("preferences", {
    scope: text("scope", { enum: ["user", "guild", "pk-system"] }).notNull(),
    id: text("id").notNull(),
    data: text("data", { mode: "json" }).$type<
        UserFile | GuildFile | PkSystemFile
    >().notNull(),
}, (table) => [primaryKey({ columns: [table.scope, table.id] })]);

import { readJpcl } from "./jpcl.ts";

interface EmojiSection {
    emoji: string;
    keywords: string[];
    title?: string;
}

const { sections } = readJpcl<never, EmojiSection>(new URL("./emoji-config.jp", import.meta.url));
export const emojiConfig = Object.entries(sections).map(([name, { title, emoji, keywords }]) => ({
    title: title ?? name,
    emoji,
    keywords,
}));

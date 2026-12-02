import { loadSync } from "jpcl-lang";

type EmojiSection = {
    emoji: string;
    keywords: string[];
    title?: string;
};

const sections = loadSync(
    new URL("./emoji-config.jp", import.meta.url),
) as Record<string, EmojiSection>;
export const emojiConfig = Object.entries(sections).map(([name, { title, emoji, keywords }]) => ({
    title: title ?? name,
    emoji,
    keywords,
}));

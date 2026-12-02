import { readJpcl } from "./jpcl.ts";

interface GifFile {
    name: string;
    source: string;
}

interface GifDirectory {
    path: string;
    files: GifFile[];
}

const { header: { gif_base: base }, sections } = readJpcl<
    { gif_base: string },
    { path: string; boop: GifFile[]; hug: GifDirectory; kiss: GifDirectory }
>(new URL("./files.jp", import.meta.url));
const general = sections.general_commands;
const yuri = sections.yuri_commands;

function resolveGifs({ path, files }: GifDirectory) {
    return files.map(({ name, source }) => ({
        url: `${base}${path}/${name}`,
        source,
    }));
}

export const commandGifs = {
    boop: resolveGifs({ path: general.path, files: general.boop }),
    hug: resolveGifs(yuri.hug),
    kiss: resolveGifs(yuri.kiss),
};

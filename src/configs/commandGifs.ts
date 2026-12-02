import { loadSync } from "jpcl-lang";

interface GifFile {
    name: string;
    source: string;
}

interface GifDirectory {
    path: string;
    files: GifFile[];
}

const { gif_base: base, general_commands: general, yuri_commands: yuri } =
    loadSync(new URL("./files.jp", import.meta.url)) as {
        gif_base: string;
        general_commands: { path: string; boop: GifFile[] };
        yuri_commands: { hug: GifDirectory; kiss: GifDirectory };
    };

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

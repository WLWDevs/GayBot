interface GifFile {
    name: string;
    source: string;
}

interface GifDirectory {
    path: string;
    files: GifFile[];
}

// Unindented keys start fields. Values use JSON syntax with optional bare object keys.
function parseFields<T>(body: string): T {
    const fields = [...body.matchAll(/^(\w+):[ \t]*/gm)];
    return Object.fromEntries(fields.map(([field, key], index) => {
        const start = fields[index].index! + field.length;
        const end = fields[index + 1]?.index ?? body.length;
        const value = body.slice(start, end).replace(
            /"(?:\\.|[^"\\])*"|(\b\w+)(?=\s*:)/g,
            (token, bareKey) => bareKey ? JSON.stringify(bareKey) : token,
        );
        return [key, JSON.parse(value)];
    })) as T;
}

const config = Deno.readTextFileSync(new URL("./files.jp", import.meta.url));
const [header, ...sections] = config.split(/^\[(\w+)\][ \t]*\r?$/m);
const { gif_base: base } = parseFields<{ gif_base: string }>(header);
const general = parseFields<{ path: string; boop: GifFile[] }>(
    sections[sections.indexOf("general_commands") + 1],
);
const yuri = parseFields<{ hug: GifDirectory; kiss: GifDirectory }>(
    sections[sections.indexOf("yuri_commands") + 1],
);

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

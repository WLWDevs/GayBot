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

export function readJpcl<Header = Record<string, never>, Section = Record<string, never>>(file: URL) {
    const [header, ...parts] = Deno.readTextFileSync(file).split(/^\[([^\]\r\n]+)\][ \t]*\r?$/m);
    const sections: Record<string, Section> = Object.create(null);
    for (let index = 0; index < parts.length; index += 2) {
        sections[parts[index]] = parseFields<Section>(parts[index + 1]);
    }
    return { header: parseFields<Header>(header), sections };
}

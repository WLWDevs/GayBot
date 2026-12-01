const header = new TextEncoder().encode("GAYBOT-AES256-GCM-1\n");
const nonceLength = 12;
const tagLength = 16;

export async function backupKey() {
    const encoded = Deno.env.get("BACKUP_KEY_BASE64");
    if (!encoded) throw new Error("Set BACKUP_KEY_BASE64");
    const raw = Uint8Array.fromBase64(encoded);
    if (raw.length !== 32) {
        throw new Error("BACKUP_KEY_BASE64 must encode 32 random bytes");
    }
    return await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
        "encrypt",
        "decrypt",
    ]);
}

export async function encryptBackup(
    dump: Uint8Array<ArrayBuffer>,
    key: CryptoKey,
) {
    const iv = crypto.getRandomValues(new Uint8Array(nonceLength));
    const ciphertext = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: header },
        key,
        dump,
    );
    const result = new Uint8Array(
        header.length + iv.length + ciphertext.byteLength,
    );
    result.set(header);
    result.set(iv, header.length);
    result.set(new Uint8Array(ciphertext), header.length + iv.length);
    return result;
}

export async function decryptBackup(
    file: Uint8Array<ArrayBuffer>,
    key: CryptoKey,
) {
    const offset = header.length + nonceLength;
    if (
        file.length < offset + tagLength ||
        !header.every((byte, i) => file[i] === byte)
    ) {
        throw new Error("Unrecognised backup format");
    }
    const iv = file.subarray(header.length, offset);
    return new Uint8Array(
        await crypto.subtle.decrypt(
            { name: "AES-GCM", iv, additionalData: header },
            key,
            file.subarray(offset),
        ),
    );
}

const mib = 1024 * 1024;
const invalid = "Damaged or unsupported ZIP. Choose a transfer ZIP or the original save inside save/.";
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function check(ok) {
    if (!ok) throw new Error(invalid);
}

const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
    return value;
});

function crc32(data) {
    let crc = 0xffffffff;
    for (const byte of data) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    return ~crc >>> 0;
}

async function unpack(input, method, size) {
    if (!method) {
        check(input.length === size);
        return input.slice();
    }
    let stream;
    try {
        stream = new DecompressionStream("deflate-raw");
    } catch {
        throw new Error("This browser cannot open compressed ZIPs. Extract the files and choose the original save.");
    }
    const reader = new Blob([input]).stream().pipeThrough(stream).getReader();
    const result = new Uint8Array(size);
    let offset = 0;
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            check(offset + value.length <= size);
            result.set(value, offset);
            offset += value.length;
        }
        check(offset === size);
        return result;
    } catch {
        void reader.cancel().catch(() => {});
        throw new Error(invalid);
    }
}

function directory(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const u16 = at => view.getUint16(at, true);
    const u32 = at => view.getUint32(at, true);
    const end = bytes.length - 22;
    check(end >= 0 && u32(end) === 0x06054b50 && !u32(end + 4) && !u16(end + 20));
    const count = u16(end + 10);
    const start = u32(end + 16);
    check(count && count <= 12 && count === u16(end + 8) && start + u32(end + 12) === end);

    function checkExtras(at, length) {
        const limit = at + length;
        while (at < limit) {
            check(at + 4 <= limit && [0x5455, 0x7875, 0x000a].includes(u16(at)));
            at += 4 + u16(at + 2);
        }
        check(at === limit);
    }

    let pos = start;
    const entries = [];
    const paths = new Set();
    for (let i = 0; i < count; i++) {
        check(pos + 46 <= end && u32(pos) === 0x02014b50 && !u16(pos + 34));
        const flags = u16(pos + 8);
        const method = u16(pos + 10);
        const crc = u32(pos + 16);
        const packed = u32(pos + 20);
        const size = u32(pos + 24);
        const length = u16(pos + 28);
        const extra = u16(pos + 30);
        const attributes = u32(pos + 38);
        const local = u32(pos + 42);
        check((method === 0 || method === 8) && !(flags & ~(method ? 0x80e : 0x808)));
        check(length && length <= 512 && !u16(pos + 32) && pos + 46 + length + extra <= end);
        const name = bytes.subarray(pos + 46, pos + 46 + length);
        check((flags & 0x800) || name.every(byte => byte < 128));
        const path = utf8.decode(name);
        const folder = path.endsWith("/");
        const parts = (folder ? path.slice(0, -1) : path).split("/");
        const key = parts.join("/").normalize().toLowerCase();
        check(!paths.has(key) && parts.every(part => part && !/[<>:"\\|?*\p{C}]|[. ]$/u.test(part)));
        paths.add(key);
        const kind = attributes >>> 28;
        check((!kind || kind === (folder ? 4 : 8)) && !(attributes & 0x408) && (folder || !(attributes & 16)));
        check(!folder || !size);
        checkExtras(pos + 46 + length, extra);

        check(local + 30 <= start && u32(local) === 0x04034b50 && u16(local + 26) === length);
        check(bytes.subarray(pos + 6, pos + 16).every((byte, j) => bytes[local + 4 + j] === byte));
        check(name.every((byte, j) => bytes[local + 30 + j] === byte));
        const offset = local + 30 + length + u16(local + 28);
        check(offset + packed <= start);
        checkExtras(local + 30 + length, u16(local + 28));
        let next = offset + packed;
        const descriptor = flags & 8;
        if (descriptor && next + 4 <= start && u32(next) === 0x08074b50) next += 4;
        for (const [j, value] of [crc, packed, size].entries()) {
            const field = u32(local + 14 + j * 4);
            check(field === value || (descriptor && !field));
            if (descriptor) {
                check(next + 4 <= start && u32(next) === value);
                next += 4;
            }
        }
        entries.push({ path, folder, local, next, offset, packed, method, crc, size });
        pos += 46 + length + extra;
    }
    check(pos === end);
    entries.sort((a, b) => a.local - b.local);
    let cursor = 0;
    for (const entry of entries) {
        check(entry.local === cursor);
        cursor = entry.next;
    }
    check(cursor === start);
    return entries;
}

export async function readZip(bytes) {
    let entries;
    try {
        entries = directory(bytes);
    } catch {
        throw new Error(invalid);
    }
    const saves = entries.filter(entry => !entry.folder && /^(?:[^/]+\/)?save\/[^/]+$/.test(entry.path));
    if (saves.length !== 1) throw new Error("Choose a ZIP with exactly one character in save/.");
    const root = saves[0].path.slice(0, saves[0].path.lastIndexOf("save/"));
    const files = { archive: true };
    for (const entry of entries) {
        const { path, offset, packed, method, crc, size } = entry;
        check(path.startsWith(root));
        const relative = path.slice(root.length);
        if (relative.startsWith("archive/")) {
            throw new Error("This ZIP contains unsupported random artifacts. Choose the original save.");
        }
        const key = entry === saves[0] ? "data" : relative === "lore.txt" ? "lore" : undefined;
        if (!key) check(entry.folder && (!relative || relative === "save/"));
        else check(size && size <= (key === "data" ? 32 : 4) * mib);
        const data = await unpack(bytes.subarray(offset, offset + packed), method, size);
        check(crc32(data) === crc);
        if (key) files[key] = data;
    }
    return files;
}

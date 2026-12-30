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
        const artifact = /^archive\/randart_([0-9a-f]{8})\.txt$/.exec(relative);
        if (artifact) {
            if (files.artifactSeed) throw new Error("Choose a ZIP containing only the matching random artifact set.");
            files.artifactSeed = artifact[1];
        }
        const key = entry === saves[0] ? "data" : relative === "lore.txt" ? "lore" : artifact ? "artifacts" : undefined;
        if (!key) check(entry.folder && (!relative || relative === "save/" || relative === "archive/"));
        else check((size || key === "lore") && size <= (key === "data" ? 32 : 4) * mib);
        const data = await unpack(bytes.subarray(offset, offset + packed), method, size);
        check(crc32(data) === crc);
        if (key) files[key] = data;
    }
    return files;
}

export function transferZip(filename, savedAt, entries) {
    const local = [];
    const central = [];
    let offset = 0, directorySize = 0;
    const date = new Date(savedAt);
    const day = ((Math.max(1980, Math.min(2107, date.getFullYear())) - 1980) << 9) |
        ((date.getMonth() + 1) << 5) | date.getDate();
    const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
    for (const [path, bytes] of entries) {
        const name = new TextEncoder().encode(path);
        const header = new DataView(new ArrayBuffer(30));
        header.setUint32(0, 0x04034b50, true);
        header.setUint16(4, 20, true);
        header.setUint16(6, 0x800, true);
        header.setUint16(10, time, true);
        header.setUint16(12, day, true);
        header.setUint32(14, crc32(bytes), true);
        header.setUint32(18, bytes.length, true);
        header.setUint32(22, bytes.length, true);
        header.setUint16(26, name.length, true);
        local.push(header, name, bytes);

        const entry = new DataView(new ArrayBuffer(46));
        entry.setUint32(0, 0x02014b50, true);
        entry.setUint16(4, 0x0314, true);
        new Uint8Array(entry.buffer).set(new Uint8Array(header.buffer, 4), 6);
        entry.setUint32(38, 0o100644 << 16, true);
        entry.setUint32(42, offset, true);
        central.push(entry, name);
        offset += 30 + name.length + bytes.length;
        directorySize += 46 + name.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, directorySize, true);
    end.setUint32(16, offset, true);
    return new File([...local, ...central, end], filename + ".zip", { type: "application/zip", lastModified: savedAt });
}

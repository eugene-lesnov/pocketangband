export const maxSaveBytes = 32 * 1024 * 1024;
export const maxLoreBytes = 8 * 1024 * 1024;

export function validateTransferFiles(file, lore) {
    if (!(file instanceof Blob)) throw new Error("Choose a save file. Monster memory cannot be imported on its own.");
    if (!file.size) throw new Error("The save file is empty.");
    if (file.size > maxSaveBytes) throw new Error("The save file is too large (maximum 32 MB).");
    if (lore !== undefined) {
        if (!(lore instanceof Blob)) throw new Error("Choose a monster memory file or leave it empty.");
        if (!lore.size) throw new Error("The monster memory file is empty. Leave it out to keep local memory.");
        if (lore.size > maxLoreBytes) throw new Error("The monster memory file is too large (maximum 8 MB).");
    }
}

export function validateLore(data) {
    let text;
    try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(data);
    } catch {
        throw new Error("Monster memory must be a text file from Angband 4.2.6 (lore.txt).");
    }
    const directives = new Set(["name", "base", "counts", "blow", "flags", "spells", "drop", "drop-base",
        "friends", "friends-base", "mimic"]);
    let named = false;
    let counts = false;
    for (const raw of text.split(/\r\n|\n|\r/)) {
        const line = raw.trim();
        if (!line || line.startsWith("#")) continue;
        const [directive, ...values] = line.split(":");
        if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(raw) ||
            new TextEncoder().encode(raw).length >= 1023 || !directives.has(directive) || !values.length) {
            throw new Error("Invalid monster memory. Choose lore.txt from Angband 4.2.6.");
        }
        if (directive === "name") {
            if ((named && !counts) || !values.join(":").trim()) throw new Error("Monster memory is incomplete.");
            named = true;
            counts = false;
        } else if (!named) throw new Error("Monster memory is missing a monster name.");
        if (directive === "counts") {
            if (counts || values.length !== 7 || values.some((value, index) =>
                !/^\d+$/.test(value) || Number(value) > (index < 3 ? 65535 : 255))) {
                throw new Error("Monster memory contains invalid counts.");
            }
            counts = true;
        }
        if (directive === "blow" && (values.length !== 5 ||
            !/^\d+$/.test(values[3]) || !/^\d+$/.test(values[4]))) {
            throw new Error("Monster memory contains an invalid attack.");
        }
    }
    if (!named || !counts) throw new Error("Monster memory contains no complete monster entries.");
}

export function saveFilename({ name, level, race, className }, savedAt) {
    const safeName = name.replace(/[<>:"/\\|?*\p{C}]/gu, "_").trim().replace(/[. ]+$/, "") || "Character";
    const [year, month, day, hour, minute] = [savedAt.getFullYear(), savedAt.getMonth() + 1,
        savedAt.getDate(), savedAt.getHours(), savedAt.getMinutes()].map(value => String(value).padStart(2, "0"));
    return `${safeName}-L${level}-${race}-${className}-${year}-${month}-${day}_${hour}-${minute}`;
}

export function validateSave(data) {
    const blocks = ["description", "rng", "options", "messages", "monster memory", "object memory",
        "quests", "player", "ignore", "misc", "artifacts", "player hp", "player spells", "gear",
        "stores", "dungeon", "objects", "monsters", "traps", "chunks", "history"];
    const decoder = new TextDecoder();
    if (!(data instanceof Uint8Array) || data.length > maxSaveBytes ||
        decoder.decode(data.subarray(0, 8)) !== "SaveVNLA") {
        throw new Error("Choose an Angband 4.2.6 save file (up to 32 MB).");
    }
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let offset = 8;
    for (const name of blocks) {
        if (offset + 28 > data.length || data[offset + 15] !== 0 ||
            decoder.decode(data.subarray(offset, offset + 16)).split("\0")[0] !== name ||
            view.getUint32(offset + 16, true) !== 1) {
            throw new Error("This save is damaged or incompatible with Angband 4.2.6.");
        }
        const size = view.getUint32(offset + 20, true);
        const checksum = view.getUint32(offset + 24, true);
        offset += 28;
        const end = offset + size;
        const paddedEnd = offset + Math.ceil(size / 4) * 4;
        if (paddedEnd > data.length) throw new Error("The save file is incomplete.");
        if (name === "description" && !data.subarray(offset, end).includes(0)) {
            throw new Error("The save file has a damaged character description.");
        }
        let sum = 0;
        for (let i = offset; i < end; i++) sum = (sum + data[i]) >>> 0;
        if (sum !== checksum) throw new Error("The save file is damaged (checksum mismatch).");
        offset = paddedEnd;
    }
    if (offset !== data.length) throw new Error("The save file contains unexpected data.");
}

export function validateImport(data, lore, userDirectory) {
    return new Promise((resolve, reject) => {
        const validator = new Worker(new URL("./save-import-worker.js", import.meta.url), { type: "module" });
        const finish = (error, character) => {
            clearTimeout(timer);
            validator.terminate();
            if (error) reject(new Error(error));
            else resolve(character);
        };
        const timer = setTimeout(() => finish("Save validation timed out. Try again."), 60_000);
        validator.onmessage = ({ data }) => finish(data.ok ? undefined : data.message ||
            "Angband could not load this save. Use an Angband 4.2.6 save file.", data.character);
        validator.onerror = (event) => {
            event.preventDefault();
            finish("Angband could not load these files. They may be damaged or incompatible.");
        };
        validator.postMessage({ data, lore, userDirectory });
    });
}

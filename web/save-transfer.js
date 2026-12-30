import { readZip } from "./transfer-zip.js";

const maxSaveBytes = 32 * 1024 * 1024;

export async function readTransferFile(file) {
    if (!(file instanceof Blob)) throw new Error("Choose an Angband 4.2.6 save file.");
    if (!file.size) throw new Error("The file is empty.");
    if (file.size > 40 * 1024 * 1024) throw new Error("The file is too large (maximum 40 MB).");
    const data = new Uint8Array(await file.arrayBuffer());
    if (data[0] === 80 && data[1] === 75) {
        const files = await readZip(data);
        validateSave(files.data);
        return files;
    }
    if (new TextDecoder().decode(data.subarray(0, 5)) === "name:") return { lore: data };
    validateSave(data);
    return { data };
}

export function saveFilename({ name, level, race, className }, savedAt) {
    const cleaned = name.replace(/[<>:"/\\|?*\p{C}]/gu, "_").trim().replace(/[. ]+$/, "") || "Character";
    const short = [...cleaned].slice(0, 40).join("");
    const safeName = /^(con|prn|aux|nul|com\d|lpt\d)\./i.test(short) ? "_" + short : short;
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

export function artifactPath(seed) {
    return "archive/randart_" + seed + ".txt";
}

export function validateImport(source, userDirectory, { signal, previous, saveOnly, artifacts } = {}) {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(new Error("Import cancelled."));
        const validator = new Worker(new URL("./save-import-worker.js", import.meta.url), { type: "module" });
        const abort = () => finish("Import cancelled.");
        const finish = (error, result) => {
            signal?.removeEventListener("abort", abort);
            clearTimeout(timer);
            validator.terminate();
            if (error) reject(Object.assign(new Error(error), { saveIndex: result?.saveIndex, archive: result?.archive }));
            else resolve(result);
        };
        const timer = setTimeout(() => finish("Save validation timed out. Try again."), 60_000);
        validator.onmessage = ({ data }) => finish(data.ok ? undefined : data.message ||
            "Angband could not load this save. Use an Angband 4.2.6 save file.", data);
        validator.onerror = (event) => {
            event.preventDefault();
            finish("Angband could not load this save. It may be damaged or incompatible.");
        };
        signal?.addEventListener("abort", abort, { once: true });
        validator.postMessage({ source, userDirectory, previous, saveOnly, artifacts });
    });
}

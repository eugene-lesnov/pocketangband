import createAngband from "./angband.js";
import { mergeMemory } from "./monster-memory.js";
import { readTransferFile, validateSave } from "./save-transfer.js";

self.onmessage = async ({ data: { source, userDirectory, previous, saveOnly } }) => {
    self.onmessage = null;
    let data, memory, saveIndex, archive;
    const failure = () => self.postMessage({ ok: false, saveIndex, archive, message: memory ?
        "Angband could not load this Monster memory. Choose an original lore.txt." :
        "Angband could not load the save. It may be damaged or incompatible with Angband 4.2.6." });
    try {
        if (Array.isArray(source)) {
            if (!source.length || source.length > 2) throw new Error("Choose one save and one lore.txt at most.");
            let lore, invalid;
            for (const [index, file] of source.entries()) {
                let files;
                try {
                    files = await readTransferFile(file);
                } catch (error) {
                    invalid = error;
                    continue;
                }
                if (files.archive) {
                    if (source.length !== 1) throw new Error("Choose the ZIP on its own.");
                    archive = true;
                }
                if (files.data) {
                    if (data) {
                        saveIndex = undefined;
                        throw new Error("Two saves selected. Choose just one.");
                    }
                    saveIndex = index;
                    data = files.data;
                }
                if (files.lore) {
                    if (lore) throw new Error("Two Monster memory files selected. Choose just one.");
                    lore = files.lore;
                }
            }
            if (invalid) {
                if (data) throw new Error("The other file is not valid Monster memory. Replace it or use the save only.");
                throw invalid;
            }
            if (lore && !saveOnly) memory = mergeMemory(previous, lore);
        } else {
            data = source;
            validateSave(data);
        }
    } catch (error) {
        self.postMessage({ ok: false, saveIndex, archive, message: error.message });
        return;
    }
    try {
        const game = await createAngband({
            validateImport: true,
            takeInput: () => undefined,
            flushInput() {},
            sendFrame() {},
            sendWorld() {},
            printErr() {},
            onAbort: failure,
            onExit: failure,
            requestInput: failure,
            waitForInput: () => new Promise(() => {}),
        });
        game.FS.mkdirTree(userDirectory);
        game.FS.mkdirTree(userDirectory + "/archive");
        if (data) game.FS.writeFile("/import-save", data);
        if (memory) game.FS.writeFile(userDirectory + "/lore.txt", memory.bytes);
        game.validateMemory = !!memory;
        game.validateCharacter = !!data;
        game.reportImport = (character) => {
            if (data && !character) return failure();
            const merged = memory && game.FS.readFile(userDirectory + "/verified.txt");
            if (memory) memory.verify(merged);
            self.postMessage({ ok: true, saveIndex, archive, character, data, merged, summary: memory?.summary },
                [data?.buffer, merged?.buffer].filter(Boolean));
        };
        game.callMain(["-uPLAYER"]);
    } catch {
        failure();
    }
};

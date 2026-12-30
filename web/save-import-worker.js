import createAngband from "./angband.js";
import { mergeMemory } from "./monster-memory.js";
import { readTransferFile, validateSave } from "./save-transfer.js";

self.onmessage = async ({ data: { source, userDirectory, previous } }) => {
    self.onmessage = null;
    let data, memory;
    const failure = () => self.postMessage({ ok: false, message: memory ?
        "Angband could not load this Monster memory. Choose an original lore.txt." :
        "Angband could not load the save. It may be damaged or incompatible with Angband 4.2.6." });
    try {
        if (source instanceof Blob) {
            const files = await readTransferFile(source);
            data = files.data;
            if (files.lore) memory = mergeMemory(previous, files.lore);
        } else {
            data = source;
            validateSave(data);
        }
    } catch (error) {
        self.postMessage({ ok: false, message: error.message });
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
            self.postMessage({ ok: true, character, data, merged, summary: memory?.summary },
                [data?.buffer, merged?.buffer].filter(Boolean));
        };
        game.callMain(["-uPLAYER"]);
    } catch {
        failure();
    }
};

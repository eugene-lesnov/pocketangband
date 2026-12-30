import createAngband from "./angband.js";
import { mergeMemory } from "./monster-memory.js";
import { artifactPath, readTransferFile, validateSave } from "./save-transfer.js";

self.onmessage = async ({ data: { source, userDirectory, previous, saveOnly, artifacts } }) => {
    self.onmessage = null;
    let data, memory, saveIndex, archive, supplied;
    const failure = () => {
        let message = "Angband could not load the save. It may be damaged or incompatible with Angband 4.2.6.";
        if (memory) message = data ? "Angband could not load the save and Monster memory together. Try the save alone." :
            "Angband could not load this Monster memory. Choose an original lore.txt.";
        self.postMessage({ ok: false, saveIndex: memory ? saveIndex : undefined, archive, message });
    };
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
                    if (files.artifacts) supplied = { seed: files.artifactSeed, bytes: files.artifacts };
                }
                if (files.data) {
                    if (data) {
                        saveIndex = undefined;
                        throw new Error("Two saves selected. Choose just one.");
                    }
                    saveIndex = index;
                    data = files.data;
                }
                if (files.lore?.length) {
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
        if (artifacts) game.FS.writeFile(userDirectory + "/" + artifactPath(artifacts.seed), artifacts.bytes);
        if (memory) game.FS.writeFile(userDirectory + "/lore.txt", memory.bytes);
        game.validateMemory = !!memory;
        game.validateCharacter = !!data;
        game.reportImport = (character) => {
            if (data && !character) return failure();
            const merged = memory && game.FS.readFile(userDirectory + "/verified.txt");
            if (memory) memory.verify(merged);
            const seed = character?.artifactSeed;
            if ((supplied && seed !== supplied.seed) || (artifacts && seed !== artifacts.seed)) {
                self.postMessage({ ok: false, message: "The random artifact set does not match this character." });
                return;
            }
            const generated = seed && !artifacts ? game.FS.readFile(userDirectory + "/" + artifactPath(seed)) : undefined;
            self.postMessage({ ok: true, saveIndex, archive, character, data, merged, supplied, generated,
                summary: memory?.summary }, [data?.buffer, merged?.buffer, supplied?.bytes.buffer, generated?.buffer].filter(Boolean));
        };
        game.callMain(["-uPLAYER"]);
    } catch {
        failure();
    }
};

import createAngband from "./angband.js";
import { readSaveFile, validateSave } from "./save-transfer.js";

self.onmessage = async ({ data: { source, userDirectory } }) => {
    self.onmessage = null;
    const failure = () => self.postMessage({ ok: false, message:
        "Angband could not load the save. It may be damaged or incompatible with Angband 4.2.6." });
    let data;
    try {
        if (source instanceof Blob) data = await readSaveFile(source);
        else {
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
        game.FS.writeFile("/import-save", data);
        game.reportImport = (character) => self.postMessage({ ok: !!character, character, data }, [data.buffer]);
        game.callMain(["-uPLAYER"]);
    } catch {
        failure();
    }
};

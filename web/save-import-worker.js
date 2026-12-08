import createAngband from "./angband.js";
import { maxLoreBytes, validateSave, validateLore } from "./save-transfer.js";

self.onmessage = async ({ data: { data, lore, userDirectory } }) => {
    self.onmessage = null;
    let game;
    const failure = () => self.postMessage({ ok: false, message: lore && !game?.checkingSave ?
        "Angband could not read the monster memory. Choose lore.txt from Angband 4.2.6." :
        "Angband could not load the save. It may be damaged or incompatible with Angband 4.2.6." });
    try {
        validateSave(data);
        if (lore !== undefined && (!(lore instanceof Uint8Array) || !lore.length || lore.length > maxLoreBytes)) {
            throw new Error("Invalid monster memory file.");
        }
        if (lore) validateLore(lore);
    } catch (error) {
        self.postMessage({ ok: false, message: error.message });
        return;
    }
    try {
        game = await createAngband({
            validateImport: true,
            usesDpad: () => false,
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
        game.FS.writeFile("/import-save", data);
        if (lore) game.FS.writeFile(userDirectory + "/lore.txt", lore);
        game.callMain(["-uPLAYER"]);
    } catch {
        failure();
    }
};

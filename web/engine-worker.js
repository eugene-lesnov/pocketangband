import createAngband from "./angband.js";
import { graphicsModes } from "./tiles.js";
import { transferZip } from "./transfer-zip.js";
import { artifactPath, validateImport, saveFilename } from "./save-transfer.js";

const profileDirectory = "/__POCKETANGBAND_PROFILE__-profile";
const recoveryPath = profileDirectory + "/memory-recovery";
let preferredSaveSlot = new URL(self.location.href).searchParams.get("slot") || "";
const input = [];
let monsterListPinned = false;
let waiting;
let request = 0;
let backgroundSavePending = false;
let interruptPending = false;
let runningRequest;
let commandState;
let readMessageRecall;

function wakeInput(action) {
    waiting.preview?.abort();
    clearTimeout(waiting.retryTimer);
    const { wake } = waiting;
    waiting = undefined;
    wake(action);
}

function deleteSaveError(message, request) {
    self.postMessage({ type: "save-delete-error", message, request });
}

self.addEventListener("message", ({ data }) => {
    if (data.type === "message-recall") {
        if (readMessageRecall) readMessageRecall(data.recall);
        else self.postMessage({ type: "message-recall", recall: data.recall });
        return;
    }
    if (data.type === "shortcut-choices") {
        if (waiting?.mode !== "command" || !waiting.playing || data.request !== waiting.request) return;
        const first = waiting.quickActions?.shortcuts.findIndex(entry => entry.action === data.action);
        const rows = first >= 0 ? waiting.readShortcutChoices(first) : [];
        self.postMessage({ type: "shortcut-choices", request: data.request, action: data.action, rows });
        return;
    }
    if (data.type === "pin-monsters") {
        monsterListPinned = data.pinned;
        return;
    }
    if (data.type === "monster-recall") {
        if (waiting?.mode !== "command" || data.request !== waiting.request || !waiting.playing ||
            !waiting.context.worldView || !waiting.monsterCell || !Number.isInteger(data.recall)) return;
        const detail = waiting.readMonsterRecall(waiting.monsterCell);
        self.postMessage({ type: "monster-recall", request: data.request, recall: data.recall, detail });
        return;
    }
    if (data.type === "list-details") {
        if (waiting?.mode !== "details" || data.request !== waiting.request || !Number.isInteger(data.row)) return;
        const row = waiting.context.list?.[data.row];
        if (row?.race || row?.object) {
            const detail = waiting.readListDetails(row);
            self.postMessage({ type: "list-details", request: data.request, row: data.row, detail });
        }
        return;
    }
    if (data.type === "background-save") {
        if (waiting?.retryCheckpoint) waiting.retryCheckpoint();
        else if (waiting?.mode === "command") wakeInput("background-save");
        else if (!waiting || waiting.playing) backgroundSavePending = true;
        return;
    }
    if (data.type === "interrupt") {
        if (!waiting && runningRequest !== undefined && data.request === runningRequest) {
            interruptPending = true;
        }
        return;
    }
    if (data.type === "delete-save") {
        if (waiting?.mode !== "save-slots" || data.request !== waiting.request ||
            !waiting.menu?.rows.some((row) => row.index === data.code && row.enabled)) {
            deleteSaveError("The save slot selection changed. Try again.", waiting?.request);
            return;
        }
        input.push(data);
        wakeInput();
        return;
    }
    if (data.type === "preview-import") {
        if (waiting?.mode === "save-slots" && waiting.request === data.request) void previewImport(waiting, data);
        return;
    }
    if (data.type === "import-save" || data.type === "export-save") {
        if (waiting?.mode !== "save-slots" || data.request !== waiting.request ||
            (data.type === "export-save" && !waiting.menu?.rows.some((row) => row.index === data.code && row.enabled))) {
            self.postMessage({ type: "save-transfer-error", message: "The save slot selection changed. Try again.",
                request: waiting?.request });
            return;
        }
        if (data.type === "import-save") {
            if (data.recover && waiting.recovery) {
                data.prepared = { memory: waiting.recovery };
            } else if (data.recover || !waiting.prepared || waiting.prepared.version !== data.version) {
                self.postMessage({ type: "save-transfer-error", message: "Choose the file again.", request: waiting.request });
                return;
            } else data.prepared = waiting.prepared;
            data.code = -1;
        }
        input.push(data);
        wakeInput();
        return;
    }
    if (input.length >= 256 || (data.request !== undefined && data.request !== waiting?.request)) {
        return;
    }
    if (data.type === "key") {
        if (!Number.isInteger(data.code) || data.code <= 0 || data.code > 0x10ffff) return;
        if (data.command && (waiting?.mode !== "command" || data.request !== waiting.request)) return;
        if (data.mods !== undefined && (!Number.isInteger(data.mods) || data.mods < 0 || data.mods > 31)) return;
    } else if (data.type === "new-game") {
        if (waiting?.mode !== "save-slots" || data.request !== waiting.request ||
            !waiting.menu?.actions.some((action) => action.key === 0)) return;
    } else if (data.type === "open-character") {
        if (waiting?.mode !== "command" || data.request !== waiting.request) return;
    } else if (data.type === "shortcut") {
        if (waiting?.mode !== "command" || !waiting.playing || data.request !== waiting.request ||
            waiting.quickActions?.commanding || typeof data.id !== "string" ||
            !waiting.quickActions?.shortcuts.some(entry => entry.id === data.id && !entry.reason)) return;
    } else if (data.type === "quick-action") {
        if (waiting?.mode !== "command" || data.request !== waiting.request ||
            !Number.isInteger(data.code) || data.code < 0 || data.code >= 128 ||
            !(data.run ? "12346789" : "123456789dmr").includes(String.fromCharCode(data.code)) ||
            (data.run && (!waiting.playing || waiting.quickActions?.commanding))) return;
    } else if (data.type === "submit-name") {
        const renaming = waiting?.mode === "character" && waiting.playing && waiting.context.nameMaxBytes !== undefined;
        const birth = ["birth-stats", "birth-roll"].includes(waiting?.mode);
        if (!(renaming || waiting?.mode === "name" || birth) || data.request !== waiting.request ||
            typeof data.value !== "string" || (data.history !== undefined && (!birth || typeof data.history !== "string"))) return;
    } else if (data.type === "submit-text") {
        if (waiting?.mode !== "text" || data.request !== waiting.request || typeof data.value !== "string") return;
    } else if (data.type === "random-name") {
        if (!["birth-stats", "birth-roll"].includes(waiting?.mode) || data.request !== waiting.request) return;
    } else if (data.type === "set-tiles") {
        if (waiting?.mode !== "command" || data.request !== waiting.request || !graphicsModes.has(data.code)) return;
    } else if (data.type === "walk-to") {
        if (!waiting?.playing || data.request !== waiting.request || !Number.isInteger(data.code)) return;
        let cell;
        if (waiting.mode === "details") {
            const row = waiting.context.list?.[data.code];
            if (row?.object) cell = row.cell;
        } else if (waiting.mode === "target" && waiting.context.looking) {
            cell = waiting.context.target;
        } else if (waiting.mode === "command" && waiting.context.worldView) {
            cell = waiting.context.mapCell;
        }
        if (!cell?.walkTo) return;
        data.x = cell.x;
        data.y = cell.y;
        data.code = 2;
    } else if (["aim-cell", "target-cell", "map-cell", "map-action"].includes(data.type)) {
        if (!waiting || data.request !== waiting.request) return;
        if (data.type === "aim-cell" && waiting.mode !== "aim") return;
        if (data.type === "target-cell" && waiting.mode !== "target") return;
        if (data.type === "map-cell" || data.type === "map-action") {
            if (waiting.mode !== "command" || !waiting.context.worldView) return;
            const selected = waiting.context.mapCell;
            if (data.type === "map-action") {
                const action = selected?.actions?.find(({ code }) => code === data.code);
                if (!action) return;
                if (action.targets) {
                    if (!action.targets.some(({ x, y }) => x === data.x && y === data.y)) return;
                } else {
                    data.x = selected.x;
                    data.y = selected.y;
                }
            } else if (data.openMenu === true) {
                data.code = 1;
            } else if (data.mouse === true) {
                const repeat = selected?.canRoute && data.x === selected.x && data.y === selected.y;
                data.code = repeat ? 4 : 3;
            } else return;
        }
        const { region } = waiting;
        if (!region || !Number.isInteger(data.x) || !Number.isInteger(data.y) ||
            data.x < region.x || data.y < region.y ||
            data.x >= region.x + region.width || data.y >= region.y + region.height) return;
    } else if (data.type === "buy-stat" || data.type === "sell-stat") {
        if (waiting?.mode !== "birth-stats" || data.request !== waiting.request ||
            !Number.isInteger(data.code) || data.code < 0) return;
        const stat = waiting.context.birthStats?.rows[data.code];
        if (!(data.type === "buy-stat" ? stat?.canIncrease : stat?.canDecrease)) return;
    } else if (["menu-row", "menu-preview", "menu-section", "store-action"].includes(data.type)) {
        if (!waiting?.menu || waiting.mode === "more" || data.request !== waiting.request) return;
        const { rows, sections, actions, store, equipment, birth, burden } = waiting.menu;
        if (data.type === "menu-preview" && !birth && !burden && !(equipment?.selection >= 0)) return;
        if ((data.type === "menu-row" || data.type === "menu-preview") &&
            !rows.some((row) => row.index === data.code && row.enabled)) return;
        if (data.type === "menu-section" && !sections?.some((section) => section.id === data.code &&
                (!section.active || waiting.menu.useItems !== undefined) && section.enabled !== false)) return;
        if (data.type === "store-action" &&
            (!store || store.inspectOnly || !actions.some((action) => action.key === data.code) ||
                (data.code !== "s".charCodeAt(0) && !rows.some((row) => row.index === data.row && row.enabled)))) return;
    } else {
        return;
    }
    input.push(data);
    runningRequest = waiting?.playing && data.type !== "set-tiles" ? waiting.request : undefined;
    if (waiting) wakeInput();
});

function readMemory(game) {
    const path = game.userDirectory + "/lore.txt";
    const fs = game.FS;
    if (!fs.analyzePath(path).exists) return {};
    return { data: fs.readFile(path), savedAt: fs.stat(path).mtime.getTime() };
}

const artifactConflict = "A different random artifact set already uses this seed. Import on another profile to keep both.";
const incompatibleArtifacts = "The random artifact set is incomplete or incompatible with this Angband 4.2.6 save.";

async function checkArtifacts(game, result, signal) {
    const seed = result.character?.artifactSeed;
    if (!seed) return;
    const relative = artifactPath(seed);
    const path = game.userDirectory + "/" + relative;
    const local = game.FS.analyzePath(path).exists ? game.FS.readFile(path) : undefined;
    const incoming = result.supplied?.bytes;
    const bytes = local ?? incoming;
    if (bytes) {
        const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
        const text = data => {
            if (data.length > 4 * 1024 * 1024) throw new Error(incompatibleArtifacts);
            try {
                return decoder.decode(data).replaceAll("\r\n", "\n");
            } catch {
                throw new Error(incompatibleArtifacts);
            }
        };
        const contents = text(bytes);
        if (local && incoming && contents !== text(incoming)) throw new Error(artifactConflict);
        if (contents !== text(result.generated)) throw new Error(incompatibleArtifacts);
        try {
            await validateImport(result.data, game.userDirectory, { signal, artifacts: { seed, bytes } });
        } catch {
            throw new Error(incompatibleArtifacts);
        }
    }
    return { relative, path, local, bytes };
}

async function previewImport(owner, { files, version, saveOnly }) {
    owner.preview?.abort();
    owner.prepared = undefined;
    if (!files?.length) return;
    const controller = new AbortController();
    owner.preview = controller;
    const reply = { type: "import-preview", request: owner.request, version };
    try {
        const previous = owner.context.memoryError ? undefined : readMemory(owner.game).data;
        const result = await validateImport(files, owner.game.userDirectory, { signal: controller.signal, previous, saveOnly });
        const { character, data, summary, merged, saveIndex, archive } = result;
        const artifacts = await checkArtifacts(owner.game, result, controller.signal);
        if (controller.signal.aborted) return;
        if (summary && owner.context.memoryError) throw new Error("Could not read local Monster memory.");
        const memory = summary && (summary.added || summary.updated) ? { previous, merged } : undefined;
        const savedAt = data ? new Date(files[saveIndex].lastModified) : undefined;
        if (data || memory) owner.prepared = { version, data, savedAt, memory, artifacts };
        self.postMessage({ ...reply, character, summary, saveIndex, archive, saveOnly,
            artifactStatus: artifacts && (artifacts.local ? "Using matching local random artifacts." :
                artifacts.bytes ? "Includes matching random artifacts." : "No artifact file. Angband will regenerate random artifacts.") });
    } catch (error) {
        if (!controller.signal.aborted) self.postMessage({ ...reply, message: error.message,
            saveIndex: error.saveIndex, archive: error.archive });
    }
}

function syncProfile(fs, populate) {
    return new Promise((resolve, reject) => {
        fs.syncfs(populate, (error) => {
            if (error) reject(error);
            else resolve();
        });
    });
}

async function deleteProfileFiles(idbfs, paths) {
    const db = await new Promise((resolve, reject) => {
        idbfs.getDB(profileDirectory, (error, database) => {
            if (error) reject(error);
            else resolve(database);
        });
    });
    await new Promise((resolve, reject) => {
        const transaction = db.transaction(idbfs.DB_STORE_NAME, "readwrite");
        transaction.oncomplete = resolve;
        transaction.onabort = () => reject(transaction.error);
        try {
            const store = transaction.objectStore(idbfs.DB_STORE_NAME);
            for (const path of paths) store.delete(path);
        } catch (error) {
            transaction.abort();
            reject(error);
        }
    });
}

function characterIdPath(slot) {
    return `${profileDirectory}/character-${slot}.id`;
}

function ammoPath(slot) {
    return `${profileDirectory}/character-${slot}.ammo`;
}

async function ammoDigest(fs, path, positions) {
    const save = fs.readFile(path);
    const metadata = new TextEncoder().encode(JSON.stringify(positions));
    const bytes = new Uint8Array(save.length + metadata.length);
    bytes.set(save);
    bytes.set(metadata, save.length);
    return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
}

function sameBytes(a, b) {
    return a === b || (a && b && a.length === b.length && a.every((byte, i) => byte === b[i]));
}

function memoryBackup({ previous, merged }) {
    const size = previous?.length ?? 0;
    const bytes = new Uint8Array(4 + size + merged.length);
    new DataView(bytes.buffer).setInt32(0, previous ? size : -1);
    if (previous) bytes.set(previous, 4);
    bytes.set(merged, 4 + size);
    return bytes;
}

function readRecovery(game, current, context) {
    if (!game.FS.analyzePath(recoveryPath).exists) return;
    const backup = game.FS.readFile(recoveryPath);
    const size = new DataView(backup.buffer, backup.byteOffset, backup.byteLength).getInt32(0);
    if (size < -1 || 4 + Math.max(0, size) >= backup.length) throw new Error("Invalid recovery file.");
    const before = size < 0 ? undefined : backup.subarray(4, 4 + size);
    const after = backup.subarray(4 + Math.max(0, size));
    if (sameBytes(current, after)) {
        context.canRecover = true;
        context.wasEmpty = !before?.length;
        return { backup, previous: current, merged: before?.slice() };
    }
    if (before?.length) context.previousMemory = new File([before], "lore.txt", { type: "text/plain" });
}

async function importSaveFile(game, path, { data, savedAt, memory, artifacts }) {
    const db = await new Promise((resolve, reject) => {
        game.IDBFS.getDB(profileDirectory, (error, database) => {
            if (error) reject(error);
            else resolve(database);
        });
    });
    const lorePath = game.userDirectory + "/lore.txt";
    const directories = new Map();
    for (const file of [data && path, memory && lorePath, artifacts?.path].filter(Boolean)) {
        for (let directory = file.slice(0, file.lastIndexOf("/")); directory.length >= profileDirectory.length;
            directory = directory.slice(0, directory.lastIndexOf("/"))) {
            const stat = game.FS.stat(directory);
            directories.set(directory, { timestamp: stat.mtime, mode: stat.mode });
        }
    }
    await new Promise((resolve, reject) => {
        const transaction = db.transaction(game.IDBFS.DB_STORE_NAME, "readwrite");
        transaction.oncomplete = resolve;
        transaction.onabort = () => reject(transaction.error || new Error("Import transaction aborted."));
        try {
            const store = transaction.objectStore(game.IDBFS.DB_STORE_NAME);
            for (const [directory, entry] of directories) store.put(entry, directory);
            if (data) {
                const slot = path.split("/").pop();
                store.delete(characterIdPath(slot));
                store.delete(ammoPath(slot));
                store.add({ timestamp: savedAt, mode: 0o100666, contents: data }, path);
            }
            if (artifacts) {
                const current = store.get(artifacts.path);
                current.onsuccess = () => {
                    if (!sameBytes(current.result?.contents, artifacts.local)) {
                        transaction.abort();
                        reject(new Error("Random artifacts changed. Choose the file again."));
                    } else if (artifacts.bytes && !artifacts.local) {
                        store.add({ timestamp: new Date(), mode: 0o100666, contents: artifacts.bytes }, artifacts.path);
                    }
                };
            }
            if (memory) {
                if (memory.backup) {
                    const snapshot = store.get(recoveryPath);
                    snapshot.onsuccess = () => {
                        if (!sameBytes(snapshot.result?.contents, memory.backup)) {
                            transaction.abort();
                            reject(new Error("Recovery data changed. Reopen Characters."));
                        }
                    };
                }
                const current = store.get(lorePath);
                current.onsuccess = () => {
                    if (!sameBytes(current.result?.contents, memory.previous)) {
                        transaction.abort();
                        reject(new Error("Monster memory changed. Choose the file again."));
                        return;
                    }
                    const entry = { timestamp: new Date(), mode: 0o100666 };
                    if (memory.backup) store.delete(recoveryPath);
                    else store.put({ ...entry, contents: memoryBackup(memory) }, recoveryPath);
                    if (memory.merged) store.put({ ...entry, contents: memory.merged }, lorePath);
                    else store.delete(lorePath);
                };
            }
        } catch (error) {
            transaction.abort();
            reject(error);
        }
    });
}

async function play(afterRun) {
    let world;
    let newCharacter = false;
    let characterId;
    let fileDownloadError;
    let pendingAction;
    let retryingCheckpoint = false;
    let lastError;
    let exitCode;
    let finish;
    const exited = new Promise((resolve) => {
        finish = resolve;
    });
    function listenForAction() {
        return new Promise((resolve) => { waiting.wake = resolve; });
    }
    function retryCheckpoint() {
        if (retryingCheckpoint) return;
        retryingCheckpoint = true;
        clearTimeout(waiting.retryTimer);
        const { wake } = waiting;
        // Keep accepting replies to this same request while the checkpoint is written.
        pendingAction = listenForAction();
        wake("retry-checkpoint");
    }
    function readShortcutChoices(first) {
        game.shortcutChoices = [];
        game._web_shortcut_choices(first);
        const rows = game.shortcutChoices;
        game.shortcutChoices = undefined;
        return rows;
    }
    function readMonsterRecall({ x, y }) {
        if (retryingCheckpoint) return;
        game._web_monster_recall(waiting.request, x, y);
        return takeDetail();
    }
    function readListDetails(row) {
        game._web_list_details(row.race, row.object);
        return takeDetail();
    }
    function takeDetail() {
        const detail = game.listDetail;
        game.listDetail = undefined;
        return detail;
    }
    const game = await createAngband({
        monsterListPinned: () => monsterListPinned,
        skipSplash: !!afterRun,
        preferredSaveSlot,
        sendFrame(frame) {
            const buffers = [frame.codepoints.buffer, frame.attributes.buffer, frame.palette.buffer];
            if (frame.terrainAttributes) {
                buffers.push(frame.terrainCodepoints.buffer, frame.terrainAttributes.buffer);
            }
            self.postMessage({ type: "frame", ...frame }, buffers);
        },
        sendWorld(state) {
            world = state;
        },
        sendMessageRecall(recall, entries) {
            self.postMessage({ type: "message-recall", recall, entries });
        },
        takeInput() {
            return input.shift();
        },
        setCommandState(text, exploring, running, pathfinding, journal) {
            if (runningRequest !== undefined && (!commandState || world || journal || text !== commandState.text ||
                exploring !== commandState.exploring || running !== commandState.running ||
                pathfinding !== commandState.pathfinding)) {
                commandState = { text, exploring, running, pathfinding };
                self.postMessage({ type: "command-state", ...commandState, request: runningRequest, world, journal });
            }
            world = undefined;
        },
        takeInterrupt(exploring) {
            const pending = interruptPending || (exploring && backgroundSavePending);
            interruptPending = false;
            return pending;
        },
        requestInput(mode, region, playing, context, menu, retry) {
            interruptPending = false;
            runningRequest = undefined;
            commandState = undefined;
            if (menu?.birth || mode === "birth-review") newCharacter = true;
            if (!playing) backgroundSavePending = false;
            if (mode === "command" && backgroundSavePending && !retry) {
                backgroundSavePending = false;
                world = undefined;
                pendingAction = "background-save";
                return;
            }
            let recovery;
            if (mode === "save-slots") {
                try {
                    const { data, savedAt } = readMemory(game);
                    if (data?.length) context.memory = new File([data], "lore.txt", { type: "text/plain", lastModified: savedAt });
                    recovery = readRecovery(game, data, context);
                } catch {
                    context.memoryError = true;
                }
            }
            waiting = { request: ++request, mode, region, playing, context, menu, game, recovery, readListDetails, readShortcutChoices,
                quickActions: world?.quickActions, monsterCell: world?.monsterHealth?.cell, readMonsterRecall };
            pendingAction = listenForAction();
            const data = context.resultsFile?.data;
            if (fileDownloadError) {
                context.prompt = fileDownloadError;
                fileDownloadError = undefined;
            }
            self.postMessage({ type: "waiting", request, mode, region, playing, world, context, menu },
                data ? [data.buffer] : []);
            world = undefined;
            return request;
        },
        waitForInput(retry) {
            retryingCheckpoint = false;
            const action = pendingAction;
            if (waiting) {
                waiting.retryCheckpoint = retry ? retryCheckpoint : undefined;
                if (retry) {
                    waiting.retryTimer = setTimeout(retryCheckpoint, 15_000);
                    if (backgroundSavePending) {
                        backgroundSavePending = false;
                        retryCheckpoint();
                    }
                }
            }
            return action;
        },
        flushInput() {
            input.length = 0;
        },
        readResultsFile(path) {
            try {
                return game.FS.readFile(path);
            } catch (error) {
                console.error(error);
                return undefined;
            }
        },
        downloadFile(path, filename, error) {
            const data = path ? game.readResultsFile(path) : undefined;
            if (data?.length) self.postMessage({ type: "file-download", filename, data }, [data.buffer]);
            else fileDownloadError = error;
        },
        async deleteSaveFile(path, panic) {
            const fs = game.FS;
            const paths = panic ? [path, panic] : [path];
            const slot = path.split("/").pop();
            for (const file of [characterIdPath(slot), ammoPath(slot)]) {
                if (fs.analyzePath(file).exists) paths.push(file);
            }
            try {
                const keys = paths.map((file) => {
                    const entry = fs.analyzePath(file, true);
                    if (!entry.exists || !entry.path.startsWith(profileDirectory + "/") ||
                        !fs.isFile(entry.object.mode)) {
                        throw new Error("The selected save is not a regular profile file.");
                    }
                    return entry.path;
                });
                await deleteProfileFiles(game.IDBFS, keys);
            } catch (error) {
                console.error(error);
                deleteSaveError("Could not delete the selected save.");
                return 0;
            }
            try {
                for (const file of paths) fs.unlink(file);
            } catch (error) {
                console.error(error);
                self.postMessage({ type: "error", message: "The save was deleted. Reopen the save slots." });
                return 0;
            }
            self.postMessage({ type: "save-deleted", slot: path.split("/").pop() });
            return 1;
        },
        async transferSaveFile(transfer, path, userDirectory) {
            const fs = game.FS;
            try {
                if (transfer.type === "export-save") {
                    const data = fs.readFile(path);
                    const savedAt = fs.stat(path).mtime;
                    const result = await validateImport(data, userDirectory);
                    const filename = saveFilename(result.character, savedAt);
                    const original = new File([data], filename, { type: "application/octet-stream", lastModified: savedAt });
                    let zip, privateZip, warning, hasArtifacts = false;
                    try {
                        const artifacts = await checkArtifacts(game, result);
                        const entries = [["save/" + filename, data]];
                        if (artifacts?.bytes) {
                            entries.push([artifacts.relative, artifacts.bytes]);
                            hasArtifacts = true;
                        } else if (artifacts) {
                            warning = "No archived set. Angband will regenerate random artifacts from the save.";
                        }
                        const lore = readMemory(game).data;
                        if (lore?.length) {
                            if (lore.length > 4 * 1024 * 1024) throw new Error();
                            if (hasArtifacts) privateZip = transferZip(filename, savedAt, entries);
                            entries.push(["lore.txt", lore]);
                        }
                        if (entries.length > 1) zip = transferZip(filename, savedAt, entries);
                    } catch (error) {
                        warning = (error.message === incompatibleArtifacts ? incompatibleArtifacts : "Could not prepare the ZIP.") +
                            " Only the original save is available.";
                    }
                    self.postMessage({ type: "save-exported", original, zip, privateZip, hasArtifacts, warning });
                    return 0;
                }
                const { data } = transfer.prepared;
                if (data && fs.analyzePath(path).exists) throw new Error("The save slot is already in use. Try again.");
                try {
                    await importSaveFile(game, path, transfer.prepared);
                } catch (error) {
                    console.error(error);
                    if (error?.name === "Error") throw error;
                    throw new Error("Could not import. Check the available browser storage and try again.");
                }
                if (data) preferredSaveSlot = path.split("/").pop();
                self.postMessage({ type: "save-imported", recovered: transfer.recover,
                    merged: !!transfer.prepared.memory, slot: data ? preferredSaveSlot : undefined });
                return 1;
            } catch (error) {
                console.error(error);
                self.postMessage({ type: "save-transfer-error", message: error.message || "Could not transfer the save." });
                return 0;
            }
        },
        async readAmmoDefaults(slot, path, count) {
            const file = ammoPath(slot);
            try {
                if (!game.FS.analyzePath(file).exists) return Array(count).fill(0);
                const { positions, digest } = JSON.parse(game.FS.readFile(file, { encoding: "utf8" }));
                if (Array.isArray(positions) && positions.length === count &&
                    positions.every(n => Number.isInteger(n) && n >= -1 && n <= 0x7fffffff) &&
                    sameBytes(await ammoDigest(game.FS, path, positions), digest)) return positions;
            } catch (error) {
                console.error(error);
            }
            return Array(count).fill(-1);
        },
        async persistProfile(saved, outcome, automatic, loreSaved, quitting) {
            let ok = false;
            if (saved) {
                if (!retryingCheckpoint) self.postMessage({ type: "saving", outcome, automatic });
                if (!outcome && !characterId) {
                    const path = characterIdPath(game.saveSlot);
                    try {
                        if (!newCharacter && game.FS.analyzePath(path).exists) {
                            characterId = game.FS.readFile(path, { encoding: "utf8" });
                        }
                        if (!characterId) {
                            const id = crypto.randomUUID();
                            game.FS.writeFile(path, id);
                            characterId = id;
                        }
                    } catch (error) {
                        console.error(error);
                    }
                }
                try {
                    const file = ammoPath(game.saveSlot);
                    const positions = game.ammoPositions;
                    if (positions.some(Boolean)) {
                        const digest = await ammoDigest(game.FS, game.savePath, positions);
                        game.FS.writeFile(file, JSON.stringify({ positions, digest }));
                    } else if (game.FS.analyzePath(file).exists) {
                        game.FS.unlink(file);
                    }
                    ok = await game.syncProfile();
                } catch (error) {
                    console.error(error);
                }
                if (ok) {
                    backgroundSavePending = false;
                    if (!outcome) preferredSaveSlot = game.saveSlot;
                }
            }
            self.postMessage({ type: "saved", ok, outcome, automatic, quitting, loreSaved: ok && loreSaved, slot: game.saveSlot,
                characterId: ok ? characterId : undefined });
            return ok;
        },
        async syncProfile() {
            try {
                await syncProfile(game.FS, false);
                return true;
            } catch (error) {
                console.error(error);
                return false;
            }
        },
        printErr(message) {
            lastError = message;
            console.error(message);
        },
        onExit(code) {
            exitCode = code;
            readMessageRecall = undefined;
            clearTimeout(waiting?.retryTimer);
            waiting = undefined;
            finish({ type: "exit", code, message: lastError, afterRun: game.afterRun });
        },
    });
    readMessageRecall = game._web_message_recall;

    try {
        game.FS.mkdir(profileDirectory);
        game.FS.mount(game.IDBFS, {}, profileDirectory);
        await syncProfile(game.FS, true);
    } catch (error) {
        console.error(error);
        throw new Error("Could not open the Angband profile.");
    }
    game.callMain([afterRun === "new-game" ? "-n" : "-c", "-uPLAYER"]);
    void game.Asyncify.whenDone().catch((error) => {
        if (error?.name === "ExitStatus" && error.status === exitCode) return;
        console.error(error);
        finish({ type: "exit", code: 1, message: error.message || "Angband stopped unexpectedly." });
    });
    return exited;
}

try {
    if (!navigator.locks) {
        throw new Error("The Angband profile requires a browser with Web Locks and an HTTPS or localhost address.");
    }
    const result = await navigator.locks.request(profileDirectory, { ifAvailable: true }, async (lock) => {
        if (!lock) throw new Error("The Angband profile is open in another tab.");
        let exit = await play();
        while (exit.code === 0 && exit.afterRun) {
            self.postMessage({ type: "restarting" });
            exit = await play(exit.afterRun);
        }
        return exit;
    });
    self.postMessage(result);
} catch (error) {
    self.postMessage({ type: "error", message: error.message || String(error) });
}

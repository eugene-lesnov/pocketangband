import { gameTextColor, renderDescription, renderFrame, styleGlyph, textColors } from "./frame-renderer.js";
import { ExploreCamera, avoidMapControls } from "./explore-camera.js";
import { renderInscriptionHelp } from "./inscriptions.js";
import { applyOfflineUpdate, checkOfflineUpdate, offlineController, prepareOffline } from "./offline.js";
import { graphicsModes, loadTiles, styleTerminalTile, tileAt } from "./tiles.js";

const main = document.querySelector("main");
const launch = document.querySelector("#launch");
const status = document.querySelector("#status");
const progress = document.querySelector("#download-progress");
const retry = document.querySelector("#retry");
const updateApp = document.querySelector("#update-app");
const updateStatus = document.querySelector("#update-status");
const saveErrorDialog = document.querySelector("#save-error-dialog");
const saveStatus = document.querySelector("#save-status");
const deleteSaveDialog = document.querySelector("#delete-save-dialog");
const deleteSaveLabel = document.querySelector("#delete-save-label");
const confirmDeleteSave = document.querySelector("#confirm-delete-save");
const deleteSaveIcon = document.querySelector("#delete-save-icon");
const deleteSaveStatus = document.querySelector("#delete-save-status");
const deleteSaveError = document.querySelector("#delete-save-error");
const transferStatus = document.querySelector("#save-transfer-status");
const recoveryDialog = document.querySelector("#recover-memory-dialog");
const importSaveDialog = document.querySelector("#import-save-dialog");
const importSaveForm = document.querySelector("#import-save-form");
const importSaveFile = document.querySelector("#import-save-file");
const chooseImportSave = document.querySelector("#choose-import-save");
const importLoreFile = document.querySelector("#import-lore-file");
const importMemoryActions = document.querySelector("#import-memory-actions");
const attachMemory = document.querySelector("#attach-memory");
const removeMemory = document.querySelector("#remove-memory");
const importSaveFilename = document.querySelector("#import-save-filename");
const importSaveStatus = document.querySelector("#import-save-status");
const cancelImportSave = document.querySelector("#cancel-import-save");
const confirmImportSave = document.querySelector("#confirm-import-save");
const exportSaveDialog = document.querySelector("#export-save-dialog");
const exportSaveStatus = document.querySelector("#export-save-status");
const exportSaveIcon = document.querySelector("#export-save-icon");
const includeMemory = document.querySelector("#include-memory");
const exportFormat = document.querySelector("#export-format");
const exportContents = document.querySelector("#export-contents");
const desktopTransfer = document.querySelector("#desktop-transfer");
const exportSaveFilename = document.querySelector("#export-save-filename");
const confirmExportSave = document.querySelector("#confirm-export-save");
const viewTitle = document.querySelector("#view-title");
const viewBar = viewTitle.parentElement;
const monsterSort = document.querySelector("#monster-sort");
const zoom = document.querySelector("#zoom");
const zoomOut = document.querySelector("#zoom-out");
const zoomIn = document.querySelector("#zoom-in");
const hud = document.querySelector("#hud");
const vitals = document.querySelector("#vitals");
const hudCharacter = document.querySelector("#hud-character");
const mapEffects = document.querySelector("#map-effects");
const vitalValues = document.querySelector("#hud-vitals");
const hudCharacterLevel = document.querySelector("#hud-character-level");
const effectPreview = document.querySelector("#effect-preview");
const effectMore = document.querySelector("#effect-more");
const hudTraps = document.querySelector("#hud-traps");
const hudCell = document.querySelector("#hud-cell");
const hudCellLight = document.querySelector("#hud-cell-light");
const characterPanel = document.querySelector("#character-panel");
const hudDetails = document.querySelector("#hud-details");
const hudTabs = document.querySelector("#hud-tabs");
const effectsTab = hudTabs.querySelector('[aria-controls="effect-lists"]');
const effectLists = document.querySelector("#effect-lists");
const depth = document.querySelector("#depth");
const levelFeeling = document.querySelector("#level-feeling");
const feelingDanger = document.querySelector("#feeling-danger");
const feelingTreasure = document.querySelector("#feeling-treasure");
const hp = document.querySelector("#hp");
const hpValue = document.querySelector("#hp-value");
const hpDamage = document.querySelector("#hp-damage");
const sp = document.querySelector("#sp");
const spValue = document.querySelector("#sp-value");
const acValue = document.querySelector("#ac-value");
const speed = document.querySelector("#speed");
const monsterHealth = document.querySelector("#monster-health");
const monsterName = document.querySelector("#monster-name");
const monsterBar = monsterHealth.querySelector(".monster-health-bar");
const monsterSegments = Array.from({ length: 10 }, () => document.createElement("span"));
monsterBar.append(...monsterSegments);
const monsterDialog = document.querySelector("#monster-dialog");
const monsterHeading = document.querySelector("#monster-heading");
const monsterTitle = document.querySelector("#monster-title");
const monsterDescription = document.querySelector("#monster-description");
const monsterScrollThumb = document.querySelector("#monster-scroll-thumb");
const expandMonster = document.querySelector("#expand-monster");
const monsterClose = document.querySelector("#monster-close");
const characterScreen = document.querySelector("#character-screen");
const characterName = document.querySelector("#character-name");
const characterNameEdit = document.querySelector("#character-name-edit");
const characterNameEditor = document.querySelector("#character-name-editor");
const characterNameFields = document.querySelector("#character-name-fields");
const characterNameValue = document.querySelector("#character-name-value");
const characterDump = document.querySelector("#character-dump");
const characterClass = document.querySelector("#character-class");
const characterAttributes = document.querySelector("#character-attributes");
const birthStartOver = document.querySelector("#birth-start-over");
const birthReroll = document.querySelector("#birth-reroll");
const characterCombat = document.querySelector("#character-combat");
const defenseList = document.querySelector("#defense-list");
const defenseToggle = document.querySelector("#defense-toggle");
const characterProgress = document.querySelector("#character-progress");
const journal = document.querySelector("#journal");
const mapOverlay = document.querySelector("#map-overlay");
const mapDanger = document.querySelector("#map-danger");
const hasIndicatorGutter = CSS.supports("overflow-clip-margin", "3px");
const messageRow = document.querySelector("#message-row");
const messageRecall = document.querySelector("#message-recall");
const messages = document.querySelector("#messages");
const knowledgeSearch = document.querySelector("#knowledge-search");
const knowledgeClear = document.querySelector("#knowledge-clear");
const characterTabs = document.querySelector("#character-tabs");
let showingScores = false;
let slotsScroll = 0;
let scoresScroll = 0;
const knowledgeSearchToggle = document.querySelector("#knowledge-search-toggle");
let knowledgeScroll = 0;
let knowledgeStores = false;
const knowledgePageSize = 60;
const knowledgeLimits = new Map();
const messageSearchToggle = document.querySelector("#message-search-toggle");
const messageSearch = document.querySelector("#message-search");
const messageSearchStatus = document.querySelector("#message-search-status");
const messagePause = document.querySelector("#message-pause");
const pausedRecall = document.querySelector("#paused-recall");
const pausedText = document.querySelector("#paused-text");
const continueMessage = document.querySelector("#continue-message");
let pausedEntries;
let pausedControls = [];
const directionPad = document.querySelector("#direction-pad");
const directionButtons = [...directionPad.querySelectorAll("button")];
const directionCenter = document.querySelector("#direction-center");
const centerDot = document.querySelector("#center-dot");
const centerCaption = document.querySelector("#center-caption");
const terminalKeys = document.querySelector("#terminal-keys");
const cancelKey = document.querySelector("#cancel-key");
const editHistory = document.querySelector("#edit-history");
const confirmKey = document.querySelector("#confirm-key");
const shortcutDetails = document.querySelector("#shortcut-details");
const pinShortcut = document.querySelector("#pin-shortcut");
const assignShortcut = document.querySelector("#assign-shortcut");
const playKeys = document.querySelector("#play-keys");
const padActions = document.querySelector("#pad-actions");
const quickActionKeys = document.querySelector("#quick-actions");
const pinnedShortcuts = document.querySelector("#pinned-shortcuts");
const openShortcuts = document.querySelector("#open-shortcuts");
const shortcutSheet = document.querySelector("#shortcut-sheet");
const shortcutBackdrop = document.querySelector("#shortcut-backdrop");
const commandSearchToggle = knowledgeSearchToggle.cloneNode(true);
commandSearchToggle.id = "command-search-toggle";
commandSearchToggle.setAttribute("aria-controls", "command-search");
const commandSearch = knowledgeSearch.cloneNode();
commandSearch.id = "command-search";
commandSearch.placeholder = "Search commands";
commandSearch.setAttribute("aria-label", commandSearch.placeholder);
const shortcutHeader = document.querySelector("#shortcut-header");
const shortcutTitle = document.querySelector("#shortcut-title");
const shortcutFeedback = document.querySelector("#shortcut-feedback");
const shortcutActions = document.querySelector("#shortcut-actions");
const addShortcut = document.querySelector("#add-shortcut");
const heroActions = document.querySelector("#hero-actions");
const lookAction = document.querySelector("#look-action");
const standStillAction = document.querySelector("#stand-still-action");
const useAction = document.querySelector("#use-action");
const packAction = document.querySelector("#pack-action");
const monsterCommands = document.querySelector("#monster-commands");
const repeatAction = document.querySelector("#repeat-action");
const controlRow = document.querySelector(".game-controls-row");
let addShortcutParent;
let showingPins = false;
let shortcutPreview;
let shortcutNotice;
let shortcutNoticeTimer;
let shortcutSerials = new WeakMap();
const mapCellActions = document.querySelector("#map-cell-actions");
const mapActionButtons = document.querySelector("#map-action-buttons");
const mapActionFooter = document.querySelector("#map-action-footer");
const closeMapCellActions = document.querySelector("#close-map-cell-actions");
const mapActionDescription = document.querySelector("#map-action-description");
const openMapLists = document.querySelector("#open-map-lists");
const mapLists = document.querySelector("#map-lists");
const mapInfoActions = document.querySelector("#map-info-actions");
const mapListActions = document.querySelector("#map-list-actions");
const infoCharacter = document.querySelector("#info-character");
const infoMessages = document.querySelector("#info-messages");
const mapKeyboardToggle = document.querySelector("#map-keyboard-toggle");
const openMenu = document.querySelector("#open-menu");
const discoveryArrow = document.querySelector("#discovery-arrow");
const mapSwipeIndicator = document.querySelector("#map-swipe");
const mapSwipeCell = document.querySelector("#map-swipe-cell");
const mapSwipeRay = document.querySelector("#map-swipe-ray");
const mapSwipeLabel = document.querySelector("#map-swipe-label");
const mapSwipeHint = document.querySelector("#map-swipe-hint");
const mapSwipeOrigin = document.querySelector("#map-swipe-origin");
const exploreCamera = new ExploreCamera(discoveryArrow,
    [zoom, mapKeyboardToggle, openMenu, openMapLists], draw);
const stopAction = document.querySelector("#stop-action");
const exploreAction = document.querySelector("#explore-action");
const nearest = document.querySelector("#nearest");
const aimMode = document.querySelector("#aim-mode");
const targetMode = document.querySelector("#target-mode");
const targetControls = document.querySelector("#target-controls");
const targetInfo = document.querySelector("#target-info");
const targetNavigation = document.querySelector("#target-navigation");
const targetTitle = document.querySelector("#target-title");
const targetPrepared = document.querySelector("#target-prepared");
const targetDescription = document.querySelector("#target-description");
const targetPad = document.querySelector("#target-pad");
const targetFooter = document.querySelector("#target-footer");
const cancelTarget = document.querySelector("#cancel-target");
const targetHere = document.querySelector("#target-here");
const previousTarget = document.querySelector("#previous-target");
const nextTarget = document.querySelector("#next-target");
const confirmTarget = document.querySelector("#confirm-target");
const targetInspect = document.querySelector("#target-inspect");
const lookCenter = document.querySelector("#look-center");
const lookWalkTo = document.querySelector("#look-walk-to");
const inputPrompt = document.querySelector("#input-prompt");
const commandPrompt = document.querySelector("#command-prompt");
const pickerPrompt = document.querySelector("#picker-prompt");
const pickerWarning = document.querySelector("#picker-warning");
const journalDialog = document.querySelector("#journal-dialog");
const journalDialogTitle = document.querySelector("#journal-dialog-title");
const expandJournal = document.querySelector("#expand-journal");
const collapseEffects = document.querySelector("#collapse-effects");
const recentMessages = document.querySelector("#recent-messages");
const journalScrollThumb = document.querySelector("#journal-scroll-thumb");
const messageDialog = document.querySelector("#message-dialog");
const hudPlaceholder = document.createElement("div");
const messageDialogTitle = document.querySelector("#message-dialog-title");
const messageDialogClose = messageDialog.querySelector("form button");
const nameScreen = document.querySelector("#name-screen");
const nameFields = document.querySelector("#name-fields");
const nameValue = document.querySelector("#name-value");
const namePrompt = document.querySelector("#name-prompt");
const textScreen = document.querySelector("#text-screen");
const textFields = document.querySelector("#text-fields");
const textValue = document.querySelector("#text-value");
const textHistoryValue = document.querySelector("#text-history-value");
const textPrompt = document.querySelector("#text-prompt");
const textTitle = document.querySelector("#text-title");
const textIntro = document.querySelector("#text-intro");
const inscriptionHelp = document.querySelector("#inscription-help");
const confirmText = document.querySelector("#confirm-text");
const editValue = document.querySelector("#edit-value");
const tradeQuantityLabel = document.querySelector("#trade-quantity-label");
const tradeSummary = document.querySelector("#trade-summary");
const tradeDetails = document.querySelector("#trade-details");
const detailsScreen = document.querySelector("#details-screen");
const unavailableScreen = document.querySelector("#unavailable-screen");
const helpScreen = document.querySelector("#help-screen");
const helpIndex = document.querySelector("#help-index");
const helpContent = document.querySelector("#help-content");
const helpButtons = [...helpIndex.querySelectorAll("button")];
const visibleListScreen = document.querySelector("#visible-list-screen");
const inspectionPanel = document.querySelector("#inspection-panel");
const inspectionTitle = document.querySelector("#inspection-title");
const inspectionToggle = document.querySelector("#inspection-toggle");
const listDetailsScreen = document.querySelector("#list-details-screen");
const splashScreen = document.querySelector("#splash-screen");
const angbandVersion = document.querySelector("#angband-version");
const victoryScreen = document.querySelector("#victory-screen");
const victoryName = document.querySelector("#victory-name");
const victoryClass = document.querySelector("#victory-class");
const outcomeSummary = document.querySelector("#outcome-summary");
const outcomeName = document.querySelector("#outcome-name");
const outcomeClass = document.querySelector("#outcome-class");
const outcomeCause = document.querySelector("#outcome-cause");
const outcomeStats = document.querySelector("#outcome-stats");
const outcomeDate = document.querySelector("#outcome-date");
const outcomeActions = document.querySelector("#outcome-actions");
const resultsList = document.querySelector("#results-list");
const resultsFile = document.querySelector("#results-file");
const resultsFileStatus = document.querySelector("#results-file-status");
const downloadResult = document.querySelector("#download-result");

function createMenuList(screenId, descriptionId) {
    const screen = document.getElementById(screenId);
    screen.append(document.querySelector("#menu-list-template").content.cloneNode(true));
    return {
        screen, scrollArea: screen, description: document.getElementById(descriptionId),
        summary: screen.querySelector(".menu-summary"), sections: screen.querySelector(".menu-sections"),
        items: screen.querySelector(".menu-items"), rows: screen.querySelector(".menu-rows"),
        empty: screen.querySelector(".menu-empty"),
    };
}

const pageList = createMenuList("menu-screen", "menu-description");
pageList.rows.id = "menu-choices";
const pickerList = createMenuList("picker-list", "picker-description");
let activeList = pageList;
let lastMenuScrollSize;
const menuActions = document.querySelector("#menu-actions");
const equipmentPositions = new Map();
let comparisonPosition;
const optionSaveStatus = document.querySelector("#option-save-status");
const picker = document.querySelector("#picker");
const pickerHeading = document.querySelector("#picker-heading");
const pickerListShadow = document.querySelector("#picker-list-shadow");
const pickerDescriptionShadow = document.querySelector("#picker-description-shadow");
const controls = picker.parentElement;
const swipeActions = document.querySelector("#swipe-actions");
const swipeActionParents = new Map([terminalKeys, targetFooter, continueMessage]
    .map(element => [element, element.parentElement]));
const mainView = viewTitle.closest(".view");
const pickerToggle = document.querySelector("#picker-toggle");
const birthPreview = document.querySelector("#birth-preview");
const birthCard = document.querySelector("#birth-card");
const birthCardBody = document.querySelector(".birth-card-body");
const birthChoice = document.querySelector("#birth-choice");
const birthDescription = document.querySelector("#birth-description");
const birthRaceDescription = document.querySelector("#birth-race-description");
const birthAdjustments = document.querySelector("#birth-adjustments");
const birthVitals = document.querySelector("#birth-vitals");
const birthAbilities = document.querySelector("#birth-abilities");
const birthSkills = document.querySelector("#birth-skills > div");
const statMethodCharacter = document.querySelector("#stat-method-character");
const birthDescriptions = new Map([
    ["Human", "Humans have no racial adjustments to their stats and gain levels quickly."],
    ["Half-Elf", "Half-Elves are quick and skilled at archery and magic. Their dexterity cannot be drained."],
    ["Elf", "Elves excel at magic and searching. They resist bright light and their dexterity cannot be drained."],
    ["Hobbit", "Hobbits are stealthy and accurate with shots and throws. They can identify mushrooms on sight."],
    ["Gnome", "Gnomes identify wands and staves on sight and use them well. They are immune to paralysis."],
    ["Dwarf", "Dwarves are tough fighters and miners who can sense buried treasure. They are immune to blindness."],
    ["Half-Orc", "Half-Orcs are hardy fighters with little talent for stealth or magic. They resist darkness."],
    ["Half-Troll", "Half-Trolls have great strength and many hit points. They regenerate quickly and need extra food."],
    ["Dunadan", "Dunedain of the West have especially high constitution, which cannot be drained."],
    ["High-Elf", "High-Elves see invisible creatures and resist bright light. They need more experience to gain levels."],
    ["Kobold", "Kobolds are nimble underground dwellers with excellent infravision and resistance to poison."],
    ["Warrior", "Warriors strike more blows in melee than any other class. They excel with missile weapons and learn no spells."],
    ["Mage", "Mages rely on spells and magical devices to attack and escape. Intelligence is their primary stat."],
    ["Druid", "Druids use nature magic to shape their surroundings and take the forms of creatures. They rely on wisdom."],
    ["Priest", "Priests rely on wisdom and receive their prayers from a deity. They fight well with blessed or hafted weapons."],
    ["Necromancer", "Necromancers thrive in darkness and command spirits. Their powerful spells can also harm the caster."],
    ["Paladin", "Paladins combine strong melee fighting with priestly prayers. Strength and wisdom are their primary stats."],
    ["Rogue", "Rogues use stealth to strike first or steal from monsters. They excel at picking locks and disarming traps."],
    ["Ranger", "Rangers excel with bows and use spells of survival and forest craft. They are skilled at stealth and searching."],
    ["Blackguard", "Blackguards favour heavy weapons and shields, and learn destructive spells. They rely on strength and intelligence."],
]);
const birthStatsScreen = document.querySelector("#birth-stats");
const birthForm = document.querySelector("#birth-form");
const birthFields = document.querySelector("#birth-fields");
const birthNameValue = document.querySelector("#birth-name-value");
let birthNameSource;
let randomBirthNamePending = false;
const birthIdentity = document.querySelector("#birth-identity");
const birthRollVitals = document.querySelector("#birth-roll-vitals");
const birthPoints = document.querySelector("#birth-points");
const birthStatFields = document.querySelector("#birth-stat-fields");
const birthStatTable = birthStatFields.querySelector("table");
const birthStatRows = birthStatTable.tBodies[0];
const characterStatTable = birthStatTable.cloneNode(true);
const statHeaders = characterStatTable.tHead.rows[0].cells;
statHeaders[2].textContent = "Race";
statHeaders[3].textContent = "Class";
statHeaders[4].textContent = "Equip";
const currentStatHeader = characterStatTable.querySelector(".birth-cost");
currentStatHeader.className = "stat-current";
currentStatHeader.textContent = "Current";
currentStatHeader.setAttribute("aria-label", "Current stat");
characterAttributes.append(characterStatTable);
const hudStatTable = characterStatTable.cloneNode(true);
document.querySelector("#hud-stats").prepend(hudStatTable);
const birthRollActions = document.querySelector("#birth-roll-actions");
const previousRoll = document.querySelector("#previous-roll");
const birthHistoryValue = document.querySelector("#birth-history-value");
let birthHistoryEdited = false;
const actionsScreen = document.querySelector("#actions-screen");
const menuBackdrop = document.querySelector("#menu-backdrop");
const menuIcons = document.querySelector("#menu-icons").content;
function menuIcon(name) {
    return menuIcons.querySelector(`[data-icon="${name}"]`).cloneNode(true);
}
const layoutByMapButtonSide = { left: "Right-handed", right: "Left-handed" };
const themeNames = { system: "System", light: "Light", dark: "Dark" };
const dangerIndicatorNames = { off: "Off", critical: "Critical only", all: "All warnings" };
window.addEventListener("atlas-theme-change", () => {
    const light = document.documentElement.dataset.theme === "light";
    const theme = actionsScreen.querySelector('[data-panel="theme"]');
    if (theme) {
        theme.querySelector(".setting-value").textContent = themeNames[atlasTheme.choice];
        theme.querySelector("svg").replaceWith(menuIcon(light ? "sun" : "moon"));
    }
    for (const button of actionsScreen.querySelectorAll("[data-theme]")) {
        button.setAttribute("aria-pressed", String(button.dataset.theme === atlasTheme.choice));
    }
});
const tilesStatus = document.createElement("p");
tilesStatus.id = "tiles-status";
tilesStatus.setAttribute("role", "status");
const quantity = document.querySelector("#quantity");
const optionDigits = document.querySelector("#option-digits");
const rest = document.querySelector("#rest");
const keyboard = document.querySelector("#keyboard");
const keyboardUtilities = document.querySelector("#keyboard-utilities");
const storeMore = document.querySelector("#store-more");
const storeCommands = document.querySelector("#store-commands");
const keyboardIcon = mapKeyboardToggle.querySelector(".keyboard-icon");
const specialKeys = new Map([
    ["Enter", 13], ["Backspace", 8], ["Escape", 27], ["Save", 19], ["SaveAndQuit", 24], ["Tab", 9], ["Ctrl+I", 9],
    ["ArrowDown", 0x80], ["ArrowLeft", 0x81], ["ArrowRight", 0x82], ["ArrowUp", 0x83],
    ["Ctrl+A", 1], ["Ctrl+D", 4], ["Ctrl+P", 16], ["CtrlT", 20], ["Ctrl+V", 22],
]);
const useCommand = ["U", "Use an item", "X", "Use"];
const repeatCommand = ["n", "Repeat previous command", "Ctrl+V"];
const spellCommands = {
    look: ["l", "Look around", "x", "Look"],
    browse: ["b", "Browse a book", "P"],
    study: ["G", "Gain new spells"],
    cast: ["m", "Cast a spell", null, "Cast"],
};
const monsterCommandsList = [["d", "Drop an item", null, "Drop"], ["m", "Cast a monster spell", null, "Magic"],
    ["r", "Release the monster", null, "Release"]];
const fireNearestCommand = ["h", "Fire at nearest target", "Ctrl+I", "Fire nearest"];
const fireCommand = ["f", "Fire your missile weapon", "t", "Fire"];
const throwCommand = ["v", "Throw an item", null, "Throw"];
const restCommand = ["R", "Rest for a while"];
const runCommand = [".", "Start running", ",", "Run"];
const stealCommand = ["s", "Steal from a monster"];
const visibleListCommands = [
    ["[", "Display visible monster list", null, "Monster list"],
    ["]", "Display visible item list", null, "Item list"],
];
const pageCommands = new Set([
    ...visibleListCommands.map(([, label]) => label), "View abilities", "Full dungeon map",
    "Display equipment listing", "Display inventory listing", "Display quiver listing",
    "Character description", "Show previous messages", "Help", "Version info", "Check knowledge",
    "Interact with options", "All Angband commands", "Debug mode commands",
]);
const extraCommands = [
    ["p", "Start exploring"], runCommand, restCommand, spellCommands.look, useCommand, repeatCommand,
    ["r", "Read a scroll"], ["q", "Quaff a potion"], ["d", "Drop an item"],
    ["S", "View abilities"], ["M", "Full dungeon map"],
    ["g", "Pick up objects"], ["<", "Go up staircase"], [">", "Go down staircase"],
    ["u", "Use a staff", "Z"], ["a", "Aim a wand", "z"], ["z", "Zap a rod", "a"],
    spellCommands.study, spellCommands.browse, throwCommand, spellCommands.cast, fireCommand,
    ["E", "Eat some food"], ["A", "Activate an object"], ["F", "Fuel your light source"],
    [":", "Take notes"], ["/", "Identify symbol"],
    ["K", "Toggle ignoring of items", "O"],
    ["*", "Target monster or location"], ...visibleListCommands,
    fireNearestCommand, stealCommand, ["+", "Alter a grid"], ["T", "Dig a tunnel", "CtrlT"],
    ["D", "Disarm a trap or chest, or lock a door", null, "Disarm"], ["o", "Open a door or a chest"], ["c", "Close a door"],
];
const shortcutCommandGroups = [
    ["Combat", [
        ["fire-nearest", fireNearestCommand], ["fire", fireCommand], ["throw", throwCommand],
        ["cast", spellCommands.cast], ["steal", stealCommand, "Steal"], ["target", "*", "Target"],
        ["closest", ["'", "Target closest monster"], "Target closest"],
    ]],
    ["Movement", [
        ["run", runCommand], ["rest", restCommand, "Rest"], ["explore", "p", "Explore"],
        ["hold", [",", "Stand still", "."], "Stand still"], ["up", "<", "Go up"], ["down", ">", "Go down"],
    ]],
    ["Items", [
        ["use", useCommand], ["quaff", "q", "Quaff"], ["read", "r", "Read"], ["eat", "E", "Eat"],
        ["wand", "a", "Aim a wand"], ["staff", "u", "Use a staff"], ["rod", "z", "Zap a rod"],
        ["activate", "A", "Activate"], ["refill", "F", "Refill"], ["pickup", "g", "Pick up"], ["drop", "d", "Drop"],
    ]],
    ["Equipment", [
        ["pack", ["i", "Display inventory listing"], "Inventory"],
        ["equipment", ["e", "Display equipment listing"], "Equipment"],
        ["quiver", ["|", "Display quiver listing"], "Quiver"],
        ["wear", ["w", "Wear/wield an item"], "Wear/wield"],
        ["takeoff", ["t", "Take off/unwield an item", "T"], "Take off"],
        ["examine", ["I", "Examine an item"], "Examine"],
    ]],
    ["Magic", [["study", spellCommands.study, "Study"], ["browse", spellCommands.browse, "Browse"]]],
    ["Interaction", [
        ["open", "o", "Open"], ["close", "c", "Close"], ["disarm", "D", "Disarm"],
        ["tunnel", "T", "Tunnel"], ["alter", "+", "Alter"], ["jump", ["W", "Walk into a trap", "-"], "Walk into a trap"],
    ]],
    ["Information", [
        ["look", spellCommands.look], ["monsters", visibleListCommands[0]], ["items", visibleListCommands[1]],
        ["map", "M", "Map"], ["identify", "/", "Identify symbol"], ["character", ["C", "Character"], "Character"],
        ["knowledge", ["~", "Knowledge"], "Knowledge"], ["messages", ["Ctrl+P", "Message recall"], "Messages"],
        ["abilities", "S", "Abilities"],
    ]],
    ["Other", [
        ["repeat", repeatCommand, "Repeat"], ["ignore", ["k", "Ignore an item", "Ctrl+D"], "Ignore"],
        ["toggle-ignore", "K", "Toggle ignoring"], ["inscribe", ["{", "Inscribe an object"], "Inscribe"],
        ["uninscribe", ["}", "Uninscribe an object"], "Uninscribe"], ["notes", ":", "Take notes"],
    ]],
];
const shortcutCommands = new Map();
for (const [, entries] of shortcutCommandGroups) {
    for (const [id, source, caption] of entries) {
        const command = typeof source === "string" ? extraCommands.find(([key]) => key === source) : source;
        shortcutCommands.set(id, [command[0], command[1], command[2], caption ?? command[3]]);
    }
}
const shortcutGroups = new Map([
    ["Fire", "fire"], ["Throw", "throw"], ["Cast", "cast"], ["Quaff", "quaff"], ["Read", "read"],
    ["Aim", "wand"], ["Use", "staff"], ["Zap", "rod"], ["Activate", "activate"], ["Eat", "eat"],
]);
const implicitShortcutActions = new Set(["Cast", "Quaff", "Eat", "Read", "Aim", "Use", "Zap"]);

const panelTitles = { menu: "Menu", commands: "Commands", controls: "Controls", theme: "Theme",
    dangerIndicator: "Danger indicator", mapZoom: "Map zoom",
    shortcutCommands: "Commands", shortcutItems: "Items", addShortcut: "Add shortcut",
    shortcuts: "Shortcuts", tiles: "Tiles", character: "Character" };
const screenTitles = new Map([
    ["aim", "Aim"], ["run-direction", "Run"], ["direction", "Direction"], ["locate", "Locate player on map"],
    ["overview", "Full dungeon map"], ["details", "Details"], ["help", "Help"], ["history", "Character history"],
    ["birth-stats", "Point-based"], ["birth-roll", "Standard roller"],
    ["name", "Character name"], ["text", "Text entry"],
    ["key", "Key input"],
]);
const keyNames = new Map([["Escape", "Esc"], ["CtrlT", "Ctrl+T"], ["Save", "Ctrl+S"], ["SaveAndQuit", "Ctrl+X"]]);
const restLabels = new Map([["&", "As needed"], ["*", "HP and SP"], ["!", "HP or SP"]]);
const mapDirections = [
    null,
    { key: "1", roguelike: "b", arrow: "↙", name: "down left" },
    { key: "ArrowDown", roguelike: "j", arrow: "↓", name: "down" },
    { key: "3", roguelike: "n", arrow: "↘", name: "down right" },
    { key: "ArrowLeft", roguelike: "h", arrow: "←", name: "left" },
    { key: "5", name: "here" },
    { key: "ArrowRight", roguelike: "l", arrow: "→", name: "right" },
    { key: "7", roguelike: "y", arrow: "↖", name: "up left" },
    { key: "ArrowUp", roguelike: "k", arrow: "↑", name: "up" },
    { key: "9", roguelike: "u", arrow: "↗", name: "up right" },
];

const scales = [0.75, 0.875, 1, 1.25, 1.5, 1.75];
const mapScales = [...scales, 2, 2.25];
const defaultZoom = scales.indexOf(1.25);
const views = {
    terminal: {
        viewport: document.querySelector("#terminal-screen"),
        pre: document.querySelector("#terminal"),
        title: "PocketAngband",
        zoom: 2,
    },
    map: {
        viewport: document.querySelector("#map-screen"),
        gridElement: document.querySelector("#map-surface"),
        pre: document.querySelector("#map"),
        canvas: document.querySelector("#map-tiles"),
        title: "Map",
    },
    target: {
        viewport: document.querySelector("#target-screen"),
        pre: document.querySelector("#target"),
        canvas: document.querySelector("#target-tiles"),
        title: "Targeting",
    },
};

let activeView = views.terminal;
let worker;
let request;
let mode;
let messagePauseTrigger;
let world;
let context = {};
let mapDirectionAction;
let menu;
let menuCursor;
const birthScroll = new Map();
const knowledgePositions = new Map();
let openPanel;
let shortcutTools;
let shortcutUndo;
let shortcutScroll = 0;
new ResizeObserver(() => {
    if (controlRow.offsetHeight) controlRow.parentElement.style.setProperty("--dock-height", controlRow.offsetHeight + "px");
}).observe(controlRow);
let menuView;
let menuSection;
let commandOrigin;
let panelTrigger;
let characterEntry;
let pendingInput;
let checkpointFocus;
let stopTimer;
let retireDelay;
let speedHighlightTimer;
let damageHighlightTimer;
let lastDamageId;
let saveNoticeTimer;
let running = false;
let runningByDirection = false;
let mapSwipe;
const mapSwipeDistance = 24;
const mapSwipeCancelDistance = 16;
const runDistanceRange = { min: 50, max: 150, step: 5 };
const defaultRunDistance = 100;
const runPreview = document.querySelector("#run-preview");
let exploring = false;
let walkingRoute = false;
let playerActionsTrigger;
let commandState = "";
let playingGame = false;
let saving = false;
let deletingSave = false;
let deleteTarget;
let importRequest;
let importFiles;
let selectedSave;
let refreshingImport = false;
let importingSave = false;
let exportFile;
let exportOptions;
let exportRow;
let importReady = false;
let importPreviewVersion = 0;
let availableUpdate;
let checkingUpdate = false;
let applyingUpdate = false;
let updateProgress = 0;
let resultURL;
let helpPage;
let helpIndexScroll = 0;
let keepSaveWarning = false;
let saveFailure;
let stopped = false;
let loadingTiles;
let backgroundSaveRequested = false;
let drawPending = false;
let centerPending = false;
let savedMapCamera;
let lookZoomAnchor;
let keyboardOpen = false;
let keyboardLayer = 0;
let shifted = false;
let controlKey = false;
let pickerExpanded = false;
let inspectionExpanded = false;
let inspectingChoice = false;
let inventoryView;
let allUseItems;
let allUniques;
const promptModes = new Set(["confirm", "key", "quantity", "option-number", "rest", "retire"]);
let renderedList;
let graphicsRestored = false;
let messageRecallRequest = 0;
let messageRecallInput;
let recalledMessages = [];
let journalEntries;
let journalExploreStop;
let journalHistory = false;
let journalTurnStart;
let lastJournal;
let promptAnimation;
const preferencesKey = "__POCKETANGBAND_PROFILE__-touch";
const preferences = loadPreferences();
main.dataset.mapButtonSide = preferences.mapButtonSide;
const finePointer = matchMedia("(any-pointer: fine)");
const shortScreen = matchMedia("(max-height: 680px)");
shortScreen.addEventListener("change", updateAimKeyboard);
let preferencesWriteFailed = false;
let activeCharacter;

for (const saved of Object.values(preferences.shortcuts)) {
    if (!Array.isArray(saved?.entries)) continue;
    const pins = new Set();
    saved.entries = uniqueShortcuts(saved.entries.filter(entry => validShortcut(entry?.binding)));
    for (const entry of saved.entries) {
        if ((entry.pin === 1 || entry.pin === 2) && !pins.has(entry.pin)) pins.add(entry.pin);
        else delete entry.pin;
    }
}

function loadPreferences() {
    const defaults = {
        mapButtonSide: "left", dangerIndicator: "all", runDistance: defaultRunDistance, tiles: 0, lastSave: "",
        asciiZoom: 0, tileZoom: 0, useCategories: {}, shortcuts: {}, expandedMenus: {},
    };
    try {
        const saved = JSON.parse(localStorage.getItem(preferencesKey));
        if (!saved || typeof saved !== "object" || Array.isArray(saved)) return defaults;
        if (saved.mapButtonSide !== "right") saved.mapButtonSide = defaults.mapButtonSide;
        saved.dangerIndicator ??= saved.dangerGlow;
        delete saved.dangerGlow;
        delete saved.controlMode;
        delete saved.keepDirectionPad;
        delete saved.leftHanded;
        delete saved.fastAim;
        delete saved.tapToMove;
        delete saved.monsterListPinned;
        for (const [key, fallback] of Object.entries(defaults)) {
            if (typeof saved[key] !== typeof fallback) saved[key] = fallback;
        }
        const { min, max, step } = runDistanceRange;
        if (saved.runDistance < min || saved.runDistance > max || (saved.runDistance - min) % step !== 0)
            saved.runDistance = defaults.runDistance;
        for (const key of ["asciiZoom", "tileZoom"]) {
            if (!mapScales.includes(saved[key])) saved[key] = 0;
        }
        if (!graphicsModes.has(saved.tiles)) saved.tiles = defaults.tiles;
        if (!Object.hasOwn(dangerIndicatorNames, saved.dangerIndicator)) saved.dangerIndicator = defaults.dangerIndicator;
        if (!saved.useCategories || Array.isArray(saved.useCategories)) saved.useCategories = {};
        if (!saved.shortcuts || Array.isArray(saved.shortcuts)) saved.shortcuts = {};
        if (!saved.expandedMenus || Array.isArray(saved.expandedMenus)) saved.expandedMenus = {};
        return saved;
    } catch {
        return defaults;
    }
}

function savePreferences() {
    try {
        localStorage.setItem(preferencesKey, JSON.stringify(preferences));
        preferencesWriteFailed = false;
    } catch {
        preferencesWriteFailed = true;
    }
}

function draw() {
    if (drawPending) return;
    drawPending = true;
    requestAnimationFrame(() => {
        drawPending = false;
        const view = activeView;
        const showDiscoveries = view === views.map && !view.viewport.hidden && mode === "command" &&
            request !== undefined && !exploring && !context.mapCell && picker.hidden && mapLists.hidden &&
            messagePause.hidden;
        if (!showDiscoveries) discoveryArrow.hidden = true;
        if (view.viewport.hidden || (!picker.hidden && view !== views.map)) return;
        const map = view === views.map;
        if (map && (!view.viewport.clientWidth || !view.viewport.clientHeight)) return;
        let region = view === views.target ? view.crop : view === views.terminal ? context.overview : undefined;
        const source = map ? view.frame : view === views.terminal ? context.overviewFrame : views.terminal.frame;
        if (!source) return;
        if (map && world) renderDepth(world);
        const target = isTargeting() && context.target && (map || containsCell(region, context.target)) ?
            context.target : undefined;
        const inspectionCell = map ? context.mapDetail?.cell ?? context.listSelection?.cell : undefined;
        const selected = inspectionCell ?? target ?? (map ? context.mapCell : undefined);
        const cursor = selected ? selected.y * source.width + selected.x : source.cursor;
        const path = (target && !isLooking()) || (mode === "aim" && context.aimDirection > 0) ?
            context.aimPath : undefined;
        const marks = map && !exploring && world?.mapStatus?.discoveries;
        const player = source.player;
        const discoveries = marks && player && player.depth === world.depth &&
            player.x === marks.x && player.y === marks.y ? marks.cells : undefined;
        const frameStop = showDiscoveries && discoveries?.size && !exploreCamera.framed;
        const mapActions = map && !mapDirectionAction ? context.mapCell?.actions : undefined;
        const choosing = map ? mapDirectionAction : undefined;
        const previousGrid = view.gridElement;
        const cursorCell = mode === "target" && cursor >= 0 ?
            { x: cursor % source.width, y: Math.floor(cursor / source.width) } : undefined;
        const steadyMap = map && !!player && !inspectionCell && !isLooking();
        const aimCell = mapDirectionAction || isGridDirection() ? player :
            isTargeting() ? target ?? player : selectedMapCell();
        const cell = map ? inspectionCell ?? (isLooking() ? target : undefined) ?? player :
            cursorCell ?? target ?? context.player;
        const focusChanged = cell?.x !== view.focusCell?.x || cell?.y !== view.focusCell?.y ||
            cell?.depth !== view.focusCell?.depth;
        const graphicsChanged = source.graphicsMode !== view.rendered?.graphicsMode;
        if (map) {
            const sizeChanged = source.width !== view.grid?.columns || source.height !== view.grid?.rows;
            if (sizeChanged) {
                view.grid = { x: 0, y: 0, columns: source.width, rows: source.height };
                view.gridElement.style.setProperty("--columns", source.width);
                view.gridElement.style.setProperty("--rows", source.height);
            }
            if (graphicsChanged) {
                view.gridElement.classList.toggle("tiles",
                    Boolean(graphicsModes.get(source.graphicsMode)?.atlas && source.terrainAttributes));
            }
            if (savedMapCamera && regularMap()) restoreMapCamera();
            if (graphicsChanged || view.zoomPending) updateMapScale(view);
            updateViewZoom(view);
            const restore = view.restoreCamera;
            view.restoreCamera = undefined;
            if (restore) view.position = restore;
            const recenter = (!restore && (centerPending || focusChanged)) || sizeChanged || graphicsChanged;
            if (view.position && (view.fit || (!steadyMap && !context.list) || recenter || frameStop)) {
                view.gridElement.parentElement.style.removeProperty("padding-block");
            }
            if (!view.fit && isLooking() && lookZoomAnchor && !focusChanged) {
                const { x, y, relativeX, relativeY } = lookZoomAnchor;
                const bounds = view.gridElement.getBoundingClientRect();
                view.viewport.scrollBy(bounds.left + relativeX * bounds.width - x,
                    bounds.top + relativeY * bounds.height - y);
            } else if (!view.fit && cell && !frameStop && recenter) {
                const reading = !listDetailsScreen.hidden;
                centerCell(view, selected?.actions ? selected : cell,
                    inspectionCell && reading ? player : undefined, inspectionCell && !reading);
            }
            lookZoomAnchor = undefined;
            if (!view.fit && showDiscoveries && discoveries?.size) exploreCamera.update(view, discoveries, mapArea);
            else discoveryArrow.hidden = true;
            if (!view.fit && steadyMap) {
                const tracked = !aimCell && showDiscoveries && !discoveries?.size && !monsterHealth.hidden ?
                    world?.monsterHealth?.cell : undefined;
                keepMapPosition(view, player, aimCell, tracked, recenter || frameStop);
            } else if (!view.fit && player && inspectionCell && context.list) {
                keepMapPosition(view, player, inspectionCell, undefined, recenter);
            } else view.position = undefined;
            region = visibleMapRegion(view);
        }
        const regionChanged = !sameRegion(region, view.region);
        const changed = source !== view.rendered || cursor !== view.cursor || regionChanged || path !== view.path ||
            mapActions !== view.mapActions || choosing !== view.choosing || discoveries !== view.discoveries;
        if (changed) {
            const positions = choosing?.targets ?? mapActions?.flatMap((action) => action.targets ?? []);
            const highlighted = path ? new Set(path) :
                positions?.length ? new Set(positions.map(({ x, y }) => y * source.width + x)) : undefined;
            const frame = cursor === source.cursor && !highlighted && !discoveries ? source :
                { ...source, cursor, highlighted, discoveries };
            const { grid, gridElement } = renderFrame(view, frame, region);
            if (map) {
                view.gridElement.style.setProperty("--first-column", grid.x);
                view.gridElement.style.setProperty("--first-row", grid.y);
            } else {
                view.grid = grid;
                view.gridElement = gridElement;
            }
            view.rendered = source;
            view.region = region;
            view.cursor = cursor;
            view.path = path;
            view.discoveries = discoveries;
            view.mapActions = mapActions;
            view.choosing = choosing;
        }
        if (!map) updateViewZoom(view);
        updatePrompt();
        if (view === views.target && !view.fit && cell &&
            (centerPending || focusChanged || regionChanged || graphicsChanged || previousGrid !== view.gridElement)) {
            const focus = mode === "locate" && !containsCell(region, cell) ?
                { x: region.x + Math.floor(region.width / 2), y: region.y + Math.floor(region.height / 2) } : cell;
            centerCell(view, focus);
        }
        view.focusCell = cell;
        centerPending = false;
        if (map) renderMapSwipe();
        if (monsterDialog.open) positionMonsterDialog();
    });
}

function mapTop(top) {
    if (!mapEffects.hidden) top = Math.max(top, mapEffects.getBoundingClientRect().bottom);
    if (!monsterHealth.hidden) top = Math.max(top, monsterHealth.getBoundingClientRect().bottom);
    if (main.classList.contains("short-map") && main.classList.contains("in-world") && zoom.parentElement === viewBar)
        top = Math.max(top, viewBar.getBoundingClientRect().bottom);
    return top;
}

function mapArea(screen) {
    const controlsBottom = mapTop(screen.top);
    let top = controlsBottom;
    if (activeView === views.map && !activeView.fit && (main.classList.contains("in-world") || context.list) &&
        (top > screen.top || !hasIndicatorGutter)) {
        const style = getComputedStyle(mapDanger);
        top += parseFloat(style.marginBlockStart) + parseFloat(style.getPropertyValue("--indicator-max-width"));
    }
    const row = mapOverlay.getBoundingClientRect();
    const bottom = row.height ? Math.min(screen.bottom, row.top - parseFloat(getComputedStyle(main).gap)) : screen.bottom;
    return bottom > top + 2 ? { top, controlsBottom, bottom, height: bottom - top } : screen;
}

function selectedMapCell() {
    return mapCellActions.hidden || context.mapCell?.here ? undefined : context.mapCell;
}

function keepMapPosition(view, player, target, tracked, reset) {
    const { viewport, gridElement, grid } = view;
    const screen = viewport.getBoundingClientRect();
    const previous = reset ? undefined : view.position;
    const area = mapArea(screen);
    const resized = previous && (previous.bottom !== area.bottom || previous.top !== area.top);
    const changed = target?.x !== previous?.target?.x || target?.y !== previous?.target?.y;
    const panned = previous && (viewport.scrollTop !== previous.scrollTop || viewport.scrollLeft !== previous.scrollLeft);
    if (mapPanPosition && panned && !resized) return;
    if (previous && !resized && !changed && !panned && previous.tracked === tracked) return;

    const bounds = gridElement.getBoundingClientRect();
    const width = bounds.width / grid.columns, height = bounds.height / grid.rows;
    const anchor = previous && (!panned || resized) ? previous : {
        x: bounds.left, y: bounds.top,
        playerVisible: bounds.top + player.y * height >= screen.top &&
            bounds.top + (player.y + 1) * height <= screen.bottom,
    };
    const playerTop = anchor.y + player.y * height;
    const underIndicator = panned && !resized && area.controlsBottom < area.top &&
        playerTop >= Math.floor(area.controlsBottom) && playerTop < area.top;
    if (underIndicator) anchor.y += Math.ceil(area.top - playerTop);
    if (resized || changed || target || tracked || underIndicator) {
        const fit = (origin, start, end, size, hero, focus = hero) => {
            const together = (Math.abs(focus - hero) + 1) * size <= end - start;
            const first = together ? Math.min(hero, focus) : focus;
            const last = together ? Math.max(hero, focus) : focus;
            const margin = (mapDirectionAction || isGridDirection()) && end - start >= 3 * size ? size : 0;
            return Math.max(start + margin - first * size, Math.min(origin, end - margin - (last + 1) * size));
        };
        const bottom = Math.max(area.top + height, Math.floor(area.bottom));
        const fitView = resized || changed;
        let x = fitView && target ? fit(anchor.x, screen.left, screen.right, width, player.x, target.x) : anchor.x;
        let y = fitView && (target || anchor.playerVisible) ?
            fit(anchor.y, area.top, bottom, height, player.y, target?.y) : anchor.y;
        if (target || tracked || anchor.playerVisible) {
            const cell = point => {
                const left = x + point.x * width, top = y + point.y * height;
                return { left: Math.floor(left), top: Math.floor(top),
                    right: Math.ceil(left + width), bottom: Math.ceil(top + height) };
            };
            const limits = { left: screen.left, top: area.top, right: screen.right, bottom };
            const controls = [zoom, openMapLists, openMenu, mapKeyboardToggle];
            const selected = selectedMapCell();
            if (selected) controls.push(mapCellActions);
            const offset = avoidMapControls(cell(player), cell(target ?? tracked ?? player), limits,
                controls, !!target || !!selected);
            if (offset) {
                x += offset.x;
                y += offset.y;
            }
        }
        const above = y - screen.top;
        const below = Math.ceil(screen.bottom - y - bounds.height);
        const paddingTop = above + Math.max(0, Math.ceil(screen.height / 2 - above));
        const paddingBottom = below > screen.height / 2 ? `${below}px` : "50cqh";
        gridElement.parentElement.style.paddingBlock = `${paddingTop}px ${paddingBottom}`;
        viewport.scrollBy(bounds.left - x, gridElement.getBoundingClientRect().top - y);
    }
    view.position = { x: anchor.x, y: anchor.y, playerVisible: anchor.playerVisible, target, tracked,
        bottom: area.bottom, top: area.top, scrollTop: viewport.scrollTop, scrollLeft: viewport.scrollLeft,
        width: bounds.width, height: bounds.height };
}

function visibleMapRegion({ viewport, gridElement, grid: { columns, rows } }) {
    const screen = viewport.getBoundingClientRect();
    const bounds = gridElement.getBoundingClientRect();
    const left = screen.left + viewport.clientLeft - bounds.left;
    const top = screen.top + viewport.clientTop - bounds.top;
    const cellWidth = bounds.width / columns;
    const cellHeight = bounds.height / rows;
    const margin = 2;
    const x = Math.max(0, Math.floor(left / cellWidth) - margin);
    const y = Math.max(0, Math.floor(top / cellHeight) - margin);
    const right = Math.min(columns, Math.ceil((left + viewport.clientWidth) / cellWidth) + margin);
    const bottom = Math.min(rows, Math.ceil((top + viewport.clientHeight) / cellHeight) + margin);
    return { x, y, width: right - x, height: bottom - y };
}

function sameRegion(a, b) {
    return a === b || !!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

function containsCell(region, { x, y }) {
    return region && x >= region.x && y >= region.y &&
        x < region.x + region.width && y < region.y + region.height;
}

function centerCell(view, cell, companion, keepVisible) {
    const { viewport, gridElement, grid } = view;
    const column = cell.x - grid.x;
    const row = cell.y - grid.y;
    if (column < 0 || column >= grid.columns || row < 0 || row >= grid.rows) return;
    const bounds = gridElement.getBoundingClientRect();
    const screen = viewport.getBoundingClientRect();
    const cellWidth = bounds.width / grid.columns;
    const cellHeight = bounds.height / grid.rows;
    const left = bounds.left - screen.left - viewport.clientLeft + column * cellWidth;
    const top = bounds.top - screen.top - viewport.clientTop + row * cellHeight;
    if (keepVisible && left >= 0 && left + cellWidth <= viewport.clientWidth &&
        top >= 0 && top + cellHeight <= viewport.clientHeight) return;
    let x = column + 0.5;
    let y = row + 0.5;
    if (companion && (Math.abs(companion.x - cell.x) + 1) * cellWidth <= viewport.clientWidth &&
        (Math.abs(companion.y - cell.y) + 1) * cellHeight <= viewport.clientHeight) {
        x += (companion.x - cell.x) / 2;
        y += (companion.y - cell.y) / 2;
    }
    viewport.scrollLeft += bounds.left - screen.left - viewport.clientLeft +
        x * cellWidth - viewport.clientWidth / 2;
    const area = mapArea(screen);
    viewport.scrollTop += bounds.top - area.top - viewport.clientTop + y * cellHeight - area.height / 2;
}

function zoomPreference() {
    return views.map.frame?.graphicsMode ? "tileZoom" : "asciiZoom";
}

function zoomLabel(scale) {
    return scale ? `${scale * 100}%` : "Automatic";
}

function regularMap() {
    return mode === "command" && !openPanel && !context.mapCell && !mapDirectionAction &&
        keyboard.hidden && picker.hidden && messagePause.hidden && saveStatus.hidden &&
        main.classList.contains("compact-controls");
}

function updateMapScale(view) {
    view.zoomPending = true;
    if (!regularMap() || view.fit) return;
    view.zoomPending = false;
    const manual = preferences[zoomPreference()];
    if (manual) {
        view.zoomLayout = undefined;
        view.zoom = mapScales.indexOf(manual);
        return;
    }
    const { viewport, gridElement, grid } = view;
    const tiles = gridElement.classList.contains("tiles");
    const width = viewport.clientWidth;
    const height = main.clientHeight;
    const previous = view.zoomLayout;
    const font = getComputedStyle(document.documentElement).fontSize;
    if (previous && previous.tiles === tiles && previous.font === font &&
        Math.abs(previous.width - width) < 8 && Math.abs(previous.height - height) < 48) return;
    view.zoomLayout = { width, height, tiles, font };
    const scale = Number(viewport.style.getPropertyValue("--zoom")) || 1;
    const cellWidth = gridElement.offsetWidth / grid.columns / scale;
    const cellHeight = gridElement.offsetHeight / grid.rows / scale;
    const columns = tiles ? 17 : 30;
    const rows = tiles ? 14 : 16;
    const gap = parseFloat(getComputedStyle(main).gap);
    const effects = parseFloat(getComputedStyle(mapEffects).minHeight);
    const available = viewport.clientHeight - mapOverlay.offsetHeight - effects - 2 * gap -
        parseFloat(getComputedStyle(mapDanger).getPropertyValue("--indicator-max-width"));
    const limit = Math.min(width / (columns * cellWidth), available / (rows * cellHeight));
    const next = limit >= 1.25 ? defaultZoom : mapScales.indexOf(limit >= 1 ? 1 : 0.875);
    if (next !== zoomIndex(view)) centerPending = true;
    view.zoom = next;
}

function zoomIndex(view) {
    return view.zoom ?? defaultZoom;
}

function canFitView(view) {
    return view === views.map || (view === views.terminal && mode === "overview") ||
        (view === views.target && mode === "locate");
}

function fitWorldMap(view) {
    const { viewport, gridElement, frame } = view;
    const screen = viewport.getBoundingClientRect();
    const tools = viewBar.getBoundingClientRect();
    const width = gridElement.offsetWidth;
    const height = gridElement.offsetHeight;
    const area = mapArea(screen);
    const bottom = selectedMapCell() ? Math.min(area.bottom, mapCellActions.getBoundingClientRect().top) : area.bottom;
    const available = bottom > area.top + 2 ? bottom - area.top : area.height;
    const scale = (w, h) => Math.min((w - 2) / width, (h - 2) / height, mapScales[0]);
    let x = screen.width / 2;
    let y = available / 2;
    view.fitScale = scale(screen.width, available);
    if (tools.height && tools.top < bottom && tools.bottom > area.top) {
        const above = tools.top - area.top - 4;
        const below = bottom - tools.bottom - 4;
        const left = tools.left - screen.left - 4;
        const right = screen.right - tools.right - 4;
        const beside = scale(Math.max(left, right), available);
        const vertical = scale(screen.width, Math.max(above, below));
        if (beside > 0 && beside > vertical) {
            view.fitScale = beside;
            x = left > right ? left / 2 : screen.width - right / 2;
        } else if (vertical > 0) {
            view.fitScale = vertical;
            const half = height * vertical / 2 + 1;
            y = above >= below ? Math.min(y, above - half) : Math.max(y, available - below + half);
        }
    }
    viewport.style.setProperty("--fit-x", `${x}px`);
    viewport.style.setProperty("--fit-y", `${area.top - screen.top + y}px`);
    viewport.style.setProperty("--fit-scale", view.fitScale);
    const markPlayer = !!frame.player && width * view.fitScale / frame.width < 6;
    gridElement.classList.toggle("mark-player", markPlayer);
    if (markPlayer) {
        gridElement.style.setProperty("--player-x", `${(frame.player.x + 0.5) / frame.width * 100}%`);
        gridElement.style.setProperty("--player-y", `${(frame.player.y + 0.5) / frame.height * 100}%`);
    }
}

function updateViewZoom(view) {
    const { viewport, gridElement, grid } = view;
    const levels = view === views.terminal ? scales : mapScales;
    const index = zoomIndex(view);
    const canFit = canFitView(view);
    if (canFit && view !== views.map) {
        const { clientWidth } = viewport;
        const screen = viewport.getBoundingClientRect();
        const area = view === views.target ? mapArea(screen) : screen;
        const clientHeight = area.height;
        if (view === views.target) viewport.style.setProperty("--fit-y", `${area.top - screen.top + clientHeight / 2}px`);
        if (clientWidth <= 1 || clientHeight <= 1) return;
        const key = `${clientWidth}/${clientHeight}/${grid.columns}/${grid.rows}/${gridElement.id}/${view.rendered.graphicsMode}`;
        if (key !== view.fitKey) {
            viewport.style.setProperty("--zoom", 1);
            view.fitScale = Math.min((clientWidth - 1) / gridElement.offsetWidth,
                (clientHeight - 1) / gridElement.offsetHeight, 1);
            viewport.style.setProperty("--fit-scale", view.fitScale);
            view.fitKey = key;
        }
        if (levels[index] <= view.fitScale) view.fit = true;
    }
    const fitted = canFit && view.fit;
    const zoomDisabled = mode === "overview" || playerSheetOpen();
    viewport.classList.toggle("fit-map", Boolean(fitted));
    viewport.style.setProperty("--zoom", fitted ? 1 : levels[index]);
    if (fitted && view === views.map) fitWorldMap(view);
    zoomOut.disabled = zoomDisabled || fitted || (!canFit && index === 0);
    zoomIn.disabled = zoomDisabled || (!fitted && index === levels.length - 1);
}

function recenterView() {
    centerPending = true;
    draw();
}

function lookAnchor(view, point) {
    const bounds = view.gridElement.getBoundingClientRect();
    const screen = view.viewport.getBoundingClientRect();
    const x = point?.x ?? screen.left + screen.width / 2;
    const y = point?.y ?? screen.top + screen.height / 2;
    return {
        x, y,
        relativeX: Math.max(0, Math.min(1, (x - bounds.left) / bounds.width)),
        relativeY: Math.max(0, Math.min(1, (y - bounds.top) / bounds.height)),
    };
}

function changeZoom(step, point) {
    if (!messagePause.hidden && activeView === views.terminal) return false;
    if (messagePause.hidden && mode === "command" && (!mapLists.hidden || !keyboard.hidden)) closeInputPanel();
    if (mode === "overview") {
        return step > 0 && sendInput({ type: "key", code: keyCode("Escape") });
    }
    const canFit = canFitView(activeView);
    const fitted = canFit && activeView.fit;
    if (fitted && (step < 0 || activeView.fitScale === undefined)) return false;
    const levels = activeView === views.terminal ? scales : mapScales;
    const minimum = canFit && activeView !== views.map ? levels.findIndex((scale) => scale > activeView.fitScale) : 0;
    const index = fitted ? minimum - 1 : zoomIndex(activeView);
    const rememberZoom = activeView === views.map && regularMap();
    if (activeView === views.map && !rememberZoom) saveMapCamera();
    if (canFit && index + step < minimum) {
        activeView.fit = true;
        activeView.viewport.scrollTo(0, 0);
        recenterView();
        return false;
    }
    const next = Math.max(0, Math.min(levels.length - 1, index + step));
    if (fitted || next !== index) {
        if (activeView === views.map && isLooking() && (!fitted || point)) {
            lookZoomAnchor = lookAnchor(activeView, point);
        }
        activeView.fit = false;
        activeView.zoom = next;
        if (rememberZoom) {
            preferences[zoomPreference()] = levels[next];
            savePreferences();
        }
        recenterView();
    }
    return false;
}

function renderMonsterHealth(health) {
    if (!menuBackdrop.hidden) return;
    monsterHealth.hidden = hud.hidden || !characterPanel.hidden || !health?.name;
    if (monsterHealth.hidden) return;
    const { name, segments, color, visual } = health;
    renderHeading(monsterName, name, visual);
    monsterHealth.setAttribute("aria-label", `Monster recall: ${name}, ${segments} of 10 health segments`);
    monsterHealth.style.setProperty("--monster-health-color", gameTextColor(color) ?? "");
    monsterSegments.forEach((segment, index) => segment.classList.toggle("filled", index < segments));
}

function renderResource(element, value, current, maximum, color) {
    value.firstElementChild.textContent = current;
    value.firstElementChild.style.color = gameTextColor(color);
    value.lastElementChild.textContent = maximum;
    const fill = maximum > 0 ? Math.max(0, Math.min(100, current * 100 / maximum)) : 0;
    element.style.setProperty("--fill", `${fill}%`);
}

function statusLabel(tag, { label, group, color, critical, timed }, text = label) {
    const item = document.createElement(tag);
    item.textContent = text;
    item.dataset.group = group;
    item.classList.toggle("critical", critical);
    if (timed || group === "other") item.style.color = gameTextColor(color);
    return item;
}

let mapConditions = [];
let mapEffectsFit = true;

function fitMapEffects() {
    if (!effectPreview.clientWidth) return;
    const visible = mapConditions.slice(0, 5).map(effect => statusLabel("span", effect));
    effectPreview.replaceChildren(...visible);
    const updateCount = () => {
        const more = mapConditions.length - effectPreview.childElementCount;
        effectMore.textContent = more ? `+${more}` : "";
    };
    updateCount();
    while (effectPreview.childElementCount > 1 && effectPreview.scrollWidth > effectPreview.clientWidth + 1) {
        effectPreview.lastElementChild.remove();
        updateCount();
    }
}

new ResizeObserver(fitMapEffects).observe(mapEffects);

function updateMapEffects() {
    const hidden = !mapConditions.length || hud.hidden || !main.classList.contains("compact-controls") ||
        !main.classList.contains("in-world") || !mapEffectsFit ||
        !messagePause.hidden || !commandPrompt.hidden || !saveStatus.hidden || !!selectedMapCell() || !!mapDirectionAction;
    if (mapEffects.hidden !== hidden) mapEffects.hidden = hidden;
    if (hidden && journalDialog.open && !collapseEffects.hidden) journalDialog.close();
}

function renderMapEffects(conditions) {
    const entries = conditions.filter(effect => !effect.terrain).sort((a, b) => b.hudPriority - a.hudPriority);
    if (entries.length === mapConditions.length && entries.every(({ label, fullLabel, color, group, critical, timed }, i) =>
        label === mapConditions[i].label && fullLabel === mapConditions[i].fullLabel && color === mapConditions[i].color &&
        group === mapConditions[i].group && timed === mapConditions[i].timed &&
        critical === mapConditions[i].critical)) return;
    mapConditions = entries;
    mapEffects.setAttribute("aria-label", ["Effects", ...entries.map(effect => effect.fullLabel ?? effect.label)].join(", "));
    updateMapEffects();
    fitMapEffects();
    if (journalDialog.open && !collapseEffects.hidden) renderExpandedEffects();
}

function selectHudSection(button) {
    for (const tab of hudTabs.children) {
        const selected = tab === button;
        tab.setAttribute("aria-pressed", String(selected));
        document.getElementById(tab.getAttribute("aria-controls")).inert = !selected;
    }
}

hudTabs.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) selectHudSection(button);
});

function renderDepth(state) {
    const mapDepth = activeView === views.map ? views.map.frame?.player?.depth : undefined;
    if (mapDepth !== undefined && mapDepth !== state.depth) return;
    if (depth.textContent !== state.depthLabel) depth.textContent = state.depthLabel;
}

function renderHudSummary(state, previousSpeed) {
    renderDepth(state);
    const { feeling, light, terrain, terrainColor } = state.mapStatus;
    hudCell.textContent = hudCell.title = terrain;
    hudCell.style.color = gameTextColor(terrainColor);
    hudCellLight.textContent = `Light ${light}`;
    hudCellLight.style.color = gameTextColor(light > 0 ? "#ffff00" : "#900090");
    levelFeeling.hidden = !feeling;
    if (feeling) {
        feelingDanger.textContent = feeling.danger;
        feelingDanger.style.color = gameTextColor(feeling.dangerColor);
        feelingTreasure.textContent = feeling.treasure;
        feelingTreasure.style.color = gameTextColor(feeling.treasureColor);
        levelFeeling.setAttribute("aria-label", levelFeeling.textContent);
    }
    speed.textContent = state.speed;
    speed.hidden = !state.speed;
    speed.style.color = gameTextColor(state.speedColor);
    if (previousSpeed !== undefined && previousSpeed !== state.speed) {
        hud.classList.add("speed-changed");
        clearTimeout(speedHighlightTimer);
        speedHighlightTimer = setTimeout(() => hud.classList.remove("speed-changed"), 1200);
    }
    const traps = state.conditions.find(effect => effect.terrain);
    hudTraps.hidden = !traps;
    if (traps) {
        hudTraps.textContent = traps.label;
        hudTraps.style.color = gameTextColor(traps.color);
    }
    renderMapEffects(state.conditions);
}

function updateDangerIndicator() {
    const visibleMap = menuBackdrop.hidden && activeView === views.map && !views.map.viewport.hidden &&
        (main.classList.contains("in-world") || !!context.list);
    const selecting = isTargeting() || isDirectionPrompt() || mapDirectionAction;
    const outsidePlay = menu?.store || context.trade || context.postmortem || context.outcome ||
        isRetirement() || isFailedSaveQuit();
    const hidden = preferences.dangerIndicator === "off" || document.hidden || !playingGame || !world ||
        !visibleMap || !!outsidePlay || (!running && !!selecting);
    if (mapDanger.hidden !== hidden) mapDanger.hidden = hidden;
    if (hidden) return;
    const level = world.mapDanger === "warning" && preferences.dangerIndicator === "critical" ? "none" : world.mapDanger;
    if (mapDanger.dataset.level !== level) mapDanger.dataset.level = level;
}

function renderWorld(state, previousSpeed) {
    if (!hud.hidden) {
        renderHudSummary(state, previousSpeed);
    }
    renderResource(hp, hpValue, state.hp, state.maxHp, state.lowHp ? "var(--meter-color)" : state.hpColor);
    hp.classList.toggle("low", state.lowHp);
    hpDamage.hidden = !state.damage;
    if (!state.damage) {
        hp.classList.remove("hit");
        lastDamageId = undefined;
    } else if (lastDamageId !== state.damageId) {
        lastDamageId = state.damageId;
        hpDamage.textContent = `−${state.damage}`;
        hp.style.setProperty("--before-hit", `${Math.min(100, (state.hp + state.damage) * 100 / state.maxHp)}%`);
        hp.classList.add("hit");
        clearTimeout(damageHighlightTimer);
        damageHighlightTimer = setTimeout(() => hp.classList.remove("hit"), 1200);
    }
    renderResource(sp, spValue, state.sp, state.maxSp, state.spColor);
    sp.hidden = !state.magic;
    acValue.textContent = state.ac;
    hudCharacterLevel.textContent = state.level;
    renderMonsterHealth(state.monsterHealth);
    hudCharacter.setAttribute("aria-label", ["Open Character", `HP ${hpValue.textContent}`,
        state.lowHp && "Low HP",
        state.damage && `${state.damage} damage`,
        state.magic && `SP ${spValue.textContent}`,
        `Armor class ${state.ac}`, `Level ${state.level}`]
        .filter(Boolean).join(", "));
}

function characterRows(rows) {
    const list = document.createElement("dl");
    list.className = "character-rows";
    for (const { label, value, color, temporary, knownRune } of rows) {
        const row = document.createElement("div");
        const term = document.createElement("dt");
        const description = document.createElement("dd");
        term.textContent = label;
        description.textContent = value;
        if (color) description.style.color = gameTextColor(color);
        if (temporary) {
            const effect = document.createElement("small");
            effect.textContent = `${temporary} (temporary)`;
            description.append(effect);
        }
        if (knownRune === false) {
            const rune = document.createElement("small");
            rune.textContent = "Rune not yet learned";
            term.append(rune);
        }
        row.append(term, description);
        list.append(row);
    }
    return list;
}

const resultNumber = new Intl.NumberFormat("en");
const resultDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
const outcomeTitles = { dead: "Character died", retired: "Character retired", victory: "Victory summary" };

function renderOutcome({ kind, name, race, className, level, depth, exp, gold, cause, timestamp, savedAt }) {
    const identity = `${race} ${className} · Level ${level}`;
    const place = depth ? `Dungeon level ${depth} (${resultNumber.format(depth * 50)} ft)` : "Town";
    if (mode === "victory") {
        victoryName.textContent = name;
        victoryClass.textContent = identity;
        return;
    }
    outcomeSummary.dataset.kind = kind;
    outcomeName.textContent = name;
    outcomeClass.textContent = identity;
    outcomeCause.textContent = kind === "victory" ? "Retired after defeating Morgoth." :
        kind === "retired" ? "Retired from adventuring." : `Killed by ${cause}.`;
    outcomeStats.replaceChildren(characterRows([
        { label: "Location", value: place },
        { label: "Experience", value: resultNumber.format(exp) },
        { label: "Gold", value: resultNumber.format(gold) },
    ]));
    outcomeDate.hidden = !timestamp && !savedAt;
    if (!outcomeDate.hidden) {
        const date = new Date((timestamp || savedAt) * 1000);
        outcomeDate.dateTime = date.toISOString();
        outcomeDate.textContent = timestamp ? resultDate.format(date) : `File modified ${resultDate.format(date)}`;
    }
}

function renderResultsList({ title, sections }) {
    const nodes = [];
    const cards = [];
    for (const { title: section, entries } of sections) {
        if (!section && !entries.length && sections.length > 1) continue;
        if (section) {
            const heading = document.createElement("h3");
            heading.textContent = section;
            nodes.push(heading);
        }
        if (!entries.length) {
            const empty = document.createElement("p");
            empty.className = "results-empty";
            empty.textContent = title === "Hall of Fame" ? "No scores recorded." :
                title === "Messages" ? "No messages." : title === "Player history" ?
                    "No history recorded." : title === "Examine items" ? "Nothing to examine." : "Empty";
            nodes.push(empty);
            continue;
        }
        const list = document.createElement("ul");
        for (const { text, detail, highlighted, visual, description } of entries) {
            const item = document.createElement("li");
            const label = description ? document.createElement("span") : item;
            label.textContent = text;
            if (visual) label.prepend(menuSymbol(visual));
            if (highlighted) item.setAttribute("aria-current", "true");
            if (detail) {
                const caption = document.createElement("small");
                caption.textContent = highlighted ? `This run\n${detail}` : detail;
                label.append(caption);
            }
            if (description) {
                item.className = "character-detail";
                const card = document.createElement("details");
                card.className = "equipment-description";
                const summary = document.createElement("summary");
                summary.append(label);
                const body = document.createElement("div");
                body.className = "detail-text";
                renderDescription(body, description);
                card.append(summary, body);
                item.append(card);
                cards.push(card);
            }
            list.append(item);
        }
        nodes.push(list);
    }
    if (cards.length === 1) cards[0].open = true;
    resultsList.replaceChildren(...nodes);
    if (comparisonPosition && context.resultsList?.action && cards.length) {
        cards.forEach((card, index) => {
            card.open = comparisonPosition.open[index];
        });
        resultsList.scrollTop = comparisonPosition.top;
        comparisonPosition = undefined;
    } else {
        resultsList.scrollTop = 0;
    }
}

function clearResultFile() {
    if (resultURL) {
        const url = resultURL;
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        resultURL = undefined;
    }
    downloadResult.removeAttribute("href");
    downloadResult.hidden = true;
}

function createDownloadURL(filename, data) {
    const type = /\.html?$/i.test(filename) ? "text/html" : "text/plain";
    return URL.createObjectURL(new Blob([data], { type: type + ";charset=utf-8" }));
}

function renderResultFile({ filename, data }) {
    clearResultFile();
    resultsFileStatus.classList.toggle("error", !data?.length);
    resultsFileStatus.textContent = data?.length ? filename : "Could not prepare the file.";
    if (!data?.length) return;
    resultURL = createDownloadURL(filename, data);
    downloadResult.href = resultURL;
    downloadResult.download = filename;
    downloadResult.hidden = false;
}

function downloadFile({ filename, data }) {
    const url = createDownloadURL(filename, data);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, "_");
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function appendCharacterGroup(container, title, rows, layout) {
    if (!rows.length) return;
    if (title) {
        const heading = document.createElement("h3");
        heading.textContent = title;
        container.append(heading);
    }
    const list = characterRows(rows);
    if (layout) list.classList.add(layout);
    container.append(list);
}

function statRow(stat, showCurrent = false) {
    const row = document.createElement("tr");
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = stat.label;
    if (stat.name) {
        label.setAttribute("aria-label", stat.name);
        label.title = stat.name;
    }
    row.append(label);
    const { base, raceBonus, classBonus, equipmentBonus, best } = stat.breakdown ?? stat;
    const self = row.insertCell();
    self.className = "stat-base";
    self.textContent = base;
    for (const bonus of [raceBonus, classBonus, equipmentBonus]) {
        const cell = row.insertCell();
        cell.className = "stat-bonus";
        cell.textContent = bonus < 0 ? String(bonus) : `+${bonus}`;
    }
    const result = row.insertCell();
    result.className = "stat-best";
    result.textContent = best;
    if (showCurrent) {
        const current = row.insertCell();
        current.className = "stat-current";
        if (stat.reduced) current.textContent = stat.value;
    }
    return row;
}

function formatModifier(label, value) {
    if (!value || !Number.isFinite(Number(value))) return value;
    const amount = Number(value);
    const sign = amount < 0 ? "-" : "+";
    const magnitude = Math.abs(amount);
    switch (label) {
        case "Infravision": return `${sign}${magnitude * 10} ft`;
        case "Shooting speed": return `${sign}${(magnitude / 10).toFixed(1)} shots/turn`;
        case "Attack speed": return `${sign}${magnitude}.0 blows/turn`;
        case "Search": return `${sign}${magnitude * 5}%`;
        case "Tunneling": return `${sign}${magnitude * 20} digging skill`;
        default: return value;
    }
}

function renderDefenses(defenses, showAll = false) {
    const present = entry => !!entry.temporary || (entry.value !== "None" && entry.value !== "Unknown");
    const entries = showAll ? defenses : defenses.filter(present);
    document.querySelector("#defense-count").textContent = showAll ? `All properties (${entries.length})` :
        entries.length ? `Active properties (${entries.length})` : "No active properties";
    defenseToggle.textContent = showAll ? "Show active" : "Show all";
    defenseToggle.onclick = () => renderDefenses(defenses, !showAll);
    defenseList.parentElement.scrollTop = 0;
    defenseList.replaceChildren();
    let selected;
    let details;
    function toggleDefense(button, row) {
        details?.remove();
        selected?.setAttribute("aria-expanded", "false");
        if (selected === button) {
            selected = undefined;
            return;
        }
        selected = button;
        button.setAttribute("aria-expanded", "true");
        const sources = row.sources.map(({ name, value }) => ({ label: name, value }));
        if (showAll || !row.knownRune || !sources.length || row.temporary) sources.unshift(row);
        details = characterRows(sources);
        button.after(details);
        details.scrollIntoView({ block: "nearest" });
    }

    for (const [group, title] of [["resistances", "Resistances"],
        ["abilities", "Abilities"], ["hindrances", "Hindrances"],
        ["modifiers", "Modifiers"], ["sustains", "Sustains"]]) {
        const rows = entries.filter(row => row.group === group);
        if (!rows.length) continue;
        const heading = document.createElement("h3");
        heading.textContent = title;
        const grid = document.createElement("div");
        grid.className = showAll ? "defense-grid" : "defense-rows";
        if (showAll && group === "sustains") grid.classList.add("sustains");
        for (const entry of rows) {
            const { label, shortLabel, knownRune } = entry;
            const format = (value) => group === "modifiers" ? formatModifier(label, value) : value;
            const sources = (entry.sources ?? []).map(({ name, value }) => ({ name, value: format(value) }));
            const cancelled = group === "modifiers" && entry.symbol === "." &&
                (entry.temporary || sources.some((source) => source.value !== "Unknown"));
            const value = format(cancelled && entry.value === "None" ? "0" : entry.value);
            const temporary = format(entry.temporary);
            const button = document.createElement("button");
            button.type = "button";
            const name = document.createElement("span");
            name.textContent = showAll ? shortLabel : label;
            if (showAll) name.style.color = gameTextColor(entry.labelColor);
            button.setAttribute("aria-expanded", "false");
            button.setAttribute("aria-label", [title, showAll && shortLabel !== label && shortLabel, label, value,
                temporary && `${temporary} (temporary)`, !knownRune && "Rune not yet learned"].filter(Boolean).join(", "));
            const symbol = document.createElement("strong");
            if (showAll) {
                const numeric = group === "modifiers" && !entry.temporary && /^[+-]\d+$/.test(entry.value);
                button.classList.toggle("unknown", entry.value === "Unknown");
                symbol.textContent = cancelled ? "±" : numeric ? entry.value : entry.symbol;
                symbol.style.color = gameTextColor(entry.symbolColor);
                button.classList.toggle("present", present(entry));
            } else {
                symbol.textContent = value;
                if (temporary) {
                    if (entry.value === "None") symbol.textContent = "";
                    const timed = document.createElement("small");
                    timed.textContent = `${temporary} (temporary)`;
                    symbol.append(timed);
                }
                if (group === "hindrances" || value === "Vulnerable") symbol.classList.add("warning");
            }
            button.append(name, symbol);
            button.addEventListener("click", () => toggleDefense(button, { label, value, temporary, sources, knownRune }));
            grid.append(button);
        }
        defenseList.append(heading, grid);
    }
}

function renderHudStats(sheet, progress, drained) {
    document.querySelector("#hud-name").textContent = sheet.name;
    document.querySelector("#hud-class").textContent = `${sheet.race} ${sheet.className} · ${sheet.title}`;
    main.style.setProperty("--level-color", gameTextColor(progress.get("Level").color));
    const values = ["Cur Exp", "Adv Exp", "Gold"].map(label => {
        const { value, color } = progress.get(label);
        return { label, color: drained && label === "Cur Exp" ? color : undefined,
            value: /^\d+$/.test(value) ? resultNumber.format(Number(value)) : value };
    });
    document.querySelector("#hud-experience").replaceChildren(characterRows(values));
}

function renderCharacter() {
    const sheet = context.character;
    if (!sheet) return;
    const reviewing = mode === "birth-review";
    const combatPanel = reviewing ? characterCombat : document.querySelector("#hud-combat");
    const progressPanel = reviewing ? characterProgress : document.querySelector("#hud-progress");
    const rowsFor = (section) => sheet.rows.filter((row) => row.section === section);
    const stats = rowsFor(0);
    const background = rowsFor(1);
    const progress = new Map(rowsFor(2).map((row) => [row.label, row]));
    const combat = rowsFor(3);
    const armor = combat.filter(({ label }) => label === "Armor");
    const attacks = combat.filter(({ label }) => label !== "Armor");
    const experience = progress.get("Cur Exp");
    const maxExperience = progress.get("Max Exp");
    const progressRows = [
        ...(reviewing ? [experience, maxExperience, progress.get("Adv Exp")] : [maxExperience]),
        progress.get("Max Depth"), progress.get("Burden"), progress.get("Remaining") ?? progress.get("Overweight"),
    ];
    const turnCounters = ["Game", "Standard", "Resting"];
    const table = reviewing ? characterStatTable : hudStatTable;
    const showCurrent = stats.some(stat => stat.reduced);
    table.querySelector("th.stat-current").hidden = !showCurrent;
    table.tBodies[0].replaceChildren(...stats.map(stat => statRow(stat, showCurrent)));
    combatPanel.replaceChildren();
    progressPanel.replaceChildren();
    if (reviewing) {
        characterName.textContent = sheet.name;
        const level = document.createElement("span");
        level.textContent = sheet.level;
        level.style.color = gameTextColor(progress.get("Level").color);
        characterClass.replaceChildren(`${sheet.race} ${sheet.className} · ${sheet.title} · Level `, level);
        appendCharacterGroup(combatPanel, "Before receiving starting equipment", [
            { label: "HP", value: `${sheet.hp}/${sheet.maxHp}` },
            { label: "SP", value: `${sheet.sp}/${sheet.maxSp}` },
            ...armor, progress.get("Gold"),
        ]);
        appendCharacterGroup(combatPanel, "Combat", attacks);
    } else {
        renderHudStats(sheet, progress, Number(experience.value) < Number(maxExperience.value));
        const overview = document.querySelector("#hud-overview");
        overview.replaceChildren();
        appendCharacterGroup(overview, "Progress", progressRows, "character-pairs");
        appendCharacterGroup(overview, "Combat", armor);
        appendCharacterGroup(overview, null, attacks, "character-attacks");
        appendCharacterGroup(combatPanel, null, armor);
        appendCharacterGroup(combatPanel, null, attacks, "character-attacks");
        const conditions = [...(world?.conditions ?? [])].sort((a, b) => b.hudPriority - a.hudPriority);
        for (const list of effectLists.querySelectorAll("ul")) {
            const entries = conditions.filter(effect => effect.group === list.dataset.group);
            list.replaceChildren(...entries.map(effect => statusLabel("li", effect, effect.fullLabel)));
        }
        effectsTab.hidden = !conditions.length;
        renderDefenses(sheet.defenses);
    }
    appendCharacterGroup(combatPanel, "Skills", rowsFor(4));
    appendCharacterGroup(progressPanel, reviewing ? null : "Progress", progressRows, reviewing ? null : "character-pairs");
    const turns = background.filter(({ label }) => turnCounters.includes(label));
    const measurements = background.filter(({ label }) => !turnCounters.includes(label));
    if (reviewing) {
        appendCharacterGroup(progressPanel, "Turns used:", turns);
        appendCharacterGroup(progressPanel, "Background", measurements);
    } else {
        appendCharacterGroup(progressPanel, "Background", measurements);
        appendCharacterGroup(progressPanel, "Turns used:", turns);
    }
    if (sheet.history) {
        const heading = document.createElement("h3");
        heading.textContent = reviewing ? "History" : "Biography";
        progressPanel.append(heading);
        const history = document.createElement("p");
        history.className = "character-history";
        history.textContent = sheet.history;
        progressPanel.append(history);
    }
}

function focusCharacter() {
    if (!characterPanel.hidden) selectHudSection(hudTabs.firstElementChild);
    characterScreen.scrollTop = 0;
    for (const section of hudDetails.children) section.scrollTop = 0;
    characterScreen.focus({ preventScroll: true });
}

for (const detail of characterScreen.querySelectorAll("details")) {
    detail.addEventListener("toggle", () => {
        if (detail.open) detail.scrollIntoView({ block: "nearest" });
    });
}

function isTextEntry(state) {
    return state === "name" || state === "text";
}

function isTextPrompt(state = mode, input = context) {
    return state === "text" && playingGame && !input.inscription && !input.multiline;
}

function isShopStockChoice(state) {
    return Boolean(state?.choice && state.store && !state.store.home && !state.store.inspectOnly);
}

function isChoosing() {
    if (openPanel || ((context.postmortem || menuSection) && (menu || mode === "details"))) return false;
    return !!menu?.burden || (!!menu?.choice && !isShopStockChoice(menu)) || promptModes.has(mode) || isTextPrompt() || inspectingChoice;
}

function isExpandableList(state) {
    return !!state?.burden || !!state?.listChoice ||
        !!(state?.choice && state.store && !isShopStockChoice(state));
}

const pickerKeysByField = [
    ["burden", "inventory"],
    ["useItems", "use"],
    ["pickup", "pickup"],
    ["card", "knowledge-card"],
];

function pickerKey() {
    if (inspectingChoice) return "choice-details";
    if (context.trade) return `trade:${context.trade.verb}`;
    if (!menu || menu.birth || !(menu.burden || menu.choice)) return;

    for (const [field, key] of pickerKeysByField) {
        if (menu[field] !== undefined) return key;
    }
    if (menu.store) return menu.store.home ? "home" : "store";
    if (!menu.listChoice && menu.selectionTitle) return "item-actions";

    const type = menu.listChoice ? "list" : "choice";
    return `${type}:${menu.selectionTitle || menu.title || menu.prompt}`;
}

function menuExpanded(key, fallback) {
    const saved = key && preferences.expandedMenus[key];
    return typeof saved === "boolean" ? saved : fallback;
}

function saveMenuExpansion(key, expanded) {
    if (!key) return;
    preferences.expandedMenus[key] = expanded;
    savePreferences();
}

function isTargeting() {
    return mode === "aim" || mode === "target";
}

function isLooking() {
    return mode === "target" && context.looking;
}

function isGridDirection() {
    return mode === "direction" || mode === "run-direction";
}

function isDirectionPrompt() {
    return isGridDirection() || mode === "locate";
}

function isOutcomeScreen() {
    return mode === "menu" && !!context.outcome;
}

function isResultsScreen() {
    return mode === "results-list" || mode === "results-file";
}

function closeInputPanel(closeKeyboard = true) {
    if (!commandSearch.hidden) {
        commandSearchToggle.click();
        return true;
    }
    const selection = context.listSelection;
    if (selection?.reading) {
        selection.reading = false;
        inspectionExpanded = selection.listExpanded;
        updateDetailsScreen();
        visibleListScreen.scrollTop = selection.listScroll;
        selection.detailsButton.focus({ preventScroll: true });
        return true;
    }
    if (!mapLists.hidden) {
        setMapListsOpen(false);
        openMapLists.focus({ preventScroll: true });
        return true;
    }
    if (!mapCellActions.hidden || (mapDirectionAction && !targetControls.hidden)) {
        dismissMapActions();
        return true;
    }
    if (shortcutPreview?.cancelReplacement) {
        shortcutPreview.cancelReplacement();
        return true;
    }
    if (shortcutPreview?.list && !assignShortcut.hidden) {
        const { elements, scroll } = shortcutPreview.list;
        shortcutPreview.list = undefined;
        actionsScreen.replaceChildren(...elements);
        shortcutDetails.hidden = false;
        actionsScreen.scrollTop = scroll;
        scrollMenuRowIntoView(shortcutPreview.button, actionsScreen);
        shortcutPreview.button.focus({ preventScroll: true });
        return true;
    }
    if (shortcutGroups.has(openPanel) || openPanel === "shortcutCommands" || openPanel === "shortcutItems") {
        showPanel(shortcutGroups.has(openPanel) && openPanel !== "Cast" ? "shortcutItems" : "addShortcut", panelTrigger);
        return true;
    }
    if (openPanel === "addShortcut" && addShortcutParent) {
        showPanel(addShortcutParent, panelTrigger);
        return true;
    }
    if (openPanel === "shortcuts" && shortcutTools) {
        const { index, mode } = shortcutTools;
        showShortcutTools(index, mode === "replace" ? undefined : "close");
        return true;
    }
    if (openPanel === "mapZoom") {
        showPanel("theme", openMenu);
        actionsScreen.querySelector('[data-panel="mapZoom"]').focus();
        return true;
    }
    if (menuView && openPanel && panelTrigger === openMenu) {
        showPanel("menu", panelTrigger);
        return true;
    }
    if (openPanel === "menu") {
        dismissMenu();
        return true;
    }
    if (isShortcutPanel()) {
        closeShortcuts();
        return true;
    }
    if (openPanel) {
        const trigger = panelTrigger;
        showPanel();
        trigger?.focus({ preventScroll: true });
        return true;
    }
    if (menu?.equipment?.properties) {
        const search = pageList.summary.querySelector("input");
        if (search?.value) {
            search.value = "";
            filterProperties(search, pageList.rows.querySelectorAll("details"));
            pageList.rows.querySelector("summary")?.focus({ preventScroll: true });
            return true;
        }
    }
    if (!closeKeyboard || !keyboardOpen) return false;
    toggleKeyboard();
    return true;
}

function isShortcutPanel() {
    return shortcutGroups.has(openPanel) ||
        ["shortcuts", "addShortcut", "shortcutCommands", "shortcutItems"].includes(openPanel);
}

function playerSheetOpen() {
    return isShortcutPanel() || (!mapCellActions.hidden && context.mapCell?.here);
}

function updateMenuSheet() {
    const shortcuts = isShortcutPanel();
    if (shortcuts !== !shortcutSheet.hidden) {
        shortcutSheet.hidden = shortcutBackdrop.hidden = !shortcuts;
        if (shortcuts) {
            shortcutFeedback.before(actionsScreen);
        } else {
            pageList.screen.before(actionsScreen);
            shortcutTools = shortcutUndo = undefined;
            shortcutScroll = 0;
        }
    }
    if (openPanel !== "shortcuts") shortcutActions.hidden = true;
    shortcutHeader.hidden = !shortcuts || openPanel === "shortcuts";
    if (!shortcutHeader.hidden) shortcutTitle.textContent = shortcutGroupName(openPanel) ?? panelTitles[openPanel];
    shortcutHeader.classList.toggle("view-bar", openPanel === "shortcutCommands");
    if (openPanel !== "commands" && openPanel !== "shortcutCommands") {
        commandSearch.hidden = commandSearchToggle.hidden = true;
        commandSearch.oninput = null;
    }
    const visible = !!menuSection || (!!openPanel && !shortcuts && openPanel !== "character");
    if (visible === !menuBackdrop.hidden) return;
    const map = visible && views.map.viewport.getBoundingClientRect();
    const health = visible && monsterHealth.getBoundingClientRect();
    for (const [element, bounds] of [[views.map.viewport, map], [monsterHealth, health],
        [hud, visible && hud.getBoundingClientRect()]]) {
        for (const name of ["top", "height"]) {
            if (visible) element.style.setProperty("--map-" + name, bounds[name] + "px");
            else element.style.removeProperty("--map-" + name);
        }
    }
    menuBackdrop.hidden = !visible;
    main.classList.toggle("menu-open", visible);
}

function menuPageId(state) {
    if (!state) return;
    return JSON.stringify([state.id, state.title, state.options, state.selectionTitle, state.prompt, !!state.search,
        state.store?.name]);
}

async function dismissMenu() {
    if (main.inert || request === undefined || !messagePause.hidden) return;
    const menuRequest = request;
    main.inert = true;
    const slides = main.getAnimations({ subtree: true }).filter(animation => animation.transitionProperty === "transform");
    await Promise.allSettled(slides.map(animation => animation.finished));
    main.inert = false;
    if (request !== menuRequest || !messagePause.hidden) return;
    if (menuSection) {
        if (sendInput({ type: "key", code: keyCode("Escape") })) {
            menuSection.closing = new Set([menuPageId(menu) ?? mode]);
        }
    } else {
        const trigger = panelTrigger;
        showPanel();
        (trigger ?? openMenu).focus({ preventScroll: true });
    }
}

menuBackdrop.addEventListener("click", dismissMenu);

function restoreActionFocus(button, scroll) {
    actionsScreen.scrollTop = scroll;
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "nearest" });
}

function showPanel(panel, trigger) {
    const entering = panel === "menu" && menuBackdrop.hidden;
    if (entering) main.classList.add("menu-entering");
    const openedFromAdd = openPanel === "addShortcut";
    const returning = panel === "menu" && openPanel && menuView;
    const returningGroup = (panel === "addShortcut" && ["Cast", "shortcutCommands", "shortcutItems"].includes(openPanel)) ||
        (panel === "shortcutItems" && shortcutGroups.has(openPanel)) ? openPanel : undefined;
    if (panel === "addShortcut" && !returningGroup) addShortcutParent = openPanel;
    if (panel !== openPanel) {
        if (openPanel === "shortcuts") shortcutScroll = actionsScreen.scrollTop;
        shortcutPreview = shortcutTools = shortcutUndo = undefined;
        shortcutFeedback.hidden = true;
    }
    if (openPanel === "menu" && panel) menuView = { panel, scroll: actionsScreen.scrollTop };
    pickerExpanded = false;
    if (!panel || panel === "menu") menuView = undefined;
    openPanel = panel;
    panelTrigger = trigger;
    if (panel) {
        if (panel === "character") renderCharacter();
        else renderActionsPanel();
    }
    updateView();
    updateControls();
    if (entering) {
        main.getBoundingClientRect();
        main.classList.remove("menu-entering");
    }
    if (panel === "shortcuts") {
        restoreActionFocus(openedFromAdd ? addShortcut : actionsScreen.querySelector("button:enabled") ?? addShortcut, shortcutScroll);
    } else if (panel === "character") focusCharacter();
    else if (panel === "commands" && !world?.quickActions?.commanding) {
        actionsScreen.focus({ preventScroll: true });
    } else if (panel === "addShortcut" || panel === "shortcutCommands" || panel === "shortcutItems") {
        const selected = actionsScreen.querySelector(returningGroup ? `[data-panel="${returningGroup}"]` : "button:enabled");
        selected?.focus();
    } else if (returning) {
        restoreActionFocus(actionsScreen.querySelector(`[data-panel="${returning.panel}"]`), returning.scroll);
    } else if (panel) {
        actionsScreen.querySelector("button:enabled")?.focus({ preventScroll: true });
    }
}

function updateControls() {
    const disabled = request === undefined || saving || deletingSave || stopped || applyingUpdate;
    const choosing = isChoosing();
    const outcome = isOutcomeScreen();
    const resultChild = isResultsScreen() || menu?.title === "Create spoilers";
    const liveCharacter = mode === "character" && playingGame;
    const editableName = liveCharacter && context.nameMaxBytes !== undefined;
    const editingName = !characterNameEditor.hidden;
    const canOpenKeyboard = unavailableScreen.hidden && !openPanel && !context.postmortem &&
        (mode === "command" || mode === "key" || isLooking());
    const showKeyboard = keyboardOpen && canOpenKeyboard && !exploring && !walkingRoute;
    const stopVisible = running || !stopAction.hidden;
    const targeting = (isTargeting() || isDirectionPrompt() || !!mapDirectionAction) && !openPanel && !stopVisible;

    characterName.hidden = !context.character?.name;
    characterNameEdit.hidden = !editableName || editingName;
    characterNameEdit.disabled = characterNameFields.disabled = disabled;
    characterDump.hidden = !liveCharacter;
    renderAppUpdate();
    updateMenuControls(disabled, choosing, showKeyboard);
    const compact = !showKeyboard && !choosing && (!openPanel || isShortcutPanel()) &&
        main.classList.contains("in-world") && (mode === "command" || stopVisible);
    main.classList.toggle("compact-controls", compact);
    updateMapControls(disabled, showKeyboard, stopVisible);
    updateMonsterControl();
    updateBirthControls(disabled);
    updateTerminalControls({ disabled: disabled || editingName, outcome,
        resultChild, stopVisible, targeting });
    updateTargetControls(disabled, targeting);
    updatePromptControls(disabled, stopVisible);
    updateKeyboardControls(disabled, canOpenKeyboard, showKeyboard, stopVisible);
    updateSwipeActions(disabled);
    updatePickerOverflow();
    updateMapSwipeControls();
    updateMapEffects();
    updateDangerIndicator();
}

function updateSwipeActions(disabled = request === undefined || saving || deletingSave || stopped || applyingUpdate) {
    const paused = !messagePause.hidden;
    const inGame = playingGame && !context.postmortem && !openPanel &&
        main.classList.contains("in-world");
    let actions;
    if (inGame) {
        if (paused) actions = continueMessage;
        else if (!targetControls.hidden) actions = targetFooter;
        else if (!terminalKeys.hidden) actions = terminalKeys;
    }
    for (const [group, originalParent] of swipeActionParents) {
        const parent = group === actions ? swipeActions :
            group === terminalKeys && isShortcutPanel() ? shortcutSheet : originalParent;
        if (group.parentElement !== parent) parent.append(group);
    }
    setActions(swipeActions, !!actions, disabled);
    main.classList.toggle("swipe-response", !!actions);
    main.classList.toggle("swipe-message-pause", actions === continueMessage);
}

function updateMenuControls(disabled, choosing, showKeyboard) {
    setActions(characterTabs, mode === "save-slots" || showingScores, disabled);
    characterTabs.firstElementChild.setAttribute("aria-pressed", String(!showingScores));
    characterTabs.lastElementChild.setAttribute("aria-pressed", String(showingScores));
    if (mode !== "save-slots") {
        deleteSaveStatus.textContent = "";
        deleteSaveError.textContent = "";
    }
    if (mode !== undefined && mode !== "save-slots") transferStatus.hidden = true;
    pickerToggle.disabled = disabled || !choosing;
    inspectionToggle.disabled = disabled;
    monsterSort.disabled = disabled;
    monsterSort.setAttribute("aria-pressed", String(!!context.sortByExp));

    terminalKeys.classList.toggle("options-controls", Boolean(menu?.options));
    actionsScreen.hidden = !openPanel || openPanel === "character";
    actionsScreen.inert = actionsScreen.hidden || disabled ||
        (openPanel === "tiles" && actionsScreen.contains(loadingTiles ?? null));
    commandSearch.disabled = commandSearchToggle.disabled = actionsScreen.inert;
    shortcutActions.disabled = actionsScreen.inert;
    setActions(menuActions, (!!menu?.actions.length || mode === "save-slots") && !openPanel && !showKeyboard, disabled);
    activeList.rows.disabled = activeList.sections.disabled = disabled;
}

function updateDirectionPad(disabled, confirmLabel) {
    const showPad = !!confirmLabel || (isLooking() && !keyboardOpen) || mode === "locate" ||
        (isGridDirection() && !context.worldView);
    views.target.viewport.classList.toggle("selectable", showPad && mode !== "locate");
    setActions(directionPad, showPad, disabled);
    directionPad.classList.toggle("run-direction", mode === "run-direction");
    directionPad.setAttribute("aria-label", isLooking() ? "Move the cursor" :
        mode === "aim" && context.aimDirection >= 0 ? "Choose a direction" : isTargeting() ? "Adjust target selection" :
        isGridDirection() ? "Choose a direction" : "Direction pad");
    const hereLabel = mode === "direction" ? context.centerLabel : mapDirectionAction?.centerLabel;
    targetHere.hidden = showPad || !hereLabel;
    if (!targetHere.hidden) updateKeyButton(targetHere, hereLabel);
    directionCenter.disabled = confirmLabel ? confirmTarget.disabled : !hereLabel;
    centerDot.hidden = !!hereLabel;
    centerCaption.hidden = !hereLabel;
    directionCenter.setAttribute("aria-label", confirmLabel || hereLabel || "Center");
}

function updateMapControls(disabled, showKeyboard, stopVisible) {
    const command = mode === "command" && unavailableScreen.hidden;
    const mapCommandsAvailable = command && (!openPanel || isShortcutPanel()) && !stopVisible;
    const showPlayActions = mapCommandsAvailable && !showKeyboard && !mapDirectionAction;
    const inspectingCell = showPlayActions && !!context.mapCell?.actions;
    const keepActions = exploring || walkingRoute || (stopVisible && main.classList.contains("compact-controls"));
    const focusStop = keepActions && (document.activeElement === exploreAction ||
        mapCellActions.contains(document.activeElement));
    infoCharacter.disabled = disabled || stopVisible || !(command || context.character);
    hudCharacter.disabled = infoCharacter.disabled || !!openPanel || mode === "character" || !!mapDirectionAction;
    stopAction.hidden = !stopVisible;
    setActions(playKeys, showPlayActions || keepActions, disabled || stopVisible);
    const commanding = !!world?.quickActions?.commanding;
    const showQuickActions = (showPlayActions || keepActions) && !commanding;
    const standParent = commanding ? padActions : quickActionKeys;
    if (standStillAction.parentElement !== standParent) standParent.append(standStillAction);
    setActions(standStillAction, showQuickActions || showPlayActions, disabled || stopVisible);
    const playerMenu = inspectingCell && context.mapCell.here && !commanding;
    const commandsDisabled = disabled || stopVisible || playerMenu || isShortcutPanel();
    mapEffects.disabled = commandsDisabled;
    updateControlPages(showQuickActions, commandsDisabled);
    setActions(heroActions, showQuickActions, disabled || stopVisible || !context.worldView);
    setActions(repeatAction, showQuickActions, commandsDisabled);
    setActions(monsterCommands, showPlayActions && commanding, disabled);
    setActions(exploreAction, showPlayActions && !commanding, commandsDisabled);
    setActions(openShortcuts, showQuickActions, disabled || stopVisible);
    openShortcuts.setAttribute("aria-expanded", String(isShortcutPanel()));
    if (focusStop) stopAction.focus({ preventScroll: true });
    setActions(openMenu, !zoom.hidden && !isLooking(), commandsDisabled || !command || !!openPanel);
    openMapLists.hidden = zoom.hidden;
    openMapLists.disabled = commandsDisabled || !mapCommandsAvailable || !context.worldView || !!mapDirectionAction;
    if (openMapLists.hidden || openMapLists.disabled) setMapListsOpen(false);
    mapLists.disabled = openMapLists.disabled;
    heroActions.setAttribute("aria-expanded", String(playerMenu));
    mapCellActions.hidden = mapCellActions.inert = !inspectingCell;
    if (!inspectingCell) return;
    mapCellActions.classList.toggle("player-actions", playerMenu);
    mapCellActions.disabled = disabled;
    closeMapCellActions.hidden = playerMenu;
    mapActionButtons.hidden = !mapActionButtons.childElementCount;
}

function targetActionLabel() {
    if (mapDirectionAction) return mapDirectionAction.label;
    if (mode === "run-direction") return "Run";
    if (mode === "target" && !context.attack) return "Select target";
    const verb = context.verb || "Select";
    return verb.charAt(0).toUpperCase() + verb.slice(1);
}

function isActionConfirmation() {
    return mode === "confirm" && (/^(Really|Confirm)\b/i.test(context.prompt) || isDestructiveConfirmation());
}

function getConfirmAction(closesScreen) {
    if (!unavailableScreen.hidden) return ["Escape", "Back"];
    if (context.browseKey) return [context.browseKey, "Browse"];
    if (context.resultsList?.action) return [context.resultsList.action.key, context.resultsList.action.label];
    switch (mode) {
        case "birth-review": return ["Enter", "Start game"];
        case "details": return ["Escape", context.sortByExp !== undefined && !context.listSelection?.reading ? "Close" : "Back"];
        case "character": return ["Escape", characterEntry?.trigger === infoCharacter ? "Back" : "Close"];
        case "retire": return ["@", "Retire character and quit"];
        case "confirm": {
            if (isRetirement()) return ["y", "Retire"];
            if (isFailedSaveQuit()) return ["y", "Quit without saving"];
            if (!isActionConfirmation()) return ["y", "Yes"];
            const action = context.prompt?.match(/^Really (use|take off|destroy)\b/i)?.[1];
            return ["y", action ? action[0].toUpperCase() + action.slice(1) : "Confirm"];
        }
        case "history": return ["y", "Keep history"];
        case "birth-stats":
        case "birth-roll": return ["Enter", "Accept"];
        case "quantity": {
            const trade = context.trade;
            if (!trade) {
                const verb = context.quantity?.verb;
                const amount = /^\d+$/.test(context.value) ? Number(context.value) :
                    /^[a-z*]$/i.test(context.value) ? context.quantity?.maximum : undefined;
                return ["Enter", verb ? amount === undefined ? verb : `${verb} · ${amount}` : "Accept"];
            }
            const label = trade.amount && trade.price >= 0 ? `${trade.verb} · ${trade.price} au` : trade.verb;
            return ["Enter", label];
        }
        case "option-number": return ["Enter", "Apply"];
        case "rest": return ["Enter", "Rest"];
        case "save-slots": return ["Enter", "Continue"];
        case "menu": return ["Enter", menu?.birth ? "Continue" : "Select"];
        default: return closesScreen ? ["Escape", "Back"] : ["Enter", "Continue"];
    }
}

function getCancelLabel() {
    if (openPanel === "character") return panelTrigger === infoCharacter ? "Back" : "Close";
    if (openPanel === "menu" || openPanel === "shortcuts" || isLooking()) return "Close";
    if (mode === "locate") return "Back";
    if (isFailedSaveQuit()) return "Try again";
    if (mode === "confirm") return isActionConfirmation() ? "Cancel" : "No";
    if (openPanel || menu?.useItems !== undefined) return "Back";
    if (menu?.store && !menu.store.inspectOnly && !menu.store.itemActions && !menu.choice) return "Close";
    if (menu?.pickup || (menu?.selectionTitle && menu.sections?.length && !menu.burden)) {
        return "Cancel";
    }
    if (isTargeting() || isDirectionPrompt() ||
        ["quantity", "option-number", "rest", "retire"].includes(mode)) return "Cancel";
    return mode === "command" ? "Esc" : "Back";
}

function isRetirement() {
    return mode === "retire" || (mode === "confirm" &&
        ["Do you want to retire?", "Do you really want to retire?"].includes(context.prompt?.trim()));
}

function isFailedSaveQuit() {
    return mode === "confirm" && context.prompt === "Saving failed. Quit without saving?";
}

function isDestructiveConfirmation() {
    if (isRetirement() || isFailedSaveQuit()) return true;
    if (mode !== "confirm") return false;
    const prompt = context.prompt?.trim() ?? "";
    return /^Really destroy\b/i.test(prompt) || [
        "A savefile for that name exists.  Overwrite it?",
        "Replace existing file?",
        "Remove this custom keymap?",
        "Really quit without saving?",
    ].includes(prompt);
}

function updateTerminalControls({ disabled, outcome, resultChild, stopVisible, targeting }) {
    const unavailable = !unavailableScreen.hidden;
    const saveSlots = mode === "save-slots";
    const showFooter = mode !== undefined && openPanel !== "shortcuts" && !isTextEntry(mode) && !stopVisible && !outcome &&
        (mode !== "command" || !!openPanel || unavailable);
    setActions(terminalKeys, showFooter && !targeting, disabled);
    setActions(outcomeActions, outcome && !stopVisible, disabled);
    terminalKeys.classList.toggle("single-row-controls", playingGame || saveSlots || mode === "confirm");
    terminalKeys.classList.toggle("results-controls", context.postmortem || mode === "victory" || resultChild || mode === "retire");

    const closesScreen = ["details", "character", "overview", "help"].includes(mode) || unavailable;
    const selectedRow = menu?.rows.find((row) => row.index === menuCursor && row.enabled);
    const [key, label] = getConfirmAction(closesScreen);
    const directMenu = (playingGame || context.postmortem) && mode === "menu" && !!menu;
    updateKeyButton(confirmKey, label, key);
    const destructive = key !== "Escape" && isDestructiveConfirmation();
    confirmKey.classList.toggle("danger-action", destructive);
    confirmKey.classList.toggle("confirm-action", !destructive && !closesScreen && key !== "Escape" &&
        !context.browseKey && !context.resultsList?.action);
    confirmKey.hidden = !unavailable && (!!openPanel || !!menu?.options ||
        (resultChild && !context.resultsList?.action) || isDirectionPrompt() || mode === "key" || (menu?.choice && !menu.birth) ||
        directMenu || targeting || (saveSlots && !menu?.rows.length));
    if (!shortcutGroups.has(openPanel) && openPanel !== "shortcutCommands") {
        shortcutPreview = undefined;
        shortcutDetails.hidden = pinShortcut.hidden = assignShortcut.hidden = true;
    }
    confirmKey.disabled = !unavailable && ((mode === "retire" && retireDelay !== undefined) || context.trade?.amount === 0 ||
        context.quantity?.valid === false ||
        (!!menu && !selectedRow));

    updateKeyButton(cancelKey, getCancelLabel(), mode === "confirm" ? "n" : "Escape");
    if (context.castWarning) {
        const description = `${pickerPrompt.id} ${pickerWarning.id}`;
        cancelKey.setAttribute("aria-describedby", description);
        confirmKey.setAttribute("aria-describedby", description);
    } else {
        confirmKey.removeAttribute("aria-describedby");
        if (isRetirement() || isFailedSaveQuit()) cancelKey.setAttribute("aria-describedby", pickerPrompt.id);
        else cancelKey.removeAttribute("aria-describedby");
    }
    cancelKey.hidden = (closesScreen && !context.browseKey) || mode === "victory";
}

function updateBirthControls(disabled) {
    const rolling = mode === "birth-roll";
    const stats = mode === "birth-stats" || rolling;
    const history = mode === "history";
    const reviewing = mode === "birth-review";
    const canReroll = reviewing && !!context.rerollCharacter;
    terminalKeys.classList.toggle("birth-choice-controls", !!menu?.birth);
    terminalKeys.classList.toggle("birth-stat-controls", stats);
    terminalKeys.classList.toggle("birth-confirmation-controls", history || reviewing);
    editHistory.hidden = !history;
    birthStartOver.hidden = !reviewing;
    if (birthReroll.hidden === canReroll) {
        if (canReroll) birthReroll.after(cancelKey);
        else terminalKeys.prepend(cancelKey);
        birthReroll.hidden = !canReroll;
    }
    birthStatFields.disabled = birthFields.disabled = disabled;
    setActions(birthRollActions, rolling, disabled);
    previousRoll.disabled = !context.birthStats?.roll?.previous;
}

function preparedActionLabel({ name, mana }) {
    return mana >= 0 ? `${name} · Mana ${mana}` : name;
}

function updateTargetControls(disabled, active) {
    setActions(targetControls, active, disabled);
    main.classList.toggle("targeting-controls", active);
    if (active && main.classList.contains("in-world")) {
        if (targetInfo.parentElement !== mapOverlay) {
            commandPrompt.before(targetInfo);
            mainView.append(targetPad);
        }
    } else if (targetInfo.parentElement !== targetControls) targetControls.prepend(targetInfo, targetPad);
    const keyboardParent = active ? targetControls : controls;
    if (keyboard.parentElement !== keyboardParent) {
        const before = active ? (targetFooter.parentElement === keyboardParent ? targetFooter : null) : targetControls;
        keyboardParent.insertBefore(keyboard, before);
    }
    if (!active) {
        setActions(directionPad, false, true);
        return;
    }
    const aiming = mode === "aim";
    const directional = aiming && context.aimDirection >= 0;
    setActions(aimMode, aiming && !context.locationOnly && !context.monsterOnly, disabled);
    if (!aimMode.hidden) updateKeyButton(aimMode, directional ? "Location" : "Direction");
    const looking = isLooking();
    const locating = mode === "locate";
    const selecting = isTargeting() && !looking;
    const lookPad = looking && !keyboardOpen;
    targetNavigation.hidden = !selecting && !lookPad;
    directionCenter.hidden = lookPad;
    if (lookPad && lookCenter.parentElement !== directionPad) directionCenter.before(lookCenter);
    if (!lookPad && lookCenter.parentElement !== targetFooter) lookWalkTo.before(lookCenter);
    const inspectParent = targetNavigation.hidden ? targetFooter : targetNavigation;
    if (targetInspect.parentElement !== inspectParent) {
        if (targetNavigation.hidden) confirmTarget.before(targetInspect);
        else nextTarget.after(targetInspect);
    }
    setActions(targetInspect, !targetNavigation.hidden || (looking && context.canInspect), disabled || !context.canInspect);
    setActions(lookCenter, looking, disabled);
    setActions(lookWalkTo, looking, disabled || !context.target?.walkTo);
    const canCycle = looking ? !context.freeAim && context.targetCount > 1 : context.targetCount > 0;
    previousTarget.disabled = nextTarget.disabled = disabled || !canCycle;
    previousTarget.setAttribute("aria-label", looking ? "Previous interesting location" : "Previous target");
    nextTarget.setAttribute("aria-label", looking ? "Next interesting location" : "Next target");
    setActions(nearest, aiming && !context.locationOnly, disabled || !context.targetCount);
    setActions(targetMode, lookPad || (selecting && !aiming && !context.monsterOnly),
        disabled || (context.freeAim && !context.targetCount));
    if (lookPad) {
        updateKeyButton(targetMode, context.freeAim ? "Interesting" : "Free", context.freeAim ? "m" : "o");
        targetMode.setAttribute("aria-label", context.freeAim ?
            "Interesting, move between interesting locations" : "Free, move one grid at a time");
    } else if (aiming) {
        updateKeyButton(nearest, `${context.verb} nearest`);
        nearest.setAttribute("aria-label", `${context.verb} ${context.verb === "Use" ? "on" : "at"} nearest target`);
    } else if (selecting) {
        updateKeyButton(targetMode, context.freeAim ? "Monster" : "Location", context.freeAim ? "m" : "o");
        targetMode.setAttribute("aria-label", context.freeAim ?
            "Monster, choose a targetable monster" : "Location, choose any grid");
    }
    targetTitle.textContent = looking ? "Look" : locating ? "Locate" :
        mode === "target" && !context.attack ? "Target" : targetActionLabel();
    const prepared = context.prepared;
    const preparedLabel = prepared ? preparedActionLabel(prepared) : "";
    if (targetPrepared.textContent !== preparedLabel) {
        targetPrepared.textContent = preparedLabel;
        targetPrepared.parentElement.scrollTop = 0;
    }
    targetPrepared.hidden = !prepared;
    let description;
    if (isGridDirection() || mapDirectionAction) {
        description = context.worldView ? "Swipe to choose a direction." : "Choose a direction.";
    } else if (context.targetsPlayer) {
        description = "You are the target.";
    } else if (directional) {
        const direction = mapDirections[context.aimDirection];
        description = direction ? `Direction ${direction.arrow} ${direction.name}` : "Swipe or tap an arrow to choose a direction.";
    } else if (selecting && context.monsterOnly && !context.canSelect) {
        description = context.targetCount ? "Choose a monster." : "No available target.";
    } else if (aiming) {
        description = context.current ? context.targetDescription : "Tap the map or use the arrows to aim.";
    } else {
        description = terminalLine(0).replace(/\s*\[[^\]]*\]\s*$/, "").trim();
    }
    if (targetDescription.textContent !== description) {
        targetDescription.textContent = description;
        targetInfo.scrollTop = 0;
    }
    targetDescription.hidden = !description;
    cancelTarget.disabled = disabled;
    cancelTarget.firstChild.textContent = mapDirectionAction ? "Cancel" : getCancelLabel();
    const confirmLabel = selecting ? targetActionLabel() : "";
    setActions(confirmTarget, selecting, disabled || !context.canSelect);
    if (selecting) updateKeyButton(confirmTarget, confirmLabel, aiming ? "5" : "t");
    updateDirectionPad(disabled, confirmLabel);
}

function updatePromptControls(disabled, stopVisible) {
    nameFields.disabled = textFields.disabled = disabled;
    setActions(quantity, mode === "quantity" && !context.trade?.fixed, disabled);
    setActions(optionDigits, mode === "option-number", disabled);
    setActions(rest, mode === "rest" && !stopVisible, disabled);
}

function updateKeyboardControls(disabled, canOpenKeyboard, showKeyboard, stopVisible) {
    setActions(keyboard, showKeyboard && !stopVisible, disabled);
    updateAimKeyboard();
    setActions(keyboardUtilities, mode === "command" && showKeyboard && !stopVisible, disabled);
    storeMore.hidden = mode !== "menu" || !menu?.store || menu.noKeyboard || context.postmortem ||
        !!openPanel || !unavailableScreen.hidden;
    if (storeCommands.open && (storeMore.hidden || disabled)) storeCommands.close();
    setActions(mapKeyboardToggle, !zoom.hidden,
        disabled || !canOpenKeyboard || playerSheetOpen() || (mode !== "command" && !isLooking()) || stopVisible || !!mapDirectionAction);
    mapKeyboardToggle.setAttribute("aria-expanded", String(showKeyboard));
    mapKeyboardToggle.setAttribute("aria-label", showKeyboard ? "Hide keyboard" : "Show keyboard");
}

function updateAimKeyboard() {
    const compactKeyboard = targetInfo.parentElement === mapOverlay && shortScreen.matches && !keyboard.hidden;
    main.classList.toggle("compact-aim", compactKeyboard);
    const parent = compactKeyboard ? keyboard.lastElementChild : viewBar;
    if (zoom.parentElement !== parent) {
        parent.append(zoom, openMapLists, mapKeyboardToggle, openMenu);
    }
}

function renderAppUpdate() {
    updateApp.hidden = playingGame || mode !== "splash";
    updateApp.disabled = checkingUpdate || applyingUpdate || request === undefined ||
        saving || deletingSave || !messagePause.hidden;
    if (checkingUpdate) {
        updateApp.textContent = "Checking…";
    } else if (applyingUpdate) {
        updateApp.textContent = updateProgress ? `Downloading… ${updateProgress}%` : "Downloading…";
    } else {
        updateApp.textContent = availableUpdate ? `Update to ${availableUpdate.release}` : "Check for updates";
    }
}

updateApp.addEventListener("click", async () => {
    if (updateApp.hidden || updateApp.disabled) return;
    updateStatus.textContent = "";
    updateStatus.classList.remove("error");
    if (!availableUpdate) {
        checkingUpdate = true;
        renderAppUpdate();
        try {
            availableUpdate = await checkOfflineUpdate();
            if (!availableUpdate) updateStatus.textContent = "You’re up to date.";
        } catch {
            updateStatus.classList.add("error");
            updateStatus.textContent = "Update check failed. Try again.";
        } finally {
            checkingUpdate = false;
            renderAppUpdate();
        }
        return;
    }
    applyingUpdate = true;
    updateProgress = 0;
    updateControls();
    try {
        await applyOfflineUpdate(availableUpdate, (percent) => {
            updateProgress = percent;
            renderAppUpdate();
        });
        window.location.reload();
    } catch (error) {
        updateStatus.classList.add("error");
        updateStatus.textContent = error.message;
        applyingUpdate = false;
        updateControls();
    }
});

function openDeleteSave(button, code) {
    if (mode !== "save-slots" || request === undefined || deleteSaveDialog.open) return;
    const row = menu?.rows.find((row) => row.index === code && row.enabled);
    if (!row) return;
    deleteTarget = { request, code };
    deleteSaveLabel.textContent = saveSlotLabel(row);
    button.focus({ preventScroll: true });
    deleteSaveDialog.showModal();
}

deleteSaveDialog.addEventListener("submit", (event) => {
    if (event.submitter !== confirmDeleteSave) return;
    event.preventDefault();
    const target = deleteTarget;
    deleteSaveDialog.close();
    if (!target || mode !== "save-slots" || target.request !== request ||
        !sendInput({ type: "delete-save", code: target.code })) return;
    deletingSave = true;
    deleteSaveStatus.textContent = "";
    deleteSaveError.textContent = "";
    transferStatus.hidden = true;
    updateControls();
});

deleteSaveDialog.addEventListener("close", () => {
    if (!deleteSaveDialog.open) deleteTarget = undefined;
});

recoveryDialog.addEventListener("submit", (event) => {
    if (event.submitter?.id !== "recover-memory") return;
    if (mode !== "save-slots" || request !== Number(recoveryDialog.dataset.request) ||
        !sendInput({ type: "import-save", recover: true })) return;
    deleteSaveError.textContent = "";
    transferStatus.hidden = true;
    updateControls();
});

function setImportPending(pending) {
    importingSave = pending;
    for (const control of [importSaveFile, chooseImportSave, cancelImportSave, attachMemory, removeMemory]) {
        control.disabled = pending;
    }
    confirmImportSave.disabled = pending || !importReady;
}

function showImportError(message) {
    importSaveStatus.textContent = message;
    importSaveStatus.classList.add("error");
    importSaveStatus.scrollIntoView({ block: "nearest" });
}

function previewImport(files, save, saveOnly = false) {
    if (importingSave || !importSaveDialog.open) return;
    importFiles = files;
    selectedSave = save;
    importMemoryActions.hidden = true;
    const version = ++importPreviewVersion;
    importReady = false;
    setImportPending(false);
    importSaveStatus.classList.remove("error");
    importSaveFilename.textContent = files.length > 2 ? `${files.length} files` : files.map(file => file.name).join(" · ");
    confirmImportSave.textContent = "Import";
    importSaveStatus.textContent = "Checking files…";
    worker.postMessage({ type: "preview-import", saveOnly, files: files.length > 2 ? [] : files, version, request: importRequest });
    if (files.length > 2) showImportError("Choose one save and one lore.txt at most.");
}

chooseImportSave.addEventListener("click", () => importSaveFile.click());
importSaveFile.addEventListener("change", () => {
    if (importSaveFile.files.length) previewImport([...importSaveFile.files]);
    importSaveFile.value = "";
});
attachMemory.addEventListener("click", () => importLoreFile.click());
importLoreFile.addEventListener("change", () => {
    if (selectedSave && importLoreFile.files.length) previewImport([selectedSave, importLoreFile.files[0]], selectedSave);
    importLoreFile.value = "";
});
removeMemory.addEventListener("click", () => {
    if (selectedSave) previewImport([selectedSave], undefined, attachMemory.hidden);
    chooseImportSave.focus({ preventScroll: true });
});
importSaveDialog.addEventListener("close", () => {
    if (importSaveDialog.open) return;
    importReady = false;
    importFiles = selectedSave = undefined;
    importMemoryActions.hidden = true;
    importPreviewVersion++;
    worker?.postMessage({ type: "preview-import", request: importRequest });
});
importSaveDialog.addEventListener("cancel", (event) => {
    if (importingSave) event.preventDefault();
});
cancelImportSave.addEventListener("click", () => importSaveDialog.close());
importSaveForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (importingSave || !importReady) return;
    if (mode !== "save-slots" || request !== importRequest ||
        !sendInput({ type: "import-save", version: importPreviewVersion })) {
        showImportError("The save slot selection changed. Close this dialog and try again.");
        return;
    }
    setImportPending(true);
    importSaveStatus.classList.remove("error");
    importSaveStatus.textContent = "Importing…";
    updateControls();
});

function clearSaveExport() {
    exportFile = exportOptions = undefined;
    includeMemory.hidden = exportFormat.hidden = true;
    exportContents.hidden = desktopTransfer.hidden = true;
    desktopTransfer.open = false;
    exportSaveFilename.textContent = "";
    confirmExportSave.disabled = true;
    exportSaveStatus.classList.remove("error");
}

function chooseExportFormat(zip) {
    const { original, privateZip, hasArtifacts, memoryOnly } = exportOptions;
    includeMemory.hidden = !zip || !privateZip;
    const include = !privateZip || includeMemory.getAttribute("aria-pressed") === "true";
    exportFile = zip ? (include ? exportOptions.zip : privateZip) : original;
    exportSaveFilename.textContent = exportFile.name;
    const withMemory = zip && include && (!hasArtifacts || !!privateZip);
    exportContents.hidden = !zip;
    document.querySelector("#export-artifacts").hidden = !hasArtifacts;
    document.querySelector("#export-memory").hidden = !withMemory;
    desktopTransfer.hidden = false;
    document.querySelector("#desktop-zip").hidden = !zip;
    document.querySelector("#desktop-save").hidden = !!memoryOnly;
    document.querySelector("#desktop-artifacts").hidden = !zip || !hasArtifacts;
    document.querySelector("#desktop-memory").hidden = !memoryOnly && !withMemory;
    if (!exportFormat.hidden) {
        exportFormat.children[0].setAttribute("aria-pressed", String(!zip));
        exportFormat.children[1].setAttribute("aria-pressed", String(zip));
        const description = exportSaveDialog.querySelector(".save-transfer-description");
        description.textContent = zip ?
            "Best for moving between devices. Import directly in PocketAngband." :
            "Only your character and their progress. Works in Angband 4.2.6. " +
            (hasArtifacts ? "Choose Transfer ZIP to keep the exact random artifact set." :
                "Choose Transfer ZIP to include shared Monster memory.");
    }
}

desktopTransfer.addEventListener("toggle", () => {
    if (desktopTransfer.open) desktopTransfer.scrollIntoView({ block: "nearest" });
});

includeMemory.addEventListener("click", () => {
    includeMemory.setAttribute("aria-pressed", String(includeMemory.getAttribute("aria-pressed") !== "true"));
    chooseExportFormat(true);
});

for (const button of exportFormat.children) {
    button.addEventListener("click", () => chooseExportFormat(button === exportFormat.lastElementChild));
}

function prepareSaveExport(options) {
    if (!exportSaveDialog.open) return;
    clearSaveExport();
    exportOptions = options;
    includeMemory.setAttribute("aria-pressed", "false");
    exportFormat.hidden = !options.zip;
    chooseExportFormat(false);
    exportSaveStatus.textContent = options.warning || "";
    exportSaveStatus.classList.toggle("error", !!options.warning);
    confirmExportSave.disabled = false;
}

confirmExportSave.addEventListener("click", async () => {
    const file = exportFile;
    if (!file) return;
    confirmExportSave.disabled = includeMemory.disabled = exportFormat.disabled = true;
    exportSaveStatus.textContent = exportOptions.warning || "";
    exportSaveStatus.classList.toggle("error", !!exportOptions.warning);
    try {
        if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) {
            try {
                await navigator.share({ files: [file] });
                if (exportFile === file) exportSaveDialog.close();
                return;
            } catch (error) {
                if (error.name === "AbortError" || file !== exportFile) return;
            }
        }
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = file.name;
        link.target = "_blank";
        link.rel = "noopener";
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        if (exportFile === file) exportSaveDialog.close();
    } catch {
        if (exportFile === file) {
            exportSaveStatus.textContent = "Could not export the file. Try again.";
            exportSaveStatus.classList.add("error");
        }
    } finally {
        includeMemory.disabled = exportFormat.disabled = false;
        confirmExportSave.disabled = !exportFile;
    }
});
function restoreExportFocus() {
    if (exportRow === undefined || exportSaveDialog.open || request === undefined) return;
    if (mode === "save-slots") {
        activeList.rows.querySelector(`[data-input="export-save"][data-value="${exportRow}"]`)?.focus({ preventScroll: true });
    }
    exportRow = undefined;
}

exportSaveDialog.addEventListener("close", () => {
    if (exportSaveDialog.open) return;
    clearSaveExport();
    restoreExportFocus();
});

function setActions(group, visible, disabled) {
    group.hidden = !visible;
    group.disabled = disabled || !visible;
}

function terminalLine(row, end) {
    const frame = views.terminal.frame;
    return frame ? String.fromCodePoint(...frame.codepoints.subarray(
        row * frame.width, row * frame.width + (end ?? frame.width))).trim() : "";
}

function refreshWorldDuringCommand(state) {
    const previousSpeed = world?.speed;
    world = { ...state, quickActions: world?.quickActions };
    renderWorld(world, previousSpeed);
}

function showMessagePause(data) {
    discoveryArrow.hidden = true;

    if (messagePause.hidden) messagePauseTrigger = document.activeElement;
    journalDialog.close();
    if (messageDialog.open) messageDialog.close();
    mainView.inert = false;
    if (menu?.store && data.menu?.id === menu.id) {
        renderStoreSummary(activeList.summary, data.menu);
    }
    if (data.world) refreshWorldDuringCommand(data.world);
    pausedEntries = data.context.pausedMessages;
    pausedRecall.hidden = !pausedEntries?.length;
    pausedText.hidden = !pausedRecall.hidden;
    continueMessage.setAttribute("aria-describedby", pausedRecall.hidden ? "paused-text" : "paused-message");
    cancelControlGesture();
    cancelPromptAnimation();
    mapSwipeHint.classList.remove("visible");
    messagePause.hidden = false;
    updateDangerIndicator();
    updateMapEffects();
    updateSwipeActions();
    if (pausedRecall.hidden) {
        pausedText.textContent = terminalLine(0).replace(/\s*-more-\s*$/, "");
        pausedText.scrollTop = 0;
    } else {
        if (data.playing) lastJournal = { entries: pausedEntries };
        renderPausedJournal();
    }
    if (!pausedControls.length) {
        const viewControls = [...mainView.children].flatMap(element =>
            element === viewBar || element === mapOverlay ? [...element.children] : [element]);
        pausedControls = [...viewControls, hud, ...(swipeActions.hidden ? [controls] : controls.children)]
            .filter(element => element !== messagePause && element !== swipeActions && element !== zoom)
            .map(element => [element, element.inert]);
    }
    for (const [element] of pausedControls) element.inert = true;
    draw();
    continueMessage.disabled = false;
    continueMessage.focus({ preventScroll: true });
}

function closeMessagePause() {
    if (messagePause.hidden) return;
    messagePause.hidden = true;
    pausedEntries = undefined;
    for (const [element, inert] of pausedControls) element.inert = inert;
    pausedControls = [];
    updateSwipeActions();
    const trigger = messagePauseTrigger;
    messagePauseTrigger = undefined;
    return trigger;
}

function acknowledgeMessage(code) {
    if (request === undefined || continueMessage.disabled) return;
    worker.postMessage({ type: "key", code, request });
    request = undefined;
    continueMessage.disabled = true;
}

continueMessage.addEventListener("click", () => acknowledgeMessage(keyCode("Enter")));

function setPromptText(element, text) {
    if (element.textContent === text) return;
    element.textContent = text;
    element.scrollTop = 0;
}

function cancelPromptAnimation() {
    if (!promptAnimation) return;
    promptAnimation.overlay.onfinish = null;
    promptAnimation.overlay.cancel();
    promptAnimation.slide.cancel();
    promptAnimation = undefined;
}

function animatePromptExit() {
    const timing = { duration: 150, easing: "ease-out", direction: "reverse", fill: "forwards" };
    const overlay = mapOverlay.animate([
        { opacity: 0, clipPath: "inset(14px 0 0)" },
        { opacity: 1, clipPath: "inset(0)" }
    ], timing);
    const slide = commandPrompt.animate([{ transform: "translateY(14px)" }, { transform: "none" }], timing);
    promptAnimation = { overlay, slide };
    overlay.onfinish = () => {
        commandPrompt.hidden = true;
        cancelPromptAnimation();
    };
}

function updateMapPrompt(commandText, hasMessages) {
    const onMap = playingGame && main.classList.contains("in-world");
    if (onMap && mode === "command" && !commandText && !hasMessages && !lastJournal &&
        !commandPrompt.hidden && saveStatus.hidden && !reducedMotion.matches) {
        if (!promptAnimation) animatePromptExit();
        return;
    }

    cancelPromptAnimation();
    commandPrompt.hidden = !commandText;
    setPromptText(commandPrompt, commandText);
}

function updatePrompt() {
    if (!messagePause.hidden) return;
    const mapCell = context.mapCell;
    const cellDescription = playerActionsTrigger ? "" : mapCell?.description;
    let text = cellDescription || context.prompt || (menu?.options ? undefined : menu?.prompt);
    if (running || (mode === "run-direction" && request === undefined)) text = "";
    if (mode === "save-slots" || mode === "details" || isTextEntry(mode) || openPanel || isChoosing() ||
        isTargeting() || isDirectionPrompt() || mapDirectionAction) text = "";
    if (commandState && !picker.hidden) pickerHeading.textContent = commandState;
    inputPrompt.hidden = !hud.hidden || !text;
    setPromptText(inputPrompt, text || "");
    const actionText = mode === "command" && mapCell?.actions && !keyboardOpen && !openPanel && !mapDirectionAction ?
        text || "" : "";
    mapActionDescription.hidden = !actionText;
    setPromptText(mapActionDescription, actionText);
    const saveNotice = !saveStatus.hidden && !saveStatus.classList.contains("error");
    const commandText = !actionText && !openPanel && !isChoosing() ?
        shortcutNotice || commandState || text || "" : "";
    const showCommand = !hud.hidden && !!commandText;
    const showResult = context.actionMessages?.length && !openPanel &&
        (context.newMessages || (!activeList.screen.hidden && (menu?.store || menu?.pickup)));
    const showJournal = !hud.hidden || showResult || mainView.classList.contains("shop-view");
    const journalParent = hud.hidden ? messageRow : messageRecall;
    if (journal.parentElement !== journalParent) journalParent.prepend(journal);
    const selecting = isTargeting() || isGridDirection() || !!mapDirectionAction;
    const hideJournal = showCommand || isLooking() || (selecting && !showResult);
    messageRecall.hidden = hud.hidden || hideJournal;
    const hasMessages = updateJournal(showJournal);
    journal.hidden = hideJournal || !characterPanel.hidden || !inspectionPanel.hidden || !showJournal || saveNotice ||
        !hasMessages || (isChoosing() && journalHistory);
    messageRow.hidden = journal.hidden;
    updateMapPrompt(showCommand ? commandText : "", hasMessages);
    updateMapEffects();
    const expandable = canExpandJournal();
    messageRecall.setAttribute("aria-controls", expandable ? "journal-dialog" : "message-dialog");
    messageRecall.title = expandable ? "Recent messages" : "Message recall";
    messageRecall.setAttribute("aria-label", messageRecall.title);
    if (!expandable && collapseEffects.hidden) journalDialog.close();
    if (journal.hidden && commandPrompt.hidden && messageDialog.open && messageRecallInput === undefined &&
        openPanel !== "menu") messageDialog.close();
}

function formatMessage({ text, count }) {
    return count > 1 ? `${text} (×${count})` : text;
}

function journalEntry({ text, count, color, warning, summary }) {
    const row = document.createElement("span");
    row.className = "journal-entry";
    if (warning) row.classList.add("warning", warning);
    if (summary) row.classList.add("summary");
    const label = document.createElement("span");
    label.className = "journal-text";
    label.textContent = text;
    if (color && !warning) label.style.color = gameTextColor(color);
    row.append(label);
    if (count > 1) {
        const repeat = document.createElement("span");
        repeat.className = "journal-repeat";
        repeat.textContent = `×${count}`;
        row.append(repeat);
    }
    return row;
}

function renderJournal() {
    const reason = journalExploreStop?.message;
    let entries = journalEntries ?? [];
    if (reason && !entries.includes(reason)) entries = [reason, ...entries];
    renderJournalPreview(journal, entries, { reason, history: journalHistory, turnStart: journalTurnStart });
    if (journalDialog.open && collapseEffects.hidden) {
        const start = journalHistory ? Infinity : journalTurnStart ?? 0;
        recentMessages.replaceChildren(...entries.map(entry => mapMessageRow(entry, (entry.id ?? 1) <= start)));
        recentMessages.scrollTop = recentMessages.scrollHeight;
        updateJournalScroll();
    }
}

function renderPausedJournal() {
    if (pausedEntries?.length) renderJournalPreview(pausedRecall, pausedEntries);
}

function mapMessageRow(entry, muted, stop = false) {
    const row = journalEntry({ ...entry, count: entry.count + (entry.previousCount ?? 0),
        color: muted ? undefined : entry.color, summary: isMessageSummary(entry) });
    row.classList.toggle("history", muted);
    if (!muted && (entry.notice || entry.warning || stop || entry.exploreStop)) row.classList.add("notice");
    return row;
}

function renderMapMessages(latest, entries, reason, turnStart) {
    const current = entries.filter(entry => (entry.id ?? 1) > turnStart);
    const newest = entries.at(-1);
    const previous = current.filter(entry => entry !== newest);
    const important = previous.find(entry => entry.text === "You have won the game!") ||
        previous.findLast(entry => entry.warning) ||
        previous.findLast(entry => entry === reason || entry.exploreStop) ||
        previous.findLast(entry => entry.recovery) || previous.findLast(entry => entry.attack) ||
        previous.findLast(entry => entry.incomingHit);

    const style = getComputedStyle(latest);
    const lines = Number(style.getPropertyValue("--journal-lines"));
    const preview = entries.slice(-lines);
    if (important && !preview.includes(important)) preview[0] = important;
    const rows = preview.map(entry => mapMessageRow(entry, !current.includes(entry), entry === reason));
    latest.replaceChildren(...rows);
    const lineHeight = parseFloat(style.lineHeight);
    const heights = rows.map(row => Math.max(1, Math.round(row.getBoundingClientRect().height / lineHeight)));
    const firstRequired = important === preview[0] ? 0 : Math.max(0, rows.length - 2);
    let remaining = lines;
    for (let i = rows.length - 1; i >= 0; i--) {
        if (!remaining) {
            rows[i].remove();
            continue;
        }
        const reserve = Math.max(0, i - firstRequired);
        const used = Math.min(heights[i], remaining - reserve);
        rows[i].style.setProperty("--journal-lines", used);
        remaining -= used;
    }
}

function renderJournalPreview(panel, entries, { reason, history = false, turnStart } = {}) {
    const earlierMessages = panel.querySelector(".earlier-messages");
    const latestMessage = panel.querySelector(".latest-message");
    function showEarlierMessages(count) {
        earlierMessages.hidden = !count;
        earlierMessages.textContent = count ? `↑ ${count}` : "";
        earlierMessages.setAttribute("aria-label", count ? `${count} earlier ${count === 1 ? "message" : "messages"}` : "");
    }

    latestMessage.classList.remove("paired-preview");
    if (!entries.length) {
        showEarlierMessages(0);
        if (latestMessage.childElementCount || latestMessage.textContent) {
            latestMessage.textContent = "";
            latestMessage.scrollTop = 0;
        }
        return;
    }
    if (main.classList.contains("in-world")) {
        showEarlierMessages(0);
        renderMapMessages(latestMessage, entries, reason, history ? Infinity : turnStart ?? 0);
        return;
    }
    const lines = Number(getComputedStyle(panel).getPropertyValue("--journal-lines"));
    const warning = entries.findLast(entry => entry.warning);
    const victoryIndex = entries.findIndex(entry => entry.text === "You have won the game!");
    const victory = entries[victoryIndex];
    const incomingHit = (reason || victory) && entries.findLast(entry => entry.incomingHit);
    let preview;
    if (victory) {
        const next = warning || incomingHit || reason || entries[victoryIndex + 1];
        preview = next && lines > 1 ? [victory, next] : [victory];
    } else {
        preview = entries.slice(-lines);
    }
    let hidden = entries.length - preview.length;
    let pinned = victory || warning || incomingHit || reason || entries.findLast(entry => entry.recovery) ||
        entries.findLast(entry => entry.attack);
    if (pinned && !preview.includes(pinned)) {
        if (!warning && !reason && preview[0].incomingHit) pinned = preview[0];
        else preview[0] = pinned;
    }
    latestMessage.replaceChildren(...preview.map(entry => journalEntry({ ...entry,
        color: history ? undefined : entry.color,
        summary: isMessageSummary(entry) })));
    latestMessage.classList.toggle("paired-preview", !!pinned && !reason && preview.length > 1);
    const pinnedRow = pinned && latestMessage.children[preview.indexOf(pinned)];
    showEarlierMessages(hidden);
    while (latestMessage.childElementCount > 1 &&
        latestMessage.lastElementChild.getBoundingClientRect().bottom > latestMessage.getBoundingClientRect().bottom) {
        const first = latestMessage.firstElementChild;
        const overflow = first === pinnedRow ? first.nextElementSibling : first;
        overflow.remove();
        showEarlierMessages(++hidden);
    }
}

function updateJournal(showHistory) {
    let entries = context.actionMessages?.length ? context.actionMessages : undefined;
    let exploreStop = mode === "command" && context.exploreStop?.message ? context.exploreStop : undefined;
    if (!playingGame) lastJournal = undefined;
    else if (entries || exploreStop) lastJournal = { entries, exploreStop };
    else if (!lastJournal && world?.lastMessage?.text.trim()) lastJournal = { entries: [world.lastMessage] };
    const history = showHistory && !mainView.classList.contains("shop-view") && !entries && !exploreStop && !!lastJournal &&
        !isTargeting() && !isDirectionPrompt() && !mapDirectionAction;
    if (history) ({ entries, exploreStop } = lastJournal);
    const onMap = playingGame && showHistory && (mode === "command" || running) && main.classList.contains("in-world") &&
        context.recentMessages?.length;
    const turnStart = onMap ? context.turnStart : undefined;
    if (onMap) {
        entries = context.recentMessages;
        exploreStop = context.exploreStop;
    }
    const muted = onMap ? entries.at(-1).id <= turnStart : history;
    if (entries !== journalEntries || exploreStop !== journalExploreStop || muted !== journalHistory ||
        turnStart !== journalTurnStart) {
        journal.classList.toggle("history", muted);
        journalEntries = entries;
        journalExploreStop = exploreStop;
        journalHistory = muted;
        journalTurnStart = turnStart;
        renderJournal();
    }
    return !!entries?.length || !!exploreStop;
}

new ResizeObserver(renderJournal).observe(journal);
new ResizeObserver(renderPausedJournal).observe(pausedRecall);

function mapCameraPosition() {
    if (!views.map.position) return;
    const { x, y, playerVisible } = views.map.position;
    return { x, y, playerVisible };
}

function saveMapCamera() {
    savedMapCamera ??= { zoom: views.map.zoom, fit: views.map.fit,
        position: mapCameraPosition(), player: views.map.frame?.player };
}

function restoreMapCamera() {
    const { zoom, fit, position, player } = savedMapCamera;
    Object.assign(views.map, { zoom, fit });
    if (playingGame && player && player.x === world?.x && player.y === world.y && player.depth === world.depth)
        views.map.restoreCamera = position;
    savedMapCamera = lookZoomAnchor = undefined;
    centerPending = true;
}

function updateView(state = world, region = views.target.crop, returningToTarget = false) {
    const previousSpeed = world?.speed;
    world = state;
    if (isTargeting() || isGridDirection()) {
        saveMapCamera();
    } else if (savedMapCamera && (mode === "command" || !playingGame)) {
        restoreMapCamera();
    }
    updateMenuSheet();
    if (!world?.mapStatus?.discoveries?.cells.size) exploreCamera.reset();
    const choosing = isChoosing();
    activeList = choosing ? pickerList : pageList;
    main.classList.toggle("choosing", choosing);
    main.classList.toggle("trading", !!context.trade);
    const describedList = menu?.listChoice && !!menu.description;
    const stableHeight = choosing && (menu?.burden || menu?.useItems !== undefined || describedList);
    main.classList.toggle("stable-picker", !!stableHeight);
    if (!stableHeight || (describedList && pickerList.state?.id !== menu.id)) {
        controls.style.removeProperty("--picker-height");
    }
    if (choosing) pickerExpanded = menuExpanded(pickerKey(), pickerExpanded);
    main.classList.toggle("picker-expanded", choosing && pickerExpanded);
    const statMethod = !!menu?.birth && menu.choice;
    main.classList.toggle("stat-method", !!statMethod);
    mainView.hidden = statMethod;
    statMethodCharacter.hidden = !statMethod;
    birthPreview.hidden = !menu?.birth || statMethod;
    picker.hidden = !choosing;
    const textPrompt = isTextPrompt();
    const textParent = textPrompt ? picker : mainView;
    if (textScreen.parentElement !== textParent) textParent.append(textScreen);
    textScreen.setAttribute("aria-labelledby", textPrompt ? "picker-heading" : "view-title");
    textScreen.hidden = mode !== "text";
    if (textPrompt) main.classList.remove("text-entry", "inscribing");
    knowledgeSearchToggle.hidden = choosing || !!openPanel || menu?.title !== "Knowledge";
    knowledgeSearch.hidden = knowledgeSearchToggle.hidden || !menu?.search;
    knowledgeClear.hidden = knowledgeSearch.hidden || !knowledgeSearch.value;
    knowledgeSearchToggle.setAttribute("aria-expanded", String(!knowledgeSearch.hidden));
    knowledgeSearchToggle.setAttribute("aria-label", knowledgeSearch.hidden ? "Search Knowledge" : "Close search");
    if (choosing) {
        if (!inspectionPanel.hidden) closeInspectionPanel();
        const inventoryActions = inventoryView && menu?.selectionTitle && !menu.listChoice && !menu.store;
        if ((menu?.burden || inventoryActions) && activeView !== views.map) {
            updateMainView(region, returningToTarget, true);
        }
        zoom.hidden = activeView !== views.map || activeView.viewport.hidden;
        unavailableScreen.hidden = true;
        controls.setAttribute("role", statMethod ? "region" : "dialog");
        if (statMethod) controls.removeAttribute("aria-modal");
        else controls.setAttribute("aria-modal", "true");
        controls.setAttribute("aria-labelledby", "picker-heading");
        renderPicker();
    } else {
        updateMainView(region, returningToTarget);
        pickerList.state = undefined;
        controls.removeAttribute("role");
        controls.removeAttribute("aria-modal");
        controls.removeAttribute("aria-labelledby");
        renderMenu(menu);
        if (openPanel) pageList.screen.hidden = true;
    }
    mainView.inert = (choosing && zoom.hidden) || isShortcutPanel();
    views.map.viewport.inert = choosing || !menuBackdrop.hidden;
    if (inspectionPanel.hidden) updateHudVisibility();
    updatePrompt();
    draw();
    if (world) renderWorld(world, previousSpeed);
}

function updateHudVisibility() {
    if (hud.parentElement === messageDialog) return;
    const expanded = inspectionExpanded || (!picker.hidden && pickerExpanded);
    const showMapHud = inspectionPanel.hidden ? main.classList.contains("in-world") : !!context.list;
    hud.inert = !messagePause.hidden || !menuBackdrop.hidden || isShortcutPanel();
    hud.hidden = !world || !(showMapHud || (playingGame && (expanded || !characterPanel.hidden)));
    const owned = [];
    if (!picker.hidden && !hud.hidden && !hud.inert) owned.push(hud.id);
    if (!picker.hidden && !pickerExpanded && !zoom.hidden) owned.push(zoom.id);
    if (owned.length) controls.setAttribute("aria-owns", owned.join(" "));
    else controls.removeAttribute("aria-owns");
    if (hud.hidden && menuBackdrop.hidden) monsterHealth.hidden = true;
}

function updateMainView(region, returningToTarget, inventory = false) {
    const previous = activeView;
    views.target.crop = region;
    const { fullScreen, inGamePanel, intro, character, outcome } = updateScreenContents();
    const inspectingMap = !inspectionPanel.hidden;
    activeView = inspectingMap || (world && (inventory || context.worldView)) ? views.map :
        (isTargeting() || isDirectionPrompt()) && region ? views.target : views.terminal;
    views.map.viewport.setAttribute("aria-label", isLooking() ? "Look: drag to pan, tap to inspect" : "Angband map");

    const showViewport = !fullScreen && (!menu || inventory) && (!openPanel || isShortcutPanel());
    const overview = mode === "overview" && context.overview && context.overviewFrame;
    unavailableScreen.hidden = mode === undefined || !showViewport || activeView !== views.terminal || overview;
    for (const view of Object.values(views))
        view.viewport.hidden = view !== activeView || !showViewport || (view === views.terminal && !overview);

    if (previous !== activeView && activeView === views.terminal) {
        activeView.viewport.scrollTo(0, 0);
    }
    const showWorld = !inspectingMap && activeView !== views.terminal && !activeView.viewport.hidden;
    main.classList.toggle("in-play", playingGame);
    main.classList.toggle("in-world", showWorld);
    main.classList.toggle("inspecting-map", inspectingMap);
    main.classList.toggle("inspecting-monsters", inspectingMap && context.sortByExp !== undefined);
    main.classList.toggle("in-game-panel", inGamePanel);
    main.classList.toggle("intro", intro);
    main.classList.toggle("in-store", !!menu?.store);
    mainView.classList.toggle("shop-view", !!menu?.store && !menu.store.home && !menu.store.inspectOnly);
    const visual = menu?.card?.visual ?? context.detail?.visual;
    renderHeading(viewTitle, getViewTitle({ character, outcome }), openPanel ? undefined : visual);
    zoom.hidden = activeView.viewport.hidden || !!overview;
    if (previous !== activeView) {
        if (activeView === views.target && !returningToTarget) {
            activeView.zoom = views.map.zoom;
        }
        centerPending = true;
    }
}

function updateScreenContents() {
    const splash = mode === "splash";
    const birthStats = !!context.birthStats;
    const reviewing = mode === "birth-review";
    const character = (mode === "character" || reviewing || openPanel === "character") && !!context.character;
    const victory = mode === "victory";
    const outcome = isOutcomeScreen();
    const results = isResultsScreen();
    const intro = splash && !openPanel;

    splashScreen.hidden = !intro;
    if (splash) angbandVersion.textContent = context.version;
    characterScreen.hidden = !character;
    document.querySelector("#birth-review").hidden = !reviewing;
    characterPanel.hidden = !character || reviewing;
    const inlineVitals = !characterPanel.hidden && !(playingGame && world);
    if (inlineVitals && vitalValues.parentElement !== characterPanel) hudTabs.before(vitalValues);
    else if (!inlineVitals && vitalValues.parentElement !== vitals) vitals.append(vitalValues);
    victoryScreen.hidden = !victory;
    outcomeSummary.hidden = !outcome;
    resultsList.hidden = mode !== "results-list";
    resultsFile.hidden = mode !== "results-file";

    updateDetailsScreen();
    helpScreen.hidden = mode !== "help";
    const textEntry = isTextEntry(mode);
    const writingText = mode === "text";
    if (mode !== "character") characterNameEditor.hidden = true;
    main.classList.toggle("text-entry", writingText);
    main.classList.toggle("inscribing", writingText && !!context.inscription);
    birthStatsScreen.hidden = !birthStats || !!openPanel;
    nameScreen.hidden = mode !== "name";
    textScreen.hidden = !writingText;

    const fullScreen = textEntry || !detailsScreen.hidden || character || splash ||
        birthStats || victory || results || !helpScreen.hidden;
    const inGamePanel = context.postmortem || !!openPanel || character || mode === "history" || !!menu?.options ||
        mode === "option-number" || outcome || victory || results || !!menu?.title || mode === "retire";
    return { fullScreen, inGamePanel, intro, character, outcome };
}

function controlsHelp() {
    const content = document.createDocumentFragment();
    const heading = document.createElement("h3");
    heading.textContent = "Touch controls";
    content.append(heading);
    const sections = [
        ["Movement & exploration",
            "Drag on the map to preview one of eight directions. Lift to walk or drag beyond the outer ring and lift to run. Pull back inside the ring to walk again. Change direction while holding. Return to the center circle and lift to cancel without taking a turn.",
            "You can also choose Menu → Commands → Start running, then swipe in a direction or tap Cancel.",
            "Tap Explore to start exploring. Tap Actions to walk to the nearest known staircase in either direction. On a staircase, use Actions to go up or down.",
            "To stop running or exploring, tap Stop, touch anywhere on the screen, or press Esc or a direction key. A swipe or direction key stops you without taking a step."],
        ["Map & zoom",
            "Drag with two fingers to move the map. Pinch to zoom."],
        ["Actions & commands",
            "Tap Actions for available commands. Open Menu → Commands for the full list or Menu → Keyboard to enter keys on screen.",
            "When asked for a direction, swipe on the map. To act on your own grid, tap Here when available. For a chest there, look for Open here or Disarm here.",
            "Use Actions → Fire to choose ammunition and aim manually. Nearest changes only the target. Fire at nearest target uses the first compatible stack in your quiver. In Quiver, choose Set as default for arrows, bolts or shots to use a specific stack instead. If it becomes unavailable, Fire nearest asks before using another stack. Clear default restores quiver order. Defaults stay on this device."],
        ["Shortcuts",
            "Tap Shortcuts → + Add shortcut to add a command, spell or item. Tap a shortcut to use it. Fire and Throw still let you aim. Tap a dimmed shortcut to see why it is unavailable.",
            "The key beside an item or spell shows its base command. For example, r starts Read a scroll. Tap the shortcut to read that specific scroll.",
            "Tap Add & pin to add a pinned shortcut. You can also add shortcuts from an item's details or a spell's description.",
            "Tap ⋯ beside a shortcut or hold the shortcut to show its actions. Pin up to two shortcuts. They follow the list order.",
            "With a shortcut pinned, swipe left or right across either row of game controls to switch between basic actions and pinned shortcuts. Shortcuts, Actions, Repeat and Explore stay in place.",
            "Use ↑ or ↓ to move a shortcut within its group. Tap the trash icon to remove it or Undo to restore it. Changes are saved automatically."],
        ["Targeting & looking",
            "Tap a monster or use ‹ and › to target it. Use Details to inspect it.",
            "Tap an empty grid to target it. Swipe or tap an arrow to move one grid at a time and target that location, even under a monster. If the action requires a monster, the cursor must be on one.",
            "Choose Direction to aim from your character. Swipe or tap an arrow to set the direction. Choose Location to return to the previous grid, or tap the map to select a new one.",
            "Confirm to act or tap Cancel to stop aiming. Choosing the nearest target action acts immediately.",
            "In Look, use ‹ and › to cycle through interesting locations or tap an arrow to find one in that direction.",
            "Choose Free to move one grid at a time. Choose Interesting to return to the nearest interesting location. Center returns to your character in free mode.",
            "Drag to move the map. Tap a grid to examine it. Tapping an interesting location switches to interesting mode. Other grids switch to free mode.",
            "Choose “Walk to” to follow a known route to the selected grid."],
        ["Character & effects",
            "Open Menu → Character to review your character, change your name or save a character dump.",
            "Choose the Effects tab to review your active effects."],
        ["Monsters & items",
            "Tap the eye icon to open the Monster list or Item list. In the Monster list, tap Sort by exp to sort by experience.",
            "Tap an entry with a known location to center the map on it. When available, choose Details to inspect it or “Walk to” to follow a route there."],
        ["Menus & navigation",
            "Tap the three horizontal lines to open Menu. Tap a map message to see recent messages. Tap the expand icon or choose Message recall from Menu. Use the magnifying glass in Message recall or Knowledge to search.",
            "The map shows up to three lines of messages, newest at the bottom. Messages dim after your next turn, even during automatic movement. ×N counts consecutive repeats.",
            "Tap a menu row to select it. The current selection is highlighted. Dimmed actions are unavailable. A right arrow opens another page. Tap ⋯ for item actions.",
            "Use the up and down arrows in a panel heading to expand or collapse it. Item and spell pickers, visible lists and map details remember their size."],
        ["Interface settings",
            `Open Menu → Controls to choose a control layout. Right-handed places Actions and Shortcuts on the right. Left-handed moves them to the left and the map buttons to the right. Adjust Run swipe radius to change how far you drag to start running. Tap Reset to restore ${defaultRunDistance} px.`,
            "Use Theme to change the interface colors and Tiles to switch between ASCII and graphical tiles."],
        ["Saves & transfers",
            "Choose Menu → Save and quit before transferring a character. In Save slots, use Export save beside the character to save a copy.",
            "Original save shares only the character. Transfer ZIP keeps the matching random artifact set when available. Check the ZIP contents before sharing. Monster memory includes discoveries from all characters.",
            "In PocketAngband choose Import and select the ZIP directly, a save, lore.txt, or both files. Choose Skip memory for a ZIP or Use save only for separate files to skip the merge. Undo Monster memory merge keeps all characters and is available until memory changes.",
            "For Angband 4.2.6 on desktop, extract the ZIP first. Put the save in the save folder and any random artifact file in archive. Never overwrite another set. Back up your existing lore.txt before replacing it or you will lose local discoveries.",
            "Delete save permanently removes the selected save from this device."]
    ];
    for (const [title, ...instructions] of sections) {
        const section = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = title;
        section.append(summary);
        for (const text of instructions) {
            const paragraph = document.createElement("p");
            paragraph.textContent = text;
            section.append(paragraph);
        }
        content.append(section);
    }
    return content;
}

function renderHelpFile(page) {
    const source = context.help?.[page];
    const commands = page === "commands";
    const content = document.createDocumentFragment();
    for (const paragraph of (source?.trim() || "Help unavailable.").split(/\n\s*\n/)) {
        const lines = paragraph.split(/\r?\n/).map(line => line.trim());
        if (lines.length === 2 && /^(=+|-+)$/.test(lines[1])) {
            const heading = document.createElement(lines[1][0] === "=" ? "h3" : "h4");
            heading.textContent = lines[0];
            content.append(heading);
            if (commands && heading.tagName === "H3") {
                const hint = document.createElement("p");
                hint.textContent = "Open Menu → Character for character details.";
                content.append(hint);
            }
            continue;
        }
        const definitions = lines.map(line => line.match(/^(\S{1,3}) {2,}(.+?)(?: {2,}(\S{1,3}) {2,}(.+))?$/));
        if (definitions.every(Boolean)) {
            const list = document.createElement("dl");
            for (const [, first, firstText, second, secondText] of definitions) {
                for (const [key, description] of [[first, firstText], [second, secondText]]) {
                    if (!key || description === "-") continue;
                    const row = document.createElement("div");
                    const term = document.createElement("dt");
                    const definition = document.createElement("dd");
                    term.textContent = key;
                    definition.textContent = description;
                    row.append(term, definition);
                    list.append(row);
                }
            }
            content.append(list);
        } else {
            const text = document.createElement("p");
            text.textContent = lines.join(" ");
            content.append(text);
        }
    }
    helpContent.replaceChildren(content);
}

function showHelpPage(page) {
    const previous = helpPage;
    if (page && !previous) helpIndexScroll = helpScreen.scrollTop;
    helpPage = page;
    helpIndex.hidden = !!page;
    helpContent.hidden = !page;
    if (page === "controls") helpContent.replaceChildren(controlsHelp());
    else if (page) renderHelpFile(page);
    else helpContent.replaceChildren();
    helpScreen.scrollTop = !page && previous ? helpIndexScroll : 0;
    const previousButton = !page && helpButtons.find(button => button.dataset.helpPage === previous);
    (previousButton || helpScreen).focus({ preventScroll: true });
}

function backFromHelp() {
    if (helpPage) showHelpPage();
    else sendInput({ type: "key", code: keyCode("Escape") });
}

for (const button of helpButtons)
    button.addEventListener("click", () => showHelpPage(button.dataset.helpPage));

function selectListEntry(selection) {
    const previous = context.listSelection?.mapButton;
    previous?.removeAttribute("aria-current");
    if (previous?.hasAttribute("aria-expanded")) previous.setAttribute("aria-expanded", "false");
    context.listSelection = selection;
    selection.mapButton?.setAttribute("aria-current", "true");
    if (selection.mapButton?.hasAttribute("aria-expanded")) selection.mapButton.setAttribute("aria-expanded", "true");
    centerPending = true;
    draw();
}

function openListDetails(selection) {
    selectListEntry(selection);
    selection.listExpanded = inspectionExpanded;
    selection.listScroll = visibleListScreen.scrollTop;
    selection.reading = true;
    if (selection.detail === undefined)
        worker.postMessage({ type: "list-details", row: selection.index, request });
    updateDetailsScreen();
}

function closeInspectionPanel() {
    inspectionPanel.hidden = true;
    inspectionExpanded = false;
    main.classList.remove("inspection-expanded");
}

function inspectionKey() {
    if (context.mapDetail) return "map-details";
    const list = context.sortByExp === undefined ? "visible-items" : "visible-monsters";
    return context.listSelection?.reading ? list + "-details" : list;
}

function updateDetailsScreen() {
    const { detail, list, listSelection, mapDetail, prompt, sortByExp } = context;
    const readingEntry = listSelection?.reading ? listSelection : undefined;
    const reading = !!(readingEntry || mapDetail);
    const opening = reading && listDetailsScreen.hidden;
    detailsScreen.hidden = !!list || reading || detail === undefined;
    if (!detailsScreen.hidden) renderItemDescription(detailsScreen, detail);
    listDetailsScreen.hidden = !reading;
    visibleListScreen.hidden = !list || reading;
    monsterSort.hidden = visibleListScreen.hidden || sortByExp === undefined;
    if (visibleListScreen.hidden && listDetailsScreen.hidden) {
        if (!inspectionPanel.hidden) closeInspectionPanel();
        return;
    }
    if (inspectionPanel.hidden || opening) inspectionExpanded = menuExpanded(inspectionKey(), inspectionExpanded);
    inspectionPanel.hidden = false;
    inspectionToggle.hidden = false;
    if (sortByExp !== undefined) updateKeyButton(confirmKey, reading ? "Back" : "Close", "Escape");
    if (mapDetail) inspectionTitle.textContent = `${mapDetail.monsterName ?? prompt} · ${mapDetail.location}`;
    else inspectionTitle.textContent = readingEntry?.title ?? prompt;
    if (reading) {
        renderDescription(listDetailsScreen, readingEntry ? readingEntry.detail ?? "Loading…" : detail);
        if (opening) {
            listDetailsScreen.scrollTop = 0;
            listDetailsScreen.focus({ preventScroll: true });
        }
    } else if (renderedList !== list) renderVisibleList(list);
    updateInspectionToggle();
}

function renderVisibleList(list) {
    renderedList = list;
    const tiles = graphicsModes.get(context.graphicsMode);
    const colors = textColors(context.palette);
    visibleListScreen.replaceChildren(...list.map(({ text, location, symbol, symbolAttr, color, cell, object }, index) => {
        if (location === undefined) {
            const heading = document.createElement("p");
            heading.className = "visible-list-heading";
            heading.textContent = text;
            if (color) heading.style.color = gameTextColor(color);
            return heading;
        }
        const row = document.createElement("div");
        row.className = "visible-list-row";
        const entry = document.createElement(cell ? "button" : "div");
        entry.className = "visible-list-entry";
        const title = cell ? `${text} · ${location}` : text;
        const detailsButton = document.createElement("button");
        detailsButton.type = "button";
        detailsButton.className = "visible-list-details";
        detailsButton.textContent = "Details";
        detailsButton.setAttribute("aria-label", `Details: ${title}`);
        const selection = { cell, title, index, mapButton: cell ? entry : undefined, detailsButton };
        if (cell) {
            entry.type = "button";
            entry.setAttribute("aria-label", `Show on map: ${title}`);
            entry.addEventListener("click", () => {
                if (request === undefined || context.list !== list) return;
                if (!inspectionExpanded && entry.getAttribute("aria-expanded") === "true") {
                    entry.setAttribute("aria-expanded", "false");
                    return;
                }
                if (inspectionExpanded) {
                    inspectionExpanded = false;
                    updateInspectionToggle();
                }
                selectListEntry(selection);
                row.scrollIntoView({ block: "nearest" });
            });
        }
        detailsButton.addEventListener("click", () => {
            if (request !== undefined && context.list === list) openListDetails(selection);
        });
        const glyph = document.createElement("span");
        glyph.className = "visible-list-symbol";
        glyph.setAttribute("aria-hidden", "true");
        const tile = tiles?.atlas && tileAt(tiles, symbolAttr, symbol);
        if (tile) {
            styleTerminalTile(glyph, tiles, tile);
        } else {
            glyph.textContent = String.fromCodePoint(symbol);
            styleGlyph(glyph, colors[symbolAttr % colors.length]);
        }
        const name = document.createElement("span");
        name.className = "visible-list-name";
        name.textContent = text;
        if (color) {
            entry.classList.add("game-ink");
            name.style.color = gameTextColor(color);
        }
        const distance = document.createElement("span");
        distance.className = "visible-list-location";
        distance.textContent = location;
        entry.append(glyph, name, distance);
        row.append(entry);
        if (object && cell) {
            const actions = document.createElement("div");
            actions.className = "visible-item-actions";
            entry.setAttribute("aria-expanded", "false");
            if (cell.walkTo) {
                const walk = makeInput("walk-to", index, "Walk to");
                walk.setAttribute("aria-label", `Walk to ${title}`);
                actions.append(walk);
            }
            actions.append(detailsButton);
            row.append(actions);
        } else row.append(detailsButton);
        return row;
    }));
    visibleListScreen.scrollTop = 0;
}

function updateExpandButton(button, title, expanded) {
    button.setAttribute("aria-expanded", String(expanded));
    const action = expanded ? "Collapse" : "Expand";
    button.setAttribute("aria-label", `${title} ${action}`);
}

function updateInspectionToggle() {
    if (inspectionPanel.hidden) return;
    main.classList.toggle("inspection-expanded", inspectionExpanded);
    const wasHidden = hud.hidden;
    updateHudVisibility();
    if (wasHidden && !hud.hidden) renderHudSummary(world);
    const screen = visibleListScreen.hidden ? listDetailsScreen : visibleListScreen;
    inspectionToggle.setAttribute("aria-controls", screen.id);
    updateExpandButton(inspectionToggle, inspectionTitle.textContent, inspectionExpanded);
}

inspectionToggle.addEventListener("click", () => {
    if (inspectionToggle.hidden || inspectionToggle.disabled || request === undefined) return;
    const monsters = context.sortByExp !== undefined;
    const screen = visibleListScreen.hidden ? listDetailsScreen : visibleListScreen;
    const scroll = monsters ? screen.scrollTop : 0;
    inspectionExpanded = !inspectionExpanded;
    saveMenuExpansion(inspectionKey(), inspectionExpanded);
    updateInspectionToggle();
    if (!monsters) return;
    const owner = visibleListScreen.hidden ? context.listSelection : context;
    if (inspectionExpanded) {
        owner.compactScroll = scroll;
        owner.expandedScroll = screen.scrollTop;
    } else if (scroll === owner.expandedScroll) screen.scrollTop = owner.compactScroll;
    if (!reducedMotion.matches) {
        const offset = inspectionExpanded ? 14 : -14;
        inspectionPanel.animate([{ transform: `translateY(${offset}px)` }, { transform: "none" }],
            { duration: 150, easing: "ease-out" });
    }
});

function menuSymbol({ graphics, attr, symbol, color }) {
    const glyph = document.createElement("span");
    glyph.className = "visible-list-symbol";
    glyph.setAttribute("aria-hidden", "true");
    const tiles = graphicsModes.get(graphics);
    const tile = tiles?.atlas && tileAt(tiles, attr, symbol);
    if (tile) styleTerminalTile(glyph, tiles, tile);
    else {
        glyph.textContent = String.fromCodePoint(symbol);
        styleGlyph(glyph, color);
    }
    return glyph;
}

function lightingVariants(variants) {
    const strip = document.createElement("span");
    strip.className = "lighting-variants";
    strip.setAttribute("role", "img");
    const labels = [];
    for (const variant of variants) {
        const sample = document.createElement("span");
        const glyph = menuSymbol(variant);
        sample.append(glyph, variant.label);
        strip.append(sample);
        const symbol = glyph.textContent === " " ? "space" : glyph.textContent;
        labels.push(symbol ? `${variant.label} ${symbol}` : variant.label);
    }
    strip.setAttribute("aria-label", `Lighting: ${labels.join(", ")}`);
    return strip;
}

function renderHeading(heading, title, visual) {
    heading.textContent = title;
    if (visual) heading.prepend(menuSymbol(visual));
}

function renderPicker() {
    const trade = context.trade;
    const tradeTitle = trade && `${trade.verb} ${trade.item}?${trade.usable ? "" : " (Can't use!)"}`;
    const promptTitle = isFailedSaveQuit() ? "Saving failed" : isRetirement() ? "Retire character and quit" :
        isActionConfirmation() ? "Confirm action" :
        mode === "quantity" && !trade ? context.quantity?.verb || "Quantity" : mode === "rest" ? "Rest" :
        isTextPrompt() ? "Text entry" : undefined;
    const title = tradeTitle || promptTitle || menu?.birth?.title || menu?.selectionTitle || menu?.title || menu?.prompt ||
        menu?.sections?.find((section) => section.active)?.label ||
        (mode === "rest" ? "Rest (0-9999)" : context.prompt?.trim()) || (mode === "quantity" ? terminalLine(0) : "") ||
        (menu ? "Choices" : screenTitles.get(mode));
    const resizable = !!menu || inspectingChoice || !!trade?.description?.codepoints.length;
    picker.classList.toggle("resizable", resizable);
    const showToggle = resizable && statMethodCharacter.hidden;
    if (!showToggle && document.activeElement === pickerToggle) pickerHeading.focus({ preventScroll: true });
    pickerToggle.hidden = !showToggle;
    if (menu?.card) pickerHeading.setAttribute("aria-describedby", "knowledge-card-text");
    else if (menu?.birth) pickerHeading.setAttribute("aria-describedby", "birth-choice");
    else pickerHeading.removeAttribute("aria-describedby");
    renderHeading(pickerHeading, title, menu?.card?.visual);
    if (context.castWarning && context.prepared) {
        const { name, mana, sp, fail, damage, lethal } = context.prepared;
        const cost = document.createElement("span");
        cost.className = "shortcut-warning";
        cost.textContent = `Mana ${mana} · SP ${sp}`;
        pickerPrompt.replaceChildren(name, "\n", cost, ` · Fail ${fail}%`, damage);
        if (lethal) {
            const risk = document.createElement("strong");
            risk.className = "shortcut-warning";
            risk.textContent = " (potentially lethal)";
            pickerPrompt.append(risk);
        }
    } else {
        pickerPrompt.textContent = isFailedSaveQuit() ? "If you quit now, you may lose your latest progress." :
            promptTitle && !isTextPrompt() ? context.prompt || "" : "";
    }
    pickerPrompt.hidden = !pickerPrompt.textContent;
    pickerWarning.textContent = mode === "confirm" && context.castWarning ?
        `${context.castWarning}\nEven if you fail, you may become paralyzed and lose CON. CON loss can be permanent.` : "";
    pickerWarning.hidden = !pickerWarning.textContent;
    pickerToggle.setAttribute("aria-controls", trade ? "trade-details" :
        inspectingChoice ? "picker-description" : "picker-list");
    if (showToggle) updateExpandButton(pickerToggle, title, pickerExpanded);
    renderMenu(menu, inspectingChoice ? context.detail : undefined);
    tradeDetails.hidden = !trade?.description?.codepoints.length;
    renderDescription(tradeDetails.lastElementChild, trade?.description ?? "");
    tradeQuantityLabel.hidden = trade ? trade.fixed : !context.quantity?.verb;
    tradeQuantityLabel.textContent = tradeQuantityLabel.hidden ? "" : trade ? context.prompt :
        `${context.quantity.verb || "Choose"} how many? (max ${context.quantity.maximum})`;
    tradeSummary.classList.toggle("invalid", context.quantity?.valid === false || !!trade && !trade.amount);
    tradeSummary.hidden = !trade || (trade.amount > 0 && trade.price < 0 && trade.verb !== "Give");
    if (context.quantity?.valid === false) {
        tradeSummary.hidden = false;
        tradeSummary.textContent = `Enter a quantity from 0 to ${context.quantity.maximum}.`;
    } else if (!tradeSummary.hidden) {
        if (!trade.amount) tradeSummary.textContent = `Enter a quantity from 1 to ${trade.maximum}.`;
        else if (trade.verb === "Give") tradeSummary.textContent = "You receive no gold.";
        else {
            const balanceLabel = trade.verb === "Buy" ? "Gold Remaining after purchase" :
                trade.verb === "Sell" ? "Gold Remaining after sale" : "Gold Remaining";
            const balance = trade.gold + (trade.verb === "Buy" ? -trade.price : trade.price);
            tradeSummary.textContent = `${balanceLabel}: ${balance} au`;
        }
    }
    editValue.hidden = isTextPrompt() || trade?.fixed || context.value === undefined;
    if (!editValue.hidden) {
        const value = mode === "rest" ? restLabels.get(context.value.trim()) ?? context.value :
            mode === "quantity" && !trade && context.value === "*" ? "All" : context.value;
        const keys = mode === "rest" ? rest : mode === "option-number" ? optionDigits : quantity;
        editValue.htmlFor.value = keys.id;
        editValue.setAttribute("aria-labelledby", tradeQuantityLabel.hidden ? pickerHeading.id : tradeQuantityLabel.id);
        const chars = [...value];
        if (value === context.value && !context.initial && (context.cursor < chars.length || keys === optionDigits)) {
            const caret = document.createElement("span");
            caret.className = "caret";
            caret.setAttribute("aria-hidden", "true");
            editValue.replaceChildren(chars.slice(0, context.cursor).join(""), caret,
                chars.slice(context.cursor).join(""));
        } else {
            editValue.textContent = value || "—";
        }
    }
}

function getViewTitle({ character, outcome }) {
    if (!unavailableScreen.hidden) return "Command unavailable";
    const panelTitle = shortcutGroupName(openPanel) ?? panelTitles[openPanel];
    if (panelTitle !== undefined) return panelTitle;
    if (mode === "save-slots" || showingScores) return "Characters";
    if (isLooking()) return "Look";

    const activeSection = menu?.sections?.find((section) => section.active);
    const menuTitle = menu?.birth?.title ?? menu?.options ?? menu?.selectionTitle ??
        menu?.store?.name ?? menu?.title ?? activeSection?.label;
    if (menuTitle !== undefined && menuTitle !== null) return menuTitle;
    if (menu && !outcome) return "Choices";
    if (mode === "details" && !inspectionPanel.hidden) return inspectionTitle.textContent;
    if (mode === "details" && context.prompt) return context.prompt;
    if (mode === "text" && context.inscription) {
        return context.inscription.scope === "item" ? "Inscribe" : "Auto-inscribe";
    }
    if (mode === "victory") return "Victory";
    if (outcome) return outcomeTitles[context.outcome.kind];

    const resultTitle = context.resultsList?.title ?? context.resultsFile?.title;
    if (resultTitle === "Player history") return "Character history";
    if (resultTitle !== undefined && resultTitle !== null) return resultTitle;
    if (mode === "splash") return "Angband";
    if (mode === "birth-review") return "Review character";
    if (character) return "Character";

    const title = screenTitles.get(mode);
    if (title !== undefined) return title;
    return activeView.title;
}

function stop(message, failed) {
    if (refreshingImport) {
        message = "Import saved. Reopen Characters to refresh the list. Do not import again.";
        refreshingImport = false;
        failed = true;
    }
    closeMonsterRecall();
    stopped = true;
    setImportPending(false);
    if (importSaveDialog.open) importSaveDialog.close();
    exportRow = undefined;
    if (exportSaveDialog.open) exportSaveDialog.close();
    saveErrorDialog.close();
    if (deleteSaveDialog.open) deleteSaveDialog.close();
    if (recoveryDialog.open) recoveryDialog.close();
    playingGame = inspectingChoice = false;
    inventoryView = undefined;
    request = mode = undefined;
    journalDialog.close();
    if (messageDialog.open) messageDialog.close();
    world = menu = undefined;
    context = {};
    mapDirectionAction = undefined;
    openPanel = menuView = menuSection = commandOrigin = panelTrigger = characterEntry = undefined;
    clearPendingInput();
    closeMessagePause();
    clearResultFile();
    keyboardOpen = false;
    updateControls();
    updateView(undefined, undefined);
    status.textContent = message;
    launch.classList.toggle("error", failed);
    launch.hidden = false;
    retry.textContent = failed ? "Try again" : "Save slots";
    retry.hidden = false;
    worker.terminate();
}

document.querySelector("#retry-save").addEventListener("click", () => {
    if (!saveErrorDialog.open || !worker || stopped) return;
    saveErrorDialog.close();
    saveFailure = undefined;
    worker.postMessage({ type: "background-save" });
});

function showSaveError(data) {
    const failure = data.ok ? "memory" : "game";
    if (data.automatic && saveFailure === failure) return;
    saveFailure = failure;
    document.querySelector("#save-error-title").textContent = data.ok ?
        "Could not save Monster memory" : "Could not save the game";
    document.querySelector("#save-error-description").textContent = data.ok ?
        "Your character was saved successfully." :
        "You may lose recent progress if you close the game.";
    if (!saveErrorDialog.open) saveErrorDialog.showModal();
}

function handleWorkerMessage({ data }) {
    switch (data.type) {
        case "command-state":
            if (pendingInput === data.request) {
                commandState = data.text;
                if (data.journal) {
                    context.recentMessages = data.journal.recentMessages;
                    context.turnStart = data.journal.turnStart;
                }
                if (!running && (data.exploring || data.running)) {
                    beginTravel(data.exploring);
                    runningByDirection = data.running && !data.exploring && !data.pathfinding;
                    updateControls();
                    draw();
                } else if (!running && stopTimer === undefined) {
                    updateDangerIndicator();
                    stopTimer = setTimeout(() => {
                        stopAction.hidden = false;
                        updateControls();
                    }, 150);
                }
                if (data.world) {
                    refreshWorldDuringCommand(data.world);
                    updateDangerIndicator();
                }
                updatePrompt();
            }
            break;
        case "frame": {
            const view = views[data.surface];
            view.frame = data;
            if (view === activeView || view === views.terminal) draw();
            break;
        }
        case "waiting": {
            closeMonsterRecall();
            cancelMapSwipe();
            if (menuSection?.closing && data.playing && data.mode !== "command") {
                const page = menuPageId(data.menu) ?? data.mode;
                if (!menuSection.closing.has(page)) {
                    menuSection.closing.add(page);
                    worker.postMessage({ type: "key", code: keyCode("Escape"), request: data.request });
                    break;
                }
                menuSection.closing = undefined;
            }
            if (menuSection?.knowledge && data.mode === "menu" && data.menu?.title === "Knowledge" && !data.menu.search) {
                const row = data.menu.rows.find(row => row.name === menuSection.knowledge && row.enabled);
                if (menuSection.entered || !row) {
                    worker.postMessage({ type: "key", code: keyCode("Escape"), request: data.request });
                } else {
                    menuSection.entered = true;
                    worker.postMessage({ type: "menu-row", code: row.index, request: data.request });
                }
                break;
            }
            let returningPanel, returningScroll;
            if (menuSection) {
                if (!data.playing || data.mode === "command" ||
                    (menuSection.panel === "commands" && !data.menu?.choice)) {
                    if (data.mode === "command" && !menuSection.closing &&
                        (menuSection.panel === "menu" || menuSection.back)) returningPanel = menuSection;
                    menuSection = undefined;
                } else {
                    const previous = menuPageId(menu);
                    const next = menuPageId(data.menu);
                    if (previous !== next) {
                        if (previous) menuSection.scrolls.set(previous, pageList.scrollArea.scrollTop);
                        returningScroll = menuSection.scrolls.get(next);
                    }
                }
            }
            if (data.mode === "message-recall") {
                clearPendingInput();
                closeMessagePause();
                request = data.request;
                openMessageRecall(data.request, data.context.postmortem);
                break;
            }
            if (data.mode === "more") {
                clearTimeout(stopTimer);
                request = data.request;
                launch.hidden = true;
                main.classList.remove("starting");
                showMessagePause(data);
                break;
            }
            const pauseTrigger = closeMessagePause();
            if (data.menu?.useItems !== undefined) {
                if (data.menu.initialUseCategory) {
                    allUseItems = data.menu.rows;
                    controls.style.removeProperty("--picker-height");
                }
                const slot = data.menu.useItems;
                const remembered = preferences.useCategories[slot];
                const selected = data.menu.sections.find(section => section.active);
                const restore = data.menu.sections.find(section => section.id === remembered);
                if (data.menu.initialUseCategory && restore && !restore.active) {
                    worker.postMessage({ type: "menu-section", code: restore.id, request: data.request });
                    break;
                }
                if (!data.menu.initialUseCategory && selected.id !== remembered) {
                    preferences.useCategories = { ...preferences.useCategories, [slot]: selected.id };
                    savePreferences();
                }
            } else allUseItems = undefined;
            const returningToSlots = showingScores && data.mode === "save-slots";
            showingScores = mode === "save-slots" && data.mode === "results-list";
            if (showingScores) slotsScroll = pageList.scrollArea.scrollTop;
            else if (returningToSlots) scoresScroll = resultsList.scrollTop;
            else if (data.mode !== "save-slots") scoresScroll = 0;
            const restoreSaveFocus = (deletingSave || refreshingImport) && data.mode === "save-slots";
            if (data.mode === "save-slots") refreshingImport = false;
            const playFocus = pendingPlayFocus();
            clearPendingInput();
            const wasChoosing = isChoosing();
            const wasInventory = !!menu?.burden;
            if (wasInventory) {
                inventoryView = {
                    section: menu.sections.find((section) => section.active)?.id,
                    scroll: pickerList.scrollArea.scrollTop,
                    row: data.context.inventoryRow ?? menuCursor,
                    expanded: pickerExpanded,
                };
                if (data.menu?.burden && data.menu.sections.some(section => section.active && section.id === inventoryView.section)) {
                    data.context.sectionPreviews ??= context.sectionPreviews;
                }
            }
            if (data.mode === "command" && data.playing && inventoryView?.cancelled) {
                inventoryView.cancelled = false;
                worker.postMessage({ type: "key", code: keyCode(packAction.dataset.key), command: true,
                    request: data.request, mouseAvailable: finePointer.matches });
                break;
            }
            if (data.mode === "command" || data.menu?.store || !data.playing) inventoryView = undefined;
            const returningToInventory = !!data.menu?.burden && !wasInventory && inventoryView &&
                data.menu.sections.some((section) => section.id === inventoryView.section);
            if (returningToInventory) {
                const section = data.menu.sections.find((section) => section.id === inventoryView.section);
                const row = data.menu.rows.find((row) => row.index === inventoryView.row && row.enabled);
                const input = !section.active ? { type: "menu-section", code: section.id } :
                    row && data.menu.cursor !== row.index ? { type: "menu-preview", code: row.index } : undefined;
                if (input) {
                    if (input.type === "menu-preview") inventoryView.sectionPreviews = data.context.sectionPreviews;
                    worker.postMessage({ ...input, request: data.request, mouseAvailable: finePointer.matches });
                    break;
                }
                data.context.sectionPreviews ??= inventoryView.sectionPreviews;
            }
            const returningToTarget = ["aim", "target"].includes(data.mode) && !!context.mapDetail;
            const returningToStock = data.menu?.store && !data.menu.choice &&
                (context.trade || isShopStockChoice(menu));
            if (data.context.trade) {
                data.context.trade.description ??= context.trade?.description;
            }
            const detailsFromChoice = data.mode === "details" && data.context.detail !== undefined && !data.context.list &&
                (wasChoosing || isShopStockChoice(menu) || !!menu?.store?.itemActions);
            inspectingChoice = detailsFromChoice && !data.context.mapDetail;
            const closingKnowledgeSearch = menu?.search && data.menu?.title === "Knowledge" && !data.menu.search;
            if (menu?.summary && data.mode === "details") {
                data.context.knowledgeScroll = pageList.scrollArea.scrollTop;
            }
            if (data.menu?.uniqueFilter !== undefined || context.knowledgeScroll !== undefined) {
                returningScroll = context.knowledgeScroll;
            }
            const changed = !!menu?.search !== !!data.menu?.search || data.mode !== mode || data.menu?.choice !== menu?.choice ||
                menu?.uniqueFilter !== data.menu?.uniqueFilter ||
                (menuSection && menu?.options !== data.menu?.options) ||
                data.menu?.birth?.title !== menu?.birth?.title ||
                data.menu?.title !== menu?.title || !!data.context.outcome !== !!context.outcome;
            if (changed && menu?.birth && !menu.choice) {
                birthScroll.set(menu.id, {
                    cursor: menuCursor, race: menu.birth.race,
                    list: pageList.screen.scrollTop, details: birthPreview.scrollTop, open: birthCard.open,
                });
            }
            const enteringBirthList = changed && data.menu?.birth && !data.menu.choice;
            const savedBirth = enteringBirthList && birthScroll.get(data.menu.id);
            const restoreBirth = savedBirth && savedBirth.cursor === data.menu.cursor &&
                savedBirth.race === data.menu.birth.race;
            if (enteringBirthList) birthCard.open = !!restoreBirth && savedBirth.open;
            if (data.mode === "command" || data.mode === "save-slots") {
                knowledgeStores = false;
                knowledgePositions.clear();
            } else if (menu?.title === "Knowledge" && !pageList.sections.hidden) {
                knowledgePositions.set(knowledgeStores, pageList.items.scrollTop);
            }
            if (data.mode === "save-slots") {
                birthScroll.clear();
                tradeDetails.open = false;
                for (const detail of characterScreen.querySelectorAll("details")) detail.open = false;
            }
            const changedPicker = data.menu?.choice &&
                (data.menu.selectionTitle !== menu?.selectionTitle ||
                    data.menu.prompt !== menu?.prompt || data.context.prompt !== context.prompt);
            const returningList = context.listView && data.menu?.id === context.listView.id ? context.listView : null;
            if (detailsFromChoice) {
                data.context.listView = menu ? {
                    id: menu.id, expanded: pickerExpanded, scroll: activeList.scrollArea.scrollTop,
                } : context.listView;
            } else if (returningToInventory) {
                pickerExpanded = inventoryView.expanded;
            } else if (returningList) pickerExpanded = returningList.expanded;
            else if (changed || changedPicker) {
                pickerExpanded = pickerExpanded && isExpandableList(menu) &&
                    (isExpandableList(data.menu) || (wasInventory && !!data.menu?.choice));
            }
            if (data.context.list) {
                if (mode === "command" && views.map.position) {
                    data.context.listCamera = { zoom: zoomIndex(views.map), ...mapCameraPosition() };
                } else data.context.listCamera = context.listCamera;
            } else if (data.mode === "command" && context.list) {
                if (context.listCamera?.zoom === zoomIndex(views.map)) views.map.restoreCamera = context.listCamera;
                else centerPending = true;
            }
            const finishingNameEdit = !characterNameEditor.hidden;
            characterNameEditor.hidden = true;
            if (mode === "results-file") clearResultFile();
            if (changed) {
                const stayingOnMap = activeView === views.map &&
                    (data.context.worldView || data.context.list ||
                        data.menu?.choice || data.menu?.burden || promptModes.has(data.mode) ||
                        isTextPrompt(data.mode, data.context));
                if (!stayingOnMap || !!data.context.looking !== !!context.looking) centerPending = true;
                keyboardOpen = data.mode === "key";
                openPanel = panelTrigger = undefined;
            }
            if (changed) {
                views.terminal.fit = data.mode === "overview";
                views.terminal.fitKey = undefined;
                views.target.fit = data.mode === "locate";
                views.target.fitKey = undefined;
                views.target.viewport.setAttribute("aria-label", data.mode === "locate" ? "Map sector" :
                    data.context.looking ? "Look" : "Targeting map");
            }
            if (changed && (mode === "retire" || data.mode === "retire")) {
                clearTimeout(retireDelay);
                retireDelay = data.mode === "retire" ? setTimeout(() => {
                    retireDelay = undefined;
                    updateControls();
                }, 500) : undefined;
            }
            resetSectionSlide();
            mode = data.mode;
            if (changed && keyboardOpen) {
                keyboardLayer = 0;
                shifted = false;
                controlKey = false;
                renderKeyboard();
            }
            playingGame = data.playing;
            request = data.request;
            if (data.mode === "save-slots" && importSaveDialog.open && !importingSave) importRequest = request;
            context = data.context;
            if (!context.mapCell?.here) playerActionsTrigger = undefined;
            if (mode === "overview") context.overviewFrame = views.terminal.frame;
            if (mode === "save-slots" || data.menu?.birth?.title === "Choose race") {
                birthNameSource = undefined;
                birthHistoryEdited = false;
                birthHistoryValue.setCustomValidity("");
            }
            mapDirectionAction = undefined;
            if (mode === "name") {
                setNameValue(nameValue, context.value);
                namePrompt.textContent = context.prompt;
            } else if (mode === "text") {
                renderTextEntry();
            }
            if (context.mapCell?.actions) renderMapActions(data.world);
            if (closingKnowledgeSearch) {
                knowledgeSearch.value = "";
                knowledgeLimits.clear();
                knowledgeScroll = 0;
            }
            if (data.menu?.choice && data.menu.title) {
                if (menu?.options || menu?.title === "Quality ignore menu") {
                    data.menu.optionValue = menu.rows.find(row => row.name === data.menu.title)?.price;
                } else if (menu?.id === data.menu.id && menu.title === data.menu.title) {
                    data.menu.optionValue = menu.optionValue;
                }
            }
            if (data.menu?.uniqueFilter === 0) allUniques = data.menu.rows;
            else if (data.menu?.uniqueFilter === undefined) allUniques = undefined;
            menu = data.menu;
            if (returningPanel) {
                openPanel = returningPanel.panel;
                panelTrigger = openMenu;
            }
            deletingSave = false;
            launch.hidden = true;
            main.classList.remove("starting");
            updateView(mode === "command" ? data.world ?? null : data.world ?? world,
                data.region ?? null, returningToTarget);
            if (context.birthStats) renderBirthStats(context.birthStats, changed);
            if (context.outcome) renderOutcome(context.outcome);
            if (context.resultsList) renderResultsList(context.resultsList);
            if (context.resultsFile) renderResultFile(context.resultsFile);
            if (mode === "command" && world) renderQuickActions(world);
            if (returningPanel || shortcutGroups.has(openPanel)) renderActionsPanel();
            if (mode === "character" || mode === "birth-review") renderCharacter();
            if (changed && isTextEntry(mode)) {
                views.terminal.viewport.scrollTo(0, 0);
            }
            updateControls();
            if (returningToSlots) {
                pageList.scrollArea.scrollTop = slotsScroll;
            } else if (showingScores) {
                resultsList.scrollTop = scoresScroll;
            }
            if (restoreSaveFocus || returningToSlots) focusSelectedSave(restoreSaveFocus);
            restoreExportFocus();
            if (returningToTarget) targetInspect.focus({ preventScroll: true });
            if (isTextEntry(mode) && matchMedia("(pointer: fine)").matches) {
                const field = mode === "name" ? nameValue : activeTextField();
                field.focus({ preventScroll: true });
                if (!context.multiline) field.select();
            }
            if (pauseTrigger && document.activeElement === document.body) {
                pauseTrigger.focus({ preventScroll: true });
            }
            if (changed && context.trade?.verb === "Buy" && pageList.state?.store) {
                const { stockIndex } = context.trade;
                renderHeading(viewTitle, pageList.state.store.name);
                renderStoreSummary(pageList.summary, pageList.state, stockIndex);
                highlightMenuRow(pageList.rows, stockIndex);
                const selected = pageList.rows.querySelector('[data-menu-cursor]');
                if (selected) scrollMenuRowIntoView(selected, pageList.scrollArea);
            }
            if (returningToStock) {
                pageList.rows.querySelector('[data-menu-cursor]')?.focus({ preventScroll: true });
            }
            if ((changed || isFailedSaveQuit()) && isChoosing() && !menu && !isTextEntry(mode)) {
                (isRetirement() || isFailedSaveQuit() ? cancelKey : pickerHeading).focus({ preventScroll: true });
            }
            if (changed && mode === "victory") victoryScreen.focus({ preventScroll: true });
            if (changed && mode === "results-list") resultsList.focus({ preventScroll: true });
            if (changed && mode === "results-file") resultsFile.focus({ preventScroll: true });
            if (changed && mode === "help") showHelpPage();
            if (changed && menuSection && !detailsScreen.hidden) {
                detailsScreen.scrollTop = 0;
                detailsScreen.focus({ preventScroll: true });
            }
            if (enteringBirthList) {
                const selected = pageList.rows.querySelector('[data-menu-cursor]');
                selected?.focus({ preventScroll: true });
                if (restoreBirth) {
                    pageList.screen.scrollTop = savedBirth.list;
                    birthPreview.scrollTop = savedBirth.details;
                    lastMenuScrollSize = menuScrollSize(pageList.screen);
                } else {
                    birthPreview.scrollTop = 0;
                    selected?.scrollIntoView({ block: "nearest" });
                }
            } else if (menu?.equipment) {
                positionEquipment(menu);
            } else if (menu?.search) {
                const selected = pageList.rows.querySelector('[data-menu-cursor]');
                (selected ?? knowledgeSearch).focus({ preventScroll: true });
                pageList.scrollArea.scrollTop = pageList.sections.hidden ? knowledgeScroll : knowledgePositions.get(knowledgeStores) ?? 0;
                if (selected) scrollMenuRowIntoView(selected, pageList.scrollArea);
            } else if (closingKnowledgeSearch) {
                knowledgeSearchToggle.focus({ preventScroll: true });
            } else if (changed && menu?.card?.lighting) {
                activeList.rows.firstElementChild.focus({ preventScroll: true });
            } else if (changed && menu?.card && isChoosing()) {
                pickerHeading.focus({ preventScroll: true });
            } else if ((changed || changedPicker) && mode === "menu" &&
                (context.outcome || menu?.title || menu?.choice || menu?.store?.inspectOnly ||
                    (menu && activeList === pickerList) ||
                    (menuSection && menu?.options) || (wasChoosing && menu))) {
                const selected = activeList.rows.querySelector('[data-menu-cursor]') ??
                    outcomeActions.querySelector('[data-menu-cursor]:not([disabled])');
                const fallback = activeList.empty.hidden ? activeList.rows : activeList.empty;
                (selected ?? fallback).focus({ preventScroll: true });
                if (selected && activeList.rows.contains(selected) && menuCursor > 0) {
                    (selected.closest(".described-choice") ?? selected).scrollIntoView({ block: "nearest" });
                }
            }
            if (mode === "character" && finishingNameEdit) characterNameEdit.focus({ preventScroll: true });
            else if (changed && !isChoosing() && !characterScreen.hidden) focusCharacter();
            if (changed && !visibleListScreen.hidden) visibleListScreen.focus({ preventScroll: true });
            if (changed && isGridDirection())
                activeView.viewport.focus({ preventScroll: true });
            if (mode === "command" && !commandOrigin?.back) {
                if (playFocus) playFocus.focus({ preventScroll: true });
                else if (wasChoosing) activeView.viewport.focus({ preventScroll: true });
            }
            if (returningToInventory) {
                const selected = pickerList.rows.querySelector('[data-menu-cursor]');
                (selected ?? pickerHeading).focus({ preventScroll: true });
                pickerList.scrollArea.scrollTop = inventoryView.scroll;
                if (selected) scrollMenuRowIntoView(selected, pickerList.scrollArea);
                lastMenuScrollSize = menuScrollSize(pickerList.scrollArea);
            } else if (returningList) {
                activeList.scrollArea.scrollTop = returningList.scroll;
                lastMenuScrollSize = menuScrollSize(activeList.scrollArea);
            }
            if (!mapCellActions.hidden) {
                mapActionButtons.scrollTop = 0;
                const item = mapCellActions.querySelector("button:enabled:not([hidden])");
                item?.focus({ preventScroll: true });
            }
            if (commandOrigin && (mode === "command" || !playingGame)) {
                if (playingGame && commandOrigin.back) {
                    if (commandOrigin.listButton) {
                        setMapListsOpen(true);
                        commandOrigin.listButton.focus({ preventScroll: true });
                    } else {
                        menuView = commandOrigin.parent;
                        showPanel(commandOrigin.panel, openMenu);
                        restoreActionFocus(actionsScreen.querySelector(`[data-key="${commandOrigin.key}"]`), commandOrigin.scroll);
                    }
                }
                commandOrigin = undefined;
            }
            if (mode === "command" && characterEntry) {
                if (characterEntry.trigger === infoCharacter) {
                    showPanel("menu", openMenu);
                    restoreActionFocus(infoCharacter, characterEntry.scroll);
                } else characterEntry.trigger.focus({ preventScroll: true });
                characterEntry = undefined;
            }
            if (returningPanel) {
                restoreActionFocus(actionsScreen.querySelector(`[data-key="${returningPanel.key}"]`), returningPanel.scroll);
            } else if (menu?.title === "Knowledge" && !menu.search && knowledgePositions.has(knowledgeStores)) {
                pageList.items.scrollTop = knowledgePositions.get(knowledgeStores);
                if (pageList.rows.contains(document.activeElement)) {
                    scrollMenuRowIntoView(document.activeElement, pageList.items);
                }
            } else if (returningScroll !== undefined && !menu?.search && !menu?.equipment) {
                pageList.scrollArea.scrollTop = returningScroll;
                if (menu?.store?.inspectOnly) {
                    const selected = pageList.rows.querySelector('[data-menu-cursor]');
                    if (selected) scrollMenuRowIntoView(selected, pageList.scrollArea);
                }
                lastMenuScrollSize = menuScrollSize(pageList.scrollArea);
            }
            if (mode === "command" && world && !graphicsRestored) {
                graphicsRestored = true;
                if (preferences.tiles !== views.map.frame?.graphicsMode) {
                    void loadTiles(preferences.tiles).then(() => {
                        if (mode === "command" && request !== undefined)
                            sendInput({ type: "set-tiles", code: preferences.tiles });
                    }).catch(console.error);
                }
            }
            break;
        }
        case "shortcut-choices":
            if (data.request === request && data.action === openPanel) renderShortcutChoices(data.rows);
            break;
        case "monster-recall":
            if (monsterDialog.open && data.request === request && data.recall === monsterRecallRequest) {
                if (!data.detail || monsterHealth.disabled) {
                    closeMonsterRecall();
                    break;
                }
                renderDescription(monsterDescription, data.detail);
                monsterDescription.removeAttribute("aria-busy");
                updateMonsterScroll();
            }
            break;
        case "list-details": {
            const selection = context.listSelection;
            if (data.request === request && selection && data.row === selection.index) {
                selection.detail = data.detail ?? "Details unavailable.";
                if (selection.reading) updateDetailsScreen();
            }
            break;
        }
        case "file-download":
            downloadFile(data);
            break;
        case "import-preview": {
            if (!importSaveDialog.open || data.request !== importRequest || data.version !== importPreviewVersion) break;
            selectedSave = importFiles[data.saveIndex] ?? selectedSave;
            attachMemory.hidden = !!data.archive;
            removeMemory.textContent = data.archive ? "Skip memory" : "Use save only";
            removeMemory.hidden = data.archive ? data.saveOnly || (!data.summary && !data.message) : importFiles.length === 1;
            importMemoryActions.hidden = !selectedSave || (attachMemory.hidden && removeMemory.hidden);
            attachMemory.textContent = removeMemory.hidden ? "Add lore.txt" : "Replace lore.txt";
            if (data.message) {
                showImportError(data.message);
                break;
            }
            importSaveStatus.replaceChildren();
            if (data.character) {
                const { name, level, race, className, turns, dead } = data.character;
                const label = document.createElement("bdi");
                label.textContent = name;
                importSaveStatus.append(label, ` · Lv ${level} · ${race} ${className}`);
                if (dead) importSaveStatus.append(" · Dead");
                if (turns >= 0) importSaveStatus.append(` · ${resultNumber.format(turns)} game turn${turns === 1 ? "" : "s"}`);
                if (data.saveOnly) importSaveStatus.append(" · Monster memory excluded");
                if (data.artifactStatus) importSaveStatus.append(document.createElement("br"), data.artifactStatus);
                importReady = true;
                confirmImportSave.textContent = "Import to new slot";
            }
            if (data.summary) {
                const { added, updated, full } = data.summary;
                const changes = !!(added || updated);
                importReady ||= changes;
                if (!data.character) confirmImportSave.textContent = "Merge memory";
                else importSaveStatus.append(document.createElement("br"));
                importSaveStatus.append(changes ?
                    `Merge Monster memory for all characters · ${added} new species · ${updated} updated.` +
                    " You can undo this merge until Monster memory changes." +
                    (full >= 50 ? ` Reveals full details for ${full} species, including possible spoilers.` : "") :
                    "Monster memory is already up to date.");
                if (changes && (context.canRecover || context.previousMemory)) {
                    importSaveStatus.append(" This replaces the previous Monster memory backup.");
                }
            }
            setImportPending(false);
            importSaveStatus.scrollIntoView({ block: "nearest" });
            break;
        }
        case "save-exported":
            prepareSaveExport(data);
            break;
        case "save-imported":
            refreshingImport = true;
            setImportPending(false);
            importSaveDialog.close();
            transferStatus.hidden = false;
            if (!data.slot) {
                transferStatus.textContent = data.recovered ? "Monster memory restored. All characters kept." :
                    "Monster memory merged for all characters.";
                break;
            }
            transferStatus.textContent = `Imported as ${data.slot}.` + (data.merged ? " Monster memory merged." : "");
            preferences.lastSave = data.slot;
            savePreferences();
            break;
        case "save-transfer-error":
            setImportPending(false);
            if (data.request !== undefined) {
                request = data.request;
                updateControls();
            }
            if (importSaveDialog.open) {
                importReady = false;
                setImportPending(false);
                importSaveFile.value = "";
                showImportError(data.message);
                importRequest = data.request;
            } else if (exportSaveDialog.open) {
                exportSaveStatus.textContent = data.message;
                exportSaveStatus.classList.add("error");
            } else deleteSaveError.textContent = data.message;
            break;
        case "saving": {
            closeMonsterRecall();
            clearTimeout(saveNoticeTimer);
            const playFocus = data.automatic ? pendingPlayFocus() : undefined;
            clearPendingInput();
            checkpointFocus = playFocus;
            saving = true;
            updateControls();
            if (!saveStatus.classList.contains("error")) {
                if (!data.automatic) saveStatus.textContent = data.outcome ? "Saving outcome…" : "Saving game…";
                saveStatus.hidden = data.automatic;
            }
            updatePrompt();
            break;
        }
        case "saved": {
            clearTimeout(saveNoticeTimer);
            saving = false;
            if (data.ok && !data.outcome && data.slot && data.characterId) {
                const pending = activeCharacter?.pendingShortcuts;
                if (activeCharacter?.slot === data.slot && pending?.id === data.characterId) {
                    preferences.shortcuts[data.slot] = pending;
                    savePreferences();
                }
                activeCharacter = { slot: data.slot, id: data.characterId };
                if (mode === "command" && world && request !== undefined) renderQuickActions(world);
            } else if (!data.ok && activeCharacter) {
                activeCharacter.pendingShortcuts ??= { ...preferences.shortcuts[activeCharacter.slot] };
            }
            if (data.ok && !data.outcome && data.slot &&
                (preferences.lastSave !== data.slot || preferencesWriteFailed)) {
                preferences.lastSave = data.slot;
                savePreferences();
            }
            const complete = data.ok && data.loreSaved;
            keepSaveWarning = (data.outcome || data.quitting) && !complete;
            updateControls();
            if (!complete && !data.outcome && !data.quitting) {
                saveStatus.hidden = true;
                updatePrompt();
                showSaveError(data);
                break;
            }
            saveFailure = undefined;
            saveErrorDialog.close();
            if (!data.ok) {
                saveStatus.textContent = data.outcome ?
                    "Outcome not saved. An earlier save may still be playable." : "";
            } else if (!data.loreSaved) {
                saveStatus.textContent = data.outcome ? "Outcome saved. Monster memory could not be saved." :
                    "Game saved. Monster memory could not be saved.";
            } else {
                saveStatus.textContent = data.outcome || data.automatic ? "" : "Game saved.";
            }
            saveStatus.classList.toggle("error", !complete);
            saveStatus.hidden = !saveStatus.textContent;
            updatePrompt();
            if (complete && !data.outcome && !data.automatic) saveNoticeTimer = setTimeout(() => {
                saveStatus.hidden = true;
                updatePrompt();
            }, 2000);
            break;
        }
        case "message-recall":
            if (!messageDialog.open || data.recall !== messageRecallRequest) break;
            recalledMessages = (data.entries ?? (world?.lastMessage ? [world.lastMessage] : []))
                .filter(({ text }) => text.trim() && !/^=+$/.test(text.trim()));
            messageSearchToggle.disabled = !recalledMessages.length;
            renderMessageRecall();
            break;
        case "restarting":
            if (importSaveDialog.open) importSaveDialog.close();
            closeMonsterRecall();
            clearPendingInput();
            graphicsRestored = false;
            closeMessagePause();
            playingGame = inspectingChoice = false;
            activeCharacter = undefined;
            showingPins = false;
            shortcutSerials = new WeakMap();
            shortcutPreview = undefined;
            request = mode = world = menu = undefined;
            journalDialog.close();
            if (messageDialog.open) messageDialog.close();
            context = {};
            mapDirectionAction = undefined;
            openPanel = menuView = menuSection = commandOrigin = panelTrigger = characterEntry = undefined;
            keyboardOpen = false;
            saveFailure = undefined;
            saveErrorDialog.close();
            if (!keepSaveWarning) saveStatus.hidden = true;
            keepSaveWarning = false;
            clearResultFile();
            main.classList.add("starting");
            launch.hidden = false;
            status.textContent = "Starting Angband…";
            updateView(null, null);
            updateControls();
            break;
        case "save-deleted":
            deleteSaveStatus.textContent = `Deleted ${data.slot}.`;
            delete preferences.useCategories[data.slot];
            delete preferences.shortcuts[data.slot];
            savePreferences();
            break;
        case "save-delete-error":
            if (data.request !== undefined) {
                deletingSave = false;
                request = data.request;
                updateControls();
                if (mode === "save-slots") focusSelectedSave();
            }
            if (mode === "save-slots") deleteSaveError.textContent = data.message;
            break;
        case "exit":
            if (data.code === 0 && isFailedSaveQuit()) {
                main.classList.add("starting");
                stop("Angband has closed without saving.", false);
                break;
            }
            stop(data.code === 0 ? "Angband has closed." :
                data.message || `Angband exited with code ${data.code}.`, data.code !== 0);
            break;
        case "error":
            stop(data.message, true);
            break;
    }
}

function keyCode(key) {
    return specialKeys.get(key) ?? ([...key].length === 1 ? key.codePointAt(0) : 0);
}

function pendingPlayFocus() {
    const active = document.activeElement;
    if (mode === "run-direction" && (active === activeView.viewport || active === cancelTarget)) return heroActions;
    if (active === document.body && checkpointFocus) return checkpointFocus;
    if (active !== stopAction && !(active === document.body && (running || mode === "run-direction"))) return;
    return exploring ? exploreAction : heroActions;
}

function clearPendingInput() {
    cancelMapSwipe();
    clearTimeout(stopTimer);
    stopTimer = undefined;
    pendingInput = undefined;
    checkpointFocus = undefined;
    running = false;
    runningByDirection = false;
    exploring = false;
    walkingRoute = false;
    commandState = "";
    stopAction.hidden = true;
    stopAction.disabled = false;
}

function beginTravel(explore) {
    running = true;
    exploring = explore;
    walkingRoute = !explore;
    if (exploring) exploreCamera.reset();
}

function sendInput(input) {
    if (request === undefined || saving || deletingSave || stopped || applyingUpdate || !messagePause.hidden ||
        monsterDialog.open) return false;
    if (context.quantity?.valid === false && input.type === "key" && input.code === keyCode("Enter")) return false;
    if (context.trade && input.type === "key") {
        if (input.code === keyCode("Enter") && !context.trade.amount) return false;
        if (context.trade.fixed && ![keyCode("Enter"), keyCode("Escape")].includes(input.code)) return false;
    }
    if (context.birthStats) {
        if (input.type === "key" && input.code === keyCode("Enter")) {
            return submitBirth();
        }
        if (input.type === "key" && input.code === keyCode("*")) input = { type: "random-name" };
        if (input.type === "random-name") randomBirthNamePending = true;
        if (input.type === "submit-name" || (input.type === "key" && input.code === keyCode("Escape"))) {
            birthNameValue.blur();
            birthHistoryValue.blur();
        }
    }

    if (!mapLists.hidden && input.type === "key") {
        const listButton = [...mapListActions.querySelectorAll("[data-key]")].find(button => keyCode(button.dataset.key) === input.code);
        if (listButton) commandOrigin = { listButton };
    }
    setMapListsOpen(false);
    if (!saveStatus.classList.contains("error")) saveStatus.hidden = true;
    shortcutNotice = undefined;
    const movingToCell = input.type === "map-cell" && input.mouse && !input.openMenu && context.mapCell?.canRoute &&
        input.x === context.mapCell?.x && input.y === context.mapCell?.y;
    const explore = mode === "command" && input.type === "key" && input.code === keyCode("p");
    const route = input.type === "walk-to" || (input.type === "map-action" &&
        !!context.mapCell?.actions?.some(action => action.code === input.code && action.stairRoute));
    runningByDirection = (input.type === "quick-action" && input.run) ||
        (mode === "run-direction" && input.type === "key" && input.code !== keyCode("Escape"));
    running = runningByDirection ||
        (movingToCell && world && Math.max(Math.abs(input.x - world.x), Math.abs(input.y - world.y)) > 1);
    if (explore || route) beginTravel(explore);
    playerActionsTrigger = undefined;
    discoveryArrow.hidden = true;
    if (input.type === "walk-to" && (context.list || isLooking())) {
        keyboardOpen = false;
        mode = "command";
        context = { worldView: true };
        centerPending = true;
        updateView();
    }
    if (context.mapCell) {
        context = { ...context, mapCell: undefined };
        mapDirectionAction = undefined;
        draw();
    }
    const back = input.type === "key" && input.code === keyCode("Escape");
    const recallDepth = mode === "confirm" && context.prompt?.trim() === "Set recall depth to current depth?";
    const cancelled = !recallDepth && (back || (mode === "confirm" && input.type === "key" && input.code === keyCode("n")));
    if (menuSection) menuSection.back = back;
    if (input.type === "key" && context.resultsList?.action && input.code === keyCode(context.resultsList.action.key)) {
        comparisonPosition = { top: resultsList.scrollTop,
            open: [...resultsList.querySelectorAll(".equipment-description")].map(card => card.open) };
    }
    if (menu?.equipment) saveEquipmentPosition(input);
    if (commandOrigin) commandOrigin.back = cancelled || mode === "overview" ||
        (mode === "details" && input.type === "key" && input.code === keyCode("Enter"));
    if (inventoryView) inventoryView.cancelled = cancelled &&
        ["text", "quantity", "aim", "target", "direction", "confirm"].includes(mode);
    worker.postMessage({ ...input, request, mouseAvailable: finePointer.matches });
    const openingPlayerActions = input.type === "map-cell" && input.openMenu && input.x === world?.x && input.y === world?.y;
    if (input.type !== "set-tiles" && !openingPlayerActions) {
        context.actionMessages = undefined;
        context.exploreStop = undefined;
    }
    if ((running || mode === "command" || mode === "rest" || isTargeting() || mode === "confirm" ||
        (mode === "menu" && !menu?.store && !menu?.birth && !context.outcome && !menu?.title)) &&
        ["key", "quick-action", "shortcut", "menu-row", "aim-cell", "target-cell", "map-cell", "map-action", "walk-to",
            "open-character"].includes(input.type)) {
        pendingInput = request;
    }
    request = undefined;
    monsterHealth.disabled = true;
    if (mode === "text") textFields.disabled = true;
    swipeActions.disabled = true;
    renderAppUpdate();
    if (mode === "aim" || mode === "target" || exploring) draw();
    if (running || !mapCellActions.hidden || !targetControls.hidden) updateControls();
    updatePrompt();
    updateMapSwipeControls();
    return true;
}

const nameEncoder = new TextEncoder();
let acceptedName;
let nameSelection;
let composingName;

function validName(value) {
    const maxBytes = context.birthStats?.nameMaxBytes ?? context.nameMaxBytes;
    return !/[\p{Cc}\p{Cs}]/u.test(value) && nameEncoder.encode(value).length <= maxBytes;
}

function rememberName(field) {
    acceptedName = field.value;
    nameSelection = [field.selectionStart, field.selectionEnd, field.selectionDirection];
}

function setNameValue(field, value) {
    composingName = undefined;
    field.value = value;
    rememberName(field);
}

function acceptNameEdit(field) {
    if (validName(field.value)) rememberName(field);
    else {
        field.value = acceptedName;
        field.setSelectionRange(...nameSelection);
    }
}

for (const field of [nameValue, birthNameValue, characterNameValue]) {
    field.addEventListener("beforeinput", (event) => {
        if (event.isComposing || composingName === field) return;
        rememberName(field);
        if (!event.cancelable || event.data == null || !["insertText", "insertFromPaste"].includes(event.inputType)) return;
        const [start, end] = nameSelection;
        if (!validName(acceptedName.slice(0, start) + event.data + acceptedName.slice(end))) event.preventDefault();
    });
    field.addEventListener("compositionstart", () => {
        rememberName(field);
        composingName = field;
    });
    field.addEventListener("compositionend", () => {
        if (composingName !== field) return;
        composingName = undefined;
        acceptNameEdit(field);
    });
    field.addEventListener("input", (event) => {
        if (!event.isComposing && composingName !== field) acceptNameEdit(field);
    });
}

birthHistoryValue.addEventListener("input", () => {
    birthHistoryEdited = birthHistoryValue.value !== context.birthStats.history;
    birthHistoryValue.setCustomValidity("");
});
birthForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (context.birthStats) submitBirth();
});
nameScreen.addEventListener("submit", (event) => {
    event.preventDefault();
    if (mode !== "name" || request === undefined) return;
    submitName(nameValue);
});

function submitName(field, history) {
    if (composingName === field) return false;
    if (!validName(field.value) || (field.required && !field.value.trim())) {
        field.focus();
        return false;
    }
    return sendInput({ type: "submit-name", value: field.value, history });
}

function editCharacterName(open) {
    if (open) {
        if (characterNameEdit.hidden || characterNameEdit.disabled || !messagePause.hidden) return;
        setNameValue(characterNameValue, context.value);
    }
    characterNameEditor.hidden = !open;
    updateControls();
    (open ? characterNameValue : characterNameEdit).focus({ preventScroll: true });
}

characterNameEdit.addEventListener("click", () => editCharacterName(true));
characterNameValue.addEventListener("invalid", (event) => {
    event.preventDefault();
    characterNameValue.focus();
});
document.querySelector("#character-name-cancel").addEventListener("click", () => editCharacterName(false));
characterNameEditor.addEventListener("submit", (event) => {
    event.preventDefault();
    if (submitName(characterNameValue)) {
        characterNameValue.blur();
        updateControls();
    }
});

function activeTextField() {
    return context.multiline ? textHistoryValue : textValue;
}

const inscriptionEncoder = new TextEncoder();
let acceptedInscription;
let inscriptionSelection;
let composingInscription = false;

function rememberInscriptionSelection() {
    inscriptionSelection = [textValue.selectionStart, textValue.selectionEnd, textValue.selectionDirection];
}

function rejectsInscription(size) {
    return size > context.textMaxBytes && size >= inscriptionEncoder.encode(acceptedInscription).length;
}

function acceptInscriptionEdit() {
    const size = inscriptionEncoder.encode(textValue.value).length;
    if (rejectsInscription(size)) {
        textValue.value = acceptedInscription;
        textValue.setSelectionRange(...inscriptionSelection);
    } else {
        acceptedInscription = textValue.value;
        confirmText.disabled = size > context.textMaxBytes;
        rememberInscriptionSelection();
    }
}

function renderTextEntry() {
    const { multiline, promptCell, prompt, value, inscription } = context;
    const field = activeTextField();
    textIntro.hidden = !context.textTitle && !inscription;
    textTitle.textContent = context.textTitle ?? "";
    textTitle.hidden = !context.textTitle;
    textValue.hidden = multiline;
    textHistoryValue.hidden = !multiline;
    textPrompt.htmlFor = field.id;
    textPrompt.textContent = prompt?.trim() || (promptCell && terminalLine(promptCell.y, promptCell.x)) || "Text entry";
    field.value = value;
    field.setCustomValidity("");
    setKeyHint(confirmText, multiline ? null : "Enter");
    inscriptionHelp.hidden = !inscription;
    confirmText.disabled = false;
    composingInscription = false;
    if (inscription) {
        acceptedInscription = field.value;
        rememberInscriptionSelection();
        confirmText.disabled = inscriptionEncoder.encode(field.value).length > context.textMaxBytes;
        renderInscriptionHelp(inscriptionHelp, inscription, (key) => {
            const entry = extraCommands.find(([original]) => original === key);
            return entry ? commandKey(entry, inscription.roguelike) : key;
        });
        textIntro.scrollTop = 0;
    }
}

textValue.addEventListener("beforeinput", (event) => {
    if (!context.inscription || composingInscription) return;
    rememberInscriptionSelection();
    if (!event.cancelable || !["insertText", "insertFromPaste"].includes(event.inputType) || event.data == null) return;
    const [start, end] = inscriptionSelection;
    const value = textValue.value.slice(0, start) + event.data + textValue.value.slice(end);
    if (rejectsInscription(inscriptionEncoder.encode(value).length)) {
        event.preventDefault();
    }
});
textValue.addEventListener("compositionstart", () => {
    if (!context.inscription) return;
    rememberInscriptionSelection();
    composingInscription = true;
});
textValue.addEventListener("compositionend", () => {
    if (!composingInscription) return;
    composingInscription = false;
    acceptInscriptionEdit();
});
textValue.addEventListener("input", () => {
    textValue.setCustomValidity("");
    if (context.inscription && !composingInscription) acceptInscriptionEdit();
});
textHistoryValue.addEventListener("input", () => textHistoryValue.setCustomValidity(""));
textScreen.addEventListener("submit", (event) => {
    event.preventDefault();
    if (mode !== "text" || request === undefined) return;
    const field = activeTextField();
    const value = field.value;
    const unsupported = context.multiline ? /(?!\n)[\p{Cc}\p{Cs}]/u : /[\p{Cc}\p{Cs}]/u;
    const overLimit = new TextEncoder().encode(value).length > context.textMaxBytes;
    if (context.inscription && overLimit) return;
    const error = unsupported.test(value) ? "The text contains unsupported characters." :
        overLimit ? "The text is too long." : "";
    if (error) {
        field.setCustomValidity(error);
        field.reportValidity();
        return;
    }
    sendInput({ type: "submit-text", value });
});

function submitBirth() {
    const { historyMaxBytes } = context.birthStats;
    const history = birthHistoryEdited ? birthHistoryValue.value : undefined;
    if (history !== undefined) {
        const error = /(?!\n)[\p{Cc}\p{Cs}]/u.test(history) ? "The history contains unsupported characters." :
            new TextEncoder().encode(history).length > historyMaxBytes ? "The history is too long." : "";
        if (error) {
            birthHistoryValue.setCustomValidity(error);
            birthHistoryValue.reportValidity();
            return false;
        }
    }
    return submitName(birthNameValue, history);
}

const visualViewport = window.visualViewport;
if (visualViewport) {
    const rootStyle = document.documentElement.style;
    const updateVisibleViewport = () => {
        rootStyle.setProperty("--visible-viewport-height", `${visualViewport.height}px`);
        rootStyle.setProperty("--visible-viewport-top", `${visualViewport.offsetTop}px`);
    };
    visualViewport.addEventListener("resize", () => {
        updateVisibleViewport();
        if (document.activeElement === birthHistoryValue || document.activeElement === birthNameValue) {
            document.activeElement.scrollIntoView({ block: "nearest" });
        }
    });
    visualViewport.addEventListener("scroll", updateVisibleViewport);
    updateVisibleViewport();
}

let buttonPress;
let sectionSwipe;
let controlGesture;
let shortcutTap;
let suppressPointerClick = false;

function swipeTabs(target) {
    if (!characterTabs.hidden) {
        const content = showingScores ? resultsList : pageList.screen;
        if (characterTabs.contains(target) || content.contains(target)) return characterTabs;
    }
    if (!characterPanel.hidden && (hudTabs.contains(target) || hudDetails.contains(target))) return hudTabs;
    const { screen, sections, description } = activeList;
    if (!screen.hidden && !sections.hidden && (screen.contains(target) || description.contains(target)) &&
        !target.closest("input, textarea")) return sections;
}

function cancelSectionSwipe() {
    if (!sectionSwipe) return;
    resetSectionSlide();
    sectionSwipe = buttonPress = undefined;
    suppressPointerClick = true;
}

document.addEventListener("pointerdown", (event) => {
    cancelControlGesture();
    cancelSectionSwipe();
    monsterTap = undefined;
    if (!event.isPrimary) return;
    suppressPointerClick = false;
    if (messagePause.hidden && (exploring || runningByDirection) && event.button === 0 && !main.inert) {
        interruptAction(stopAction);
        shortcutTap = undefined;
    } else {
        if (!shortcutTap) return;
        const { x, y, time } = shortcutTap;
        shortcutTap = undefined;
        if (isTargeting() && !confirmTarget.contains(event.target) &&
            !directionCenter.contains(event.target) && !nearest.contains(event.target)) return;
        if (event.timeStamp - time > 350 || Math.hypot(event.clientX - x, event.clientY - y) > 32) return;
    }
    suppressPointerClick = true;
    buttonPress = undefined;
    event.preventDefault();
    event.stopImmediatePropagation();
}, { capture: true });
document.addEventListener("click", (event) => {
    if (!suppressPointerClick || !event.detail) return;
    suppressPointerClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
}, { capture: true });

const inputButton = "button[data-key], button[data-input]";

function canUseControlGesture(button) {
    if (actionsScreen.contains(button)) return openPanel === "shortcuts" && request !== undefined &&
        button.hasAttribute("data-shortcut") && !button.matches(":disabled");
    if (isShortcutPanel() && controlRow.contains(button)) return request !== undefined && !button.matches(":disabled");
    return !openShortcuts.hidden && !openShortcuts.matches(":disabled") && request !== undefined &&
        mode === "command" && !running && !exploring && !walkingRoute && stopAction.hidden &&
        !mapDirectionAction && !world?.quickActions?.commanding && mapSwipeEnabled();
}

function bindMapControl(button, action) {
    button.addEventListener("click", () => {
        const closeLists = !mapLists.hidden && button !== openMapLists;
        const closeKeyboard = !keyboard.hidden && button !== mapKeyboardToggle && (mode === "command" || isLooking());
        if (messagePause.hidden && (!mapCellActions.hidden || closeLists || closeKeyboard)) {
            closeInputPanel();
            button.focus({ preventScroll: true });
        }
        action();
    });
}

async function closeShortcuts() {
    if (shortcutSheet.inert || shortcutSheet.hidden) return;
    const panel = openPanel;
    shortcutSheet.inert = true;
    openShortcuts.setAttribute("aria-expanded", "false");
    const transitions = shortcutSheet.getAnimations();
    if (transitions.length) await Promise.allSettled(transitions.map(animation => animation.finished));
    shortcutSheet.inert = false;
    if (openPanel !== panel) return;
    showPanel();
    openShortcuts.focus({ preventScroll: true });
}

shortcutBackdrop.addEventListener("click", closeShortcuts);
bindMapControl(openShortcuts, () => {
    if (isShortcutPanel()) closeShortcuts();
    else if (canUseControlGesture(openShortcuts)) showPanel("shortcuts", openShortcuts);
});

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let controlSlide;

function clearControlSlide() {
    if (!controlSlide) return;
    for (const animation of controlSlide.animations) animation.cancel();
    controlRow.classList.remove("sliding");
    controlSlide = undefined;
}

function slideControlPages(dx, change) {
    if (reducedMotion.matches) return;
    if (!controlSlide) {
        const current = showingPins ? pinnedShortcuts : quickActionKeys;
        const next = showingPins ? quickActionKeys : pinnedShortcuts;
        const width = current.getBoundingClientRect().width;
        if (!width) return;
        const gap = 2 * parseFloat(getComputedStyle(current).marginInlineEnd);
        controlRow.classList.add("sliding");
        controlSlide = { distance: width + gap, animations: [current, next].map(page => {
            const animation = page.animate([], { duration: 140, easing: "ease-out", fill: "both" });
            animation.pause();
            return animation;
        }) };
    }
    const { distance, animations } = controlSlide;
    const direction = Math.sign(dx) || 1;
    const offset = direction * Math.min(distance, Math.abs(dx));
    const frame = x => ({
        transform: `translateX(${x}px)`,
        clipPath: `inset(0 ${Math.max(0, x)}px 0 ${Math.max(0, -x)}px)`,
    });
    for (const [index, animation] of animations.entries()) {
        const start = index * direction * distance;
        animation.effect.setKeyframes([frame(offset - start), frame((change ? direction * distance : 0) - start)]);
        if (change !== undefined) animation.play();
    }
    if (change !== undefined) animations[0].onfinish = () => {
        if (controlSlide?.animations === animations) clearControlSlide();
    };
}

function cancelControlGesture() {
    if (!controlGesture) return;
    clearControlSlide();
    clearTimeout(controlGesture.timer);
    buttonPress = controlGesture = undefined;
    suppressPointerClick = true;
}

main.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return;
    if (mode === "birth-stats") birthStatsScreen.classList.remove("keyboard-navigation");
    const button = event.target.closest("button");
    buttonPress = button ? { button, request, pointer: event.pointerId } : undefined;
    if (event.pointerType === "touch" && request !== undefined) {
        const tabs = swipeTabs(event.target);
        const active = tabs?.querySelector('[aria-pressed="true"]');
        if (active) {
            resetSectionSlide();
            sectionSwipe = { tabs, active, pointer: event.pointerId, request, x: event.clientX, y: event.clientY };
        }
    }
    const swipe = controlRow.classList.contains("has-pins") && controlRow.contains(event.target) &&
        !isShortcutPanel() && mapCellActions.hidden;
    const target = button ?? (swipe ? controlRow : null);
    if (event.button !== 0 || !target || (!controlRow.contains(target) && !actionsScreen.contains(target)) ||
        !canUseControlGesture(target)) return;
    if (swipe) clearControlSlide();
    const press = controlGesture = { pointer: event.pointerId, request, button: target, swipe, x: event.clientX, y: event.clientY };
    target.setPointerCapture(event.pointerId);
    if (!button?.hasAttribute("data-shortcut")) return;
    press.timer = setTimeout(() => {
        if (controlGesture !== press || press.request !== request || !canUseControlGesture(button)) return;
        cancelControlGesture();
        const index = Number(button.dataset.shortcut);
        if (openPanel !== "shortcuts") showPanel("shortcuts", openShortcuts);
        showShortcutTools(index);
    }, 425);
});

function moveControlGesture(event) {
    if (event.type === "pointerup" && buttonPress?.pointer === event.pointerId) {
        const { button } = buttonPress;
        if ((keyboard.contains(button) || keyboardUtilities.contains(button)) &&
            !button.contains(document.elementFromPoint(event.clientX, event.clientY))) {
            suppressPointerClick = true;
        }
    }
    const press = controlGesture;
    if (press?.pointer !== event.pointerId) return;
    if (press.request !== request || !canUseControlGesture(press.button)) {
        cancelControlGesture();
        return;
    }
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (press.dragging || Math.hypot(dx, dy) > 8) {
        if (!press.swipe || (!press.dragging && Math.abs(dy) > Math.abs(dx))) return cancelControlGesture();
        press.dragging = true;
        clearTimeout(press.timer);
        buttonPress = undefined;
        suppressPointerClick = true;
        if (event.type !== "pointerup") return slideControlPages(dx);
        controlGesture = undefined;
        const change = Math.abs(dx) >= 32 && Math.abs(dx) >= 1.5 * Math.abs(dy) && mapSwipeEnabled();
        slideControlPages(dx, change);
        if (change) {
            showingPins = !showingPins;
            updateControlPages();
        }
    } else if (event.type === "pointerup" && !press.button.contains(document.elementFromPoint(event.clientX, event.clientY))) {
        cancelControlGesture();
    } else if (event.type === "pointerup") {
        clearTimeout(press.timer);
        controlGesture = undefined;
    }
}

let sectionSlide;

function makePreviewButton(row, knowledge = false) {
    const button = makeMenuButton(row);
    if (row.visual) button.prepend(menuSymbol(row.visual));
    if (knowledge || row.opensPage) button.classList.add("opens-page");
    else if (menu.burden && row.enabled) button.classList.add("opens-actions");
    if (knowledge && !row.enabled) {
        const status = document.createElement("small");
        status.textContent = "Unavailable";
        button.append(status);
    }
    if (row.price) {
        const price = document.createElement("span");
        price.className = "price";
        price.textContent = row.price;
        button.append(price);
    }
    return button;
}

function previewMenuItems(next) {
    const id = Number(next.dataset.value);
    const preview = document.querySelector("#menu-list-template").content.cloneNode(true);
    const items = preview.querySelector(".menu-items");
    const rows = preview.querySelector(".menu-rows");
    const empty = preview.querySelector(".menu-empty");
    let entries = context.sectionPreviews?.[id];
    let top = 0;
    if (menu.equipment) {
        const equipment = { ...menu.equipment, properties: Boolean(id), restore: true };
        renderEquipment({ equipment, rows: entries }, { rows, items, empty,
            summary: preview.querySelector(".menu-summary"), sections: preview.querySelector(".menu-sections") });
        top = equipmentPositions.get(equipmentPage(equipment))?.top ?? 0;
    } else {
        const knowledge = next.dataset.input === "knowledge-section";
        if (knowledge) {
            entries = menu.rows.filter(row => (!menu.search || row.sectionOnly) && Boolean(row.group) === Boolean(id) &&
                (context.postmortem || row.name !== "Character history"));
            top = knowledgePositions.get(Boolean(id)) ?? 0;
        } else if (menu.useItems !== undefined) {
            entries = allUseItems.filter(row => !id || row.category === id);
        } else if (menu.uniqueFilter !== undefined) {
            entries = allUniques.filter(row => !id || row.detail === next.textContent);
        }
        if (!entries) return;
        empty.hidden = entries.length > 0;
        empty.textContent = activeList.empty.textContent;
        for (const row of entries) rows.append(makePreviewButton(row, knowledge));
    }
    const { items: current, sections } = activeList;
    let page = items;
    if (menu.equipment) {
        page = document.createElement("div");
        page.className = "menu-screen scroll-menu-items";
        page.append(preview.querySelector(".menu-summary"), items);
        page.style.top = sections.offsetTop + sections.offsetHeight + "px";
    } else {
        page.style.top = current.offsetTop + "px";
    }
    page.classList.add("section-preview");
    page.inert = true;
    if (menu.uniqueFilter !== undefined) page.style.height = current.clientHeight + "px";
    current.after(page);
    items.scrollTop = top;
    return page;
}

function resetSectionSlide() {
    if (!sectionSlide) return;
    const { tabs, animations, line, preview } = sectionSlide;
    sectionSlide = undefined;
    for (const animation of animations) animation?.cancel();
    line.remove();
    tabs.classList.remove("section-sliding");
    if (preview?.classList.contains("section-preview")) preview.remove();
    else if (preview) {
        preview.classList.remove("section-neighbor");
        if (tabs === characterTabs) {
            preview.inert = false;
            if (preview === pageList.screen) preview.classList.remove("save-slots", "scroll-menu-items");
        }
    }
}

function startSectionSlide(swipe, next) {
    const { tabs, active } = swipe;
    let current, preview;
    if (tabs === hudTabs) {
        current = document.getElementById(active.getAttribute("aria-controls"));
        if (next) preview = document.getElementById(next.getAttribute("aria-controls"));
    } else if (tabs === characterTabs) {
        current = showingScores ? resultsList : pageList.screen;
        if (next) {
            preview = showingScores ? pageList.screen : resultsList;
            if (showingScores) preview.classList.add("save-slots", "scroll-menu-items");
            else if (context.scorePreview) renderResultsList(context.scorePreview);
            preview.inert = true;
        }
    } else {
        current = activeList.items;
        if (next) preview = previewMenuItems(next);
    }
    if (preview) {
        preview.classList.add("section-neighbor");
        if (preview === resultsList) resultsList.scrollTop = scoresScroll;
        if (preview === pageList.screen) pageList.items.scrollTop = slotsScroll;
    }
    const from = active.getBoundingClientRect();
    const to = next?.getBoundingClientRect() ?? from;
    const line = document.createElement("div");
    line.className = "section-indicator";
    line.style.left = from.left + "px";
    line.style.top = from.bottom - 3 + "px";
    line.style.width = from.width + "px";
    main.append(line);
    tabs.classList.add("section-sliding");
    const summary = menu?.equipment && !activeList.summary.hidden ? activeList.summary : null;
    const animations = [current, preview, line, summary].map(element => {
        if (!element) return;
        const animation = element.animate([], { duration: 150, easing: "ease-out", fill: "both" });
        animation.pause();
        return animation;
    });
    sectionSlide = { tabs, next, preview, animations, line, from, to, width: current.offsetWidth };
}

function slideSections(swipe, next, dx, released, change) {
    if (!sectionSlide || sectionSlide.next !== next) {
        resetSectionSlide();
        startSectionSlide(swipe, next);
    }
    const slide = sectionSlide;
    const { animations, width, from, to } = slide;
    const direction = dx < 0 ? -1 : 1;
    const offset = next ? direction * Math.min(Math.abs(dx), width) : Math.tanh(dx / 72) * 14;
    const frame = x => ({
        transform: `translateX(${x}px)`,
        clipPath: `inset(0 ${Math.max(0, x)}px 0 ${Math.max(0, -x)}px)`,
    });
    const indicator = progress => ({
        transform: `translate(${(to.left - from.left) * progress}px, ${(to.bottom - from.bottom) * progress}px) scaleX(${1 + (to.width / from.width - 1) * progress})`,
    });
    const end = change ? direction * width : 0;
    for (const [index, animation] of animations.entries()) {
        if (!animation) continue;
        const start = index === 1 ? direction * width : 0;
        animation.effect.setKeyframes(index === 2 ?
            [indicator(Math.abs(offset) / width), indicator(Math.abs(end) / width)] :
            [frame(offset - start), frame(end - start)]);
        if (released) animation.play();
    }
    if (!released) return;
    animations[0].onfinish = () => {
        if (sectionSlide !== slide) return;
        const valid = change && swipe.request === request && swipe.active.getAttribute("aria-pressed") === "true" &&
            next.parentElement === swipe.tabs && !next.closest("[hidden], [inert]");
        if (valid) next.click();
        if (!valid || request !== undefined) resetSectionSlide();
    };
}

function moveSectionSwipe(event) {
    const swipe = sectionSwipe;
    if (swipe?.pointer !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    const released = event.type === "pointerup";
    if (released) sectionSwipe = undefined;
    if (Math.hypot(dx, dy) <= 8 && !sectionSlide) return;
    buttonPress = undefined;
    suppressPointerClick = true;
    swipe.horizontal = Math.abs(dx) >= 1.5 * Math.abs(dy);
    const { tabs, active } = swipe;
    if (swipe.request !== request || tabs !== swipeTabs(event.target) || tabs.closest("[inert]") ||
        active.parentElement !== tabs || active.getAttribute("aria-pressed") !== "true") {
        resetSectionSlide();
        return;
    }
    const step = dx < 0 ? "nextElementSibling" : "previousElementSibling";
    let next = active[step];
    while (next && (next.hidden || next.disabled)) next = next[step];
    const change = next && swipe.horizontal && Math.abs(dx) >= 32;
    if (reducedMotion.matches || !swipe.horizontal) {
        resetSectionSlide();
        if (released && change) next.click();
        return;
    }
    slideSections(swipe, next, dx, released, change);
}

main.addEventListener("pointermove", moveSectionSwipe);
main.addEventListener("pointerup", moveSectionSwipe);
main.addEventListener("pointermove", moveControlGesture);
main.addEventListener("pointerup", moveControlGesture);
main.addEventListener("lostpointercapture", (event) => {
    if (sectionSwipe?.pointer === event.pointerId) cancelSectionSwipe();
    if (controlGesture?.pointer === event.pointerId) cancelControlGesture();
});
main.addEventListener("pointercancel", () => {
    cancelSectionSwipe();
    cancelControlGesture();
    buttonPress = undefined;
});

main.addEventListener("click", (event) => {
    const button = event.target.closest(inputButton);
    if (!button || button.matches(":disabled, [aria-disabled=true]:not([data-shortcut])") || button.closest("[inert]") || (event.detail !== 0 &&
        (buttonPress?.button !== button || buttonPress.request !== request))) return;

    if (button.hasAttribute("data-shortcut")) {
        const fromList = actionsScreen.contains(button);
        if (request === undefined || mode !== "command" || !world?.quickActions || world.quickActions.commanding ||
            running || exploring || walkingRoute || !stopAction.hidden || (fromList ? openPanel !== "shortcuts" :
                openPanel || pinnedShortcuts.hidden)) return;
        const binding = shortcutEntries()[button.dataset.shortcut]?.binding;
        if (!binding) return;
        const reason = commandUnavailableReason(shortcutCommands.get(binding));
        if (reason || button.getAttribute("aria-disabled") === "true") {
            const notice = reason ? shortcutCaption(binding) + " · " + reason : button.title;
            if (fromList) {
                showShortcutFeedback(notice);
                return;
            }
            shortcutNotice = notice;
            updatePrompt();
            clearTimeout(shortcutNoticeTimer);
            shortcutNoticeTimer = setTimeout(() => {
                shortcutNotice = undefined;
                updatePrompt();
            }, 3000);
            return;
        }
        if (binding === "character") {
            if (fromList) showPanel();
            openCharacter(fromList ? openShortcuts : button);
            return;
        }
    }
    if (mode === "help" && button === confirmKey) {
        backFromHelp();
        return;
    }
    if ((button === cancelKey || (button === confirmKey && context.listSelection?.reading)) &&
        closeInputPanel(false)) return;
    if (button === confirmKey && menu) {
        sendInput({ type: "menu-row", code: menuCursor });
        return;
    }
    const key = button.dataset.key;
    if (mapDirectionAction && button === targetHere) {
        chooseMapDirection(5);
        return;
    }
    const controlled = controlKey && keyboard.contains(button) && /^[a-z]$/i.test(key);
    let input;
    if (button.dataset.input === "shortcut") {
        input = { type: "shortcut", id: button.dataset.value };
    } else if (button.dataset.input) {
        input = { type: button.dataset.input, code: Number(button.dataset.value) };
    } else {
        input = { type: "key", code: controlled ? key.charCodeAt(0) & 31 : keyCode(key) };
    }
    if (characterTabs.contains(button) && button.getAttribute("aria-pressed") === "true") return;
    if (button.dataset.knowledge) input.code = keyCode("~");
    if (input.type === "key" && mode === "command" &&
            (playKeys.contains(button) || padActions.contains(button) || mapCellActions.contains(button) ||
                actionsScreen.contains(button) || mapLists.contains(button))) {
        input.command = true;
    }
    if (input.type === "knowledge-section") {
        if (request === undefined || menu?.title !== "Knowledge" || pageList.sections.hidden) return;
        if (knowledgeStores === Boolean(input.code)) return;
        knowledgePositions.set(knowledgeStores, pageList.items.scrollTop);
        knowledgeStores = Boolean(input.code);
        pageList.state = undefined;
        renderMenu(menu);
        pageList.items.scrollTop = knowledgePositions.get(knowledgeStores) ?? 0;
        pageList.sections.children[input.code].focus({ preventScroll: true });
        return;
    }
    if (input.type === "delete-save") {
        openDeleteSave(button, input.code);
        return;
    }
    if (input.type === "import-save") {
        if (mode !== "save-slots" || request === undefined) return;
        importRequest = request;
        importSaveForm.reset();
        importSaveForm.querySelector("details").open = false;
        importMemoryActions.hidden = true;
        confirmImportSave.textContent = "Import";
        importSaveFilename.textContent = "";
        importReady = false;
        importSaveStatus.textContent = "";
        importSaveStatus.classList.remove("error");
        setImportPending(false);
        importSaveDialog.showModal();
        return;
    }
    if (input.type === "recover-memory") {
        if (mode !== "save-slots" || request === undefined || !context.canRecover) return;
        recoveryDialog.dataset.request = request;
        document.querySelector("#recover-effect").textContent = context.wasEmpty ?
            "Clear shared Monster memory, which was empty before the last merge. All characters will be kept." :
            "Restore Monster memory for all characters to just before the last merge. All characters will be kept.";
        button.focus({ preventScroll: true });
        recoveryDialog.showModal();
        return;
    }
    if (["export-save", "export-memory", "export-previous"].includes(input.type)) {
        const previous = input.type === "export-previous";
        const memory = previous ? context.previousMemory : input.type === "export-memory" && context.memory;
        if (mode !== "save-slots" || request === undefined) return;
        if (input.type === "export-save") {
            if (!sendInput(input)) return;
            exportRow = input.code;
        } else if (!memory) return;
        else button.focus({ preventScroll: true });
        clearSaveExport();
        const row = menu.rows.find(row => row.index === input.code);
        document.querySelector("#export-save-title").textContent = previous ? "Export previous memory" :
            memory ? "Export Monster memory" : "Export save";
        exportSaveDialog.querySelector(".save-transfer-description").textContent = previous ?
            "Monster memory has changed since the merge. Export the earlier copy without losing later discoveries." : memory ?
            "All characters share these discoveries. Import this file on another device." :
            "This save contains your character and their progress. Use it in PocketAngband or Angband 4.2.6.";
        document.querySelector("#export-save-character").textContent = row ? saveSlotLabel(row) : "";
        exportSaveStatus.textContent = "Preparing files…";
        exportSaveDialog.showModal();
        if (memory) prepareSaveExport({ original: memory, memoryOnly: true });
        updateControls();
        return;
    }
    if (input.type === "set-tiles") {
        void chooseTiles(input, button);
        return;
    }
    if (input.type === "map-action") {
        const action = context.mapCell?.actions?.find(({ code }) => code === input.code);
        if (!action || request === undefined) return;
        if (action.targets?.length > 1) {
            mapDirectionAction = action;
            updateControls();
            draw();
            cancelTarget.focus({ preventScroll: true });
        } else {
            sendMapAction(action, action.targets?.[0]);
        }
        return;
    }
    if (input.type === "menu-row" && menu?.birth) {
        if (input.code !== menuCursor) sendInput({ type: "menu-preview", code: input.code });
        return;
    }
    const selectingStock = menu?.store && !menu.store.inspectOnly && (!menu.choice || isShopStockChoice(menu));
    if (input.type === "menu-row" && selectingStock) {
        if (request === undefined) return;
        menuCursor = input.code;
        highlightMenuRow(activeList.rows, menuCursor);
    }
    if (menu?.search && input.type === "menu-row") knowledgeScroll = pageList.scrollArea.scrollTop;
    if (input.type === "store-action") input.row = menuCursor;
    if (!sendInput(input)) return;
    if (button.hasAttribute("data-shortcut") && event.detail) shortcutTap = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (button.classList.contains("menu-link") || (openPanel === "commands" && key === "Enter")) {
        menuSection = { panel: openPanel, key, knowledge: button.dataset.knowledge, scroll: actionsScreen.scrollTop, scrolls: new Map() };
    } else if (openPanel) {
        if (openPanel === "commands" || button.classList.contains("retire-action")) {
            commandOrigin = { panel: openPanel, key, scroll: actionsScreen.scrollTop, parent: menuView };
        }
        showPanel();
    }
    if (controlled || (keyboard.contains(button) && shifted && /^[A-Z]$/.test(key) && keyboardLayer === 0)) {
        controlKey = false;
        shifted = false;
        renderKeyboard();
    }
});

function makeButton(label, announcement = label) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-label", announcement);
    return button;
}

function makeKey(key, label = key, announcement = label) {
    const button = makeButton(label, announcement);
    button.dataset.key = key;
    return button;
}

function makeInput(type, code, label) {
    const button = makeButton(label);
    button.dataset.input = type;
    button.dataset.value = code;
    return button;
}

function makeActionCommand(command, roguelike) {
    const key = commandKey(command, roguelike);
    const button = makeKey(key, command[3], command[1]);
    addMenuShortcut(button, key);
    return button;
}

function fireAmmoLabel(ammo, pinned = false) {
    return ammo.warning || ammo.name + "\u00a0×" + ammo.count + (pinned ? ammo.pinDetails ?? ammo.details : ammo.details);
}

function appendItemLabel(element, text, count = "") {
    const note = text.indexOf(" {");
    const description = note < 0 ? text : text.slice(0, note);
    const stats = description.search(/ (?:\([+x-]?\d|\[[+-]?\d)/);
    if (stats < 0) element.append(description);
    else {
        const name = document.createElement("span");
        const combat = document.createElement("span");
        name.className = combat.className = "item-part";
        name.textContent = description.slice(0, stats);
        combat.textContent = description.slice(stats + 1);
        element.append(name, " ", combat);
    }
    if (count) element.append("\u00a0" + count);
    if (note >= 0) {
        const inscription = document.createElement("span");
        inscription.className = "item-inscription";
        inscription.textContent = text.slice(note + 1);
        element.append(" ", inscription);
    }
}

function renderMapActions(state) {
    const { actions, here, walkTo, canFire, canFireNearest, primaryAction } = context.mapCell;
    const buttons = [];
    if (walkTo) buttons.push(makeInput("walk-to", 0, "Walk to"));
    const footer = [closeMapCellActions];
    let primaryButton;
    const menuActions = [...actions].sort((a, b) => a.code - b.code);
    for (const { code, label, key, keySequence, targets, detail } of menuActions) {
        const direction = targets?.length === 1 ? mapDirections[targets[0].direction] : undefined;
        const button = makeInput("map-action", code, direction?.arrow ? `${label} ${direction.arrow}` : label);
        if (direction) button.setAttribute("aria-label", `${label}, ${direction.name}`);
        if (keySequence || key) addMenuShortcut(button, keySequence ?? keyFromCode(key));
        if (detail) {
            const hint = document.createElement("small");
            hint.textContent = detail;
            button.append(hint);
            button.setAttribute("aria-description", detail);
        }
        if (here && key === keyCode(restCommand[0])) footer.push(button);
        else if (code === primaryAction) primaryButton = button;
        else buttons.push(button);
    }
    if (primaryButton) footer.push(primaryButton);
    if (canFire && state) buttons.push(makeActionCommand(fireCommand, state.roguelike));
    if (canFireNearest && state) {
        const button = makeActionCommand(fireNearestCommand, state.roguelike);
        const ammo = state.quickActions?.fireAmmo;
        if (ammo) {
            const label = document.createElement("span");
            const detail = document.createElement("small");
            detail.className = ammo.warning ? "shortcut-warning" : "fire-ammo";
            appendItemLabel(detail, fireAmmoLabel(ammo));
            label.append(button.lastChild, detail);
            button.append(label);
            button.setAttribute("aria-label", fireNearestCommand[1] + " · " + detail.textContent);
        }
        buttons.push(button);
    }
    mapCellActions.setAttribute("aria-label", here ? "Actions" : "Cell actions");
    mapActionButtons.replaceChildren(...buttons);
    mapActionFooter.replaceChildren(...footer);
}

function sendMapAction(action, target) {
    sendInput({ type: "map-action", code: action.code, x: target?.x, y: target?.y });
}

function chooseMapDirection(direction) {
    const target = mapDirectionAction.targets.find((cell) => cell.direction === direction);
    if (target) sendMapAction(mapDirectionAction, target);
}

function mapActionButton(action) {
    return mapCellActions.querySelector(`[data-input="map-action"][data-value="${action.code}"]`);
}

function dismissMapActions() {
    const returnFocus = mapDirectionAction ? mapActionButton(mapDirectionAction) :
        context.mapCell?.here ? heroActions : views.map.viewport;
    if (mapDirectionAction) mapDirectionAction = undefined;
    else {
        playerActionsTrigger = undefined;
        context = { ...context, mapCell: undefined };
    }
    updateControls();
    updatePrompt();
    draw();
    returnFocus?.focus({ preventScroll: true });
}

closeMapCellActions.addEventListener("click", dismissMapActions);

document.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return;
    if (views.map.viewport.contains(event.target) &&
        (!mapLists.hidden || (mode === "command" && !keyboard.hidden))) {
        closeInputPanel();
        event.preventDefault();
        event.stopPropagation();
        return;
    }
    if (!mapLists.hidden && !mapLists.contains(event.target) && !openMapLists.contains(event.target))
        setMapListsOpen(false);
}, { capture: true });

let dismissedMapActionsOnPress = false;
main.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return;
    dismissedMapActionsOnPress = false;
    if (mapCellActions.hidden || mapCellActions.contains(event.target) || heroActions.contains(event.target)) return;
    if (event.target.closest("button:disabled")) return;
    const onMap = views.map.viewport.contains(event.target);
    dismissedMapActionsOnPress = onMap;
    mapDirectionAction = undefined;
    dismissMapActions();
    if (dismissedMapActionsOnPress) {
        event.preventDefault();
        event.stopPropagation();
    }
}, { capture: true });

main.addEventListener("click", (event) => {
    if (dismissedMapActionsOnPress && event.detail) {
        dismissedMapActionsOnPress = false;
        event.preventDefault();
        event.stopPropagation();
    }
}, { capture: true });

function keyBadge(label) {
    const badge = document.createElement("kbd");
    badge.textContent = label;
    badge.setAttribute("aria-hidden", "true");
    return badge;
}

function addMenuShortcut(button, key) {
    const label = keyNames.get(key) ?? key;
    const badge = keyBadge(label);
    if (label.length > 3) badge.className = "wide-key";
    button.prepend(badge);
    button.setAttribute("aria-description", `Shortcut: ${label}`);
}

function keyFromCode(code) {
    if (code === 9) return "Tab";
    if (code === 13) return "Enter";
    if (code === 27) return "Escape";
    return code > 0 && code < 27 ? `Ctrl+${String.fromCharCode(code + 64)}` : String.fromCodePoint(code);
}

function setKeyHint(button, key = button.dataset.key) {
    if (!key) {
        button.querySelector(".key-hint")?.remove();
        button.removeAttribute("aria-description");
        return;
    }
    const label = keyNames.get(key) ?? key;
    let badge = button.querySelector(".key-hint");
    if (!badge) {
        badge = keyBadge(label);
        badge.className = "key-hint";
        button.append(badge);
    } else if (badge.textContent !== label) {
        badge.textContent = label;
    }
    button.setAttribute("aria-description", `Shortcut: ${label}`);
}

function updateKeyButton(button, label, key = button.dataset.key) {
    const text = button.firstChild;
    if (text.data !== label) text.data = label;
    if (button.dataset.key !== key) {
        button.dataset.key = key;
        setKeyHint(button);
    }
}

function updateMapListsDisclosure() {
    openMapLists.setAttribute("aria-expanded", String(!mapLists.hidden));
}

function setMapListsOpen(open) {
    if (mapLists.hidden === !open) return;
    if (open) cancelControlGesture();
    if (open && keyboardOpen) toggleKeyboard();
    mapLists.hidden = mapLists.inert = !open;
    updateMonsterControl();
    updateMapListsDisclosure();
    draw();
}

bindMapControl(openMapLists, () => {
    const open = mapLists.hidden;
    setMapListsOpen(open);
    if (open) mapListActions.querySelector("button:enabled")?.focus({ preventScroll: true });
});

mapLists.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !mapLists.contains(event.relatedTarget) && event.relatedTarget !== openMapLists)
        setMapListsOpen(false);
});

mapListActions.replaceChildren(...visibleListCommands.map(([key, announcement, , label]) => {
    const button = makeKey(key, label, announcement);
    addMenuShortcut(button, key);
    return button;
}));

for (const button of document.querySelectorAll(
    "#play-keys [data-key], #pad-actions [data-key], #target-navigation [data-key], #terminal-keys [data-key], " +
    "#birth-roll-actions [data-key], #name-fields [data-key], #text-fields [data-key], #reset-stats, #target-here, #nearest, #confirm-target"
)) {
    setKeyHint(button);
}
for (const button of directionButtons) {
    const direction = mapDirections.findIndex((entry) => entry?.key === button.dataset.key);
    setKeyHint(button, String(direction));
}
for (const [button, key] of [[closeMapCellActions, "Escape"], [stopAction, "Escape"],
    [cancelTarget, "Escape"], [lookCenter, "p"], [standStillAction, "5"],
    [monsterSort, "x"],
    [messageDialogClose, "Escape"], [cancelImportSave, "Escape"],
    [recoveryDialog.querySelector("button"), "Escape"],
    [deleteSaveDialog.querySelector("button"), "Escape"], [exportSaveDialog.querySelector("form button"), "Escape"],
    [continueMessage, "Enter"], [document.querySelector("#confirm-name"), "Enter"]]) setKeyHint(button, key);

function commandKey([key, , alternative], roguelike) {
    return roguelike && alternative ? alternative : key;
}

monsterCommands.replaceChildren(...monsterCommandsList.map(([key, label, , caption]) => {
    const button = makeInput("quick-action", keyCode(key), caption);
    button.setAttribute("aria-label", label);
    setKeyHint(button, key);
    return button;
}));

function characterShortcuts() {
    if (!activeCharacter) return;
    const saved = activeCharacter.pendingShortcuts ?? preferences.shortcuts[activeCharacter.slot];
    if (saved?.id === activeCharacter.id && Array.isArray(saved.entries)) return saved;
}

function validShortcut(binding) {
    return shortcutCommands.has(binding) || (typeof binding?.id === "string" && typeof binding.label === "string" &&
        typeof binding.action === "string" && typeof binding.missing === "string");
}

function shortcutEntries() {
    return characterShortcuts()?.entries ?? [];
}

function savedShortcut({ id, action, label, missing }) {
    return { id, action, label, missing };
}

function uniqueShortcuts(entries) {
    const unique = new Map();
    for (const entry of entries) {
        const key = entry.binding.id ?? entry.binding;
        const previous = unique.get(key);
        if (!previous) unique.set(key, entry);
        else if (!previous.pin && entry.pin) previous.pin = entry.pin;
    }
    return [...unique.values()];
}

function refreshShortcutBindings() {
    const saved = characterShortcuts();
    const actions = world?.quickActions;
    if (!actions || actions.commanding || !saved?.entries.some(entry => entry.binding.id)) return;
    const available = new Map(actions.shortcuts.map(entry => [entry.id, entry]));
    const tracked = new Map();
    for (const entry of actions.shortcuts) {
        if (entry.serial) tracked.set(entry.action + ":" + entry.serial, entry);
    }
    let changed = false;
    const entries = saved.entries.map(entry => {
        const { binding } = entry;
        if (!binding.id) return entry;
        let serial = shortcutSerials.get(binding);
        for (const merge of actions.merges ?? []) {
            if (serial === merge.from) serial = merge.to;
        }
        let current = (serial && tracked.get(binding.action + ":" + serial)) || available.get(binding.id);
        if (!current && !serial && binding.action === "Throw")
            current = actions.shortcuts.find(choice => choice.alternateId === binding.id);
        if (!current) return entry;
        if (current.id !== binding.id || current.label !== binding.label) {
            entry = { ...entry, binding: savedShortcut(current) };
            changed = true;
        }
        if (current.serial) shortcutSerials.set(entry.binding, current.serial);
        return entry;
    });
    if (changed) {
        saved.entries = uniqueShortcuts(entries);
        if (!activeCharacter.pendingShortcuts) savePreferences();
    }
}

function updateControlPages(visible = !quickActionKeys.hidden || !pinnedShortcuts.hidden,
    disabled = quickActionKeys.disabled && pinnedShortcuts.disabled) {
    const hasPins = pinnedShortcuts.childElementCount > 0;
    if (!visible || !hasPins || disabled) clearControlSlide();
    if (!hasPins) showingPins = false;
    controlRow.classList.toggle("has-pins", visible && hasPins);
    setActions(quickActionKeys, visible && !showingPins, disabled);
    setActions(pinnedShortcuts, visible && showingPins, disabled);
}

function renderQuickActions({ roguelike }) {
    refreshShortcutBindings();
    updateKeyButton(lookAction, "Look", commandKey(spellCommands.look, roguelike));
    const useKey = commandKey(useCommand, roguelike);
    updateKeyButton(useAction, useCommand[3], useKey);
    useAction.setAttribute("aria-keyshortcuts", useKey);
    updateKeyButton(repeatAction, "Repeat", commandKey(repeatCommand, roguelike));
    const entries = shortcutEntries();
    const pins = entries.filter(entry => entry.pin);
    pins.forEach((entry, position) => {
        let button = pinnedShortcuts.children[position];
        if (!button) {
            button = document.createElement("button");
            button.type = "button";
            pinnedShortcuts.append(button);
        }
        renderShortcut(button, entry, entries.indexOf(entry), { pinned: true });
    });
    while (pinnedShortcuts.childElementCount > pins.length) {
        pinnedShortcuts.lastElementChild.remove();
    }
    updateControlPages();
}

function shortcutCaption(binding, label = binding.label) {
    const command = shortcutCommands.get(binding);
    if (command) return command[3] ?? command[1];
    return implicitShortcutActions.has(binding.action) && label.startsWith(binding.action + " ") ?
        label.slice(binding.action.length + 1) : label;
}

function commandUnavailableReason(command) {
    const key = command?.[0];
    const actions = world?.quickActions;
    if (key === stealCommand[0] && !actions?.canSteal) return "Cannot steal";
    if ((key === spellCommands.cast[0] || key === spellCommands.study[0] || key === spellCommands.browse[0]) &&
        !actions?.magic) return "No magic for this class";
    return "";
}

function renderShortcut(element, { binding, pin }, index, { available, pinned = false }) {
    const command = shortcutCommands.get(binding);
    const action = command ?? shortcutCommands.get(shortcutGroups.get(binding.action));
    const key = action && commandKey(action, world.roguelike);
    const choice = available ? available.get(binding.id) :
        world.quickActions?.shortcuts.find(entry => entry.id === binding.id);
    const reason = command ? commandUnavailableReason(command) : choice?.reason ?? binding.missing;
    const fullName = command ? command[1] : choice?.label ?? binding.label;
    const name = pinned && !command && binding.action !== "Cast" ? fullName.split(" {", 1)[0] : fullName;
    const lowMana = choice?.mana > world.sp;
    const lethalDamage = choice?.maxDamage > world.hp;
    const selection = choice?.multiple ? (choice.action === "Cast" ? "Choose book" : "Choose item") : "";
    const cost = lethalDamage ? choice.cost.replace("Self-damage ", "! Self-damage ") : choice?.cost;
    const costs = cost?.split(" · ");
    if (lowMana && costs) costs.splice(1, 0, "SP " + world.sp);
    const ammo = binding === "fire-nearest" ? world.quickActions?.fireAmmo : undefined;
    const fail = choice?.fail === undefined ? "" : choice.fail < 0 ? "? fail" : "Fail " + choice.fail + "%";
    const detail = ammo ? fireAmmoLabel(ammo, pinned) :
        [costs?.join(" · ") ?? choice?.amount, selection, reason, fail].filter(Boolean).join(" · ");
    element.dataset.shortcut = index;
    element.setAttribute("aria-disabled", String(!!reason));
    if (command) {
        element.dataset.key = key;
        delete element.dataset.input;
        delete element.dataset.value;
    } else {
        delete element.dataset.key;
        element.dataset.input = "shortcut";
        element.dataset.value = binding.id;
    }
    const devices = choice?.devices > 1 ? "×" + choice.devices : "";
    const title = [pin ? "Pinned" : "", devices ? name + " " + devices : name, detail].filter(Boolean).join(" · ");
    if (pinned && element.title === title) return;
    element.title = title;
    element.setAttribute("aria-label", title);
    const label = document.createElement("span");
    const caption = shortcutCaption(choice ?? binding, name);
    if (command || binding.action === "Cast") label.textContent = caption;
    else appendItemLabel(label, caption, pinned ? "" : devices);
    if (devices && pinned) label.prepend(devices + "\u00a0");
    element.replaceChildren(label);
    if (!pinned && key) addMenuShortcut(element, key);
    if (!pinned && !command && key) element.setAttribute("aria-description", `${action[1]}: ${key}`);
    if (reason) element.querySelector("kbd")?.classList.add("unavailable");
    if (detail) {
        const status = document.createElement("small");
        const device = ["Aim", "Use", "Zap", "Activate"].includes(binding.action);
        const stacked = ammo || costs || device || reason || selection;
        if (stacked) status.className = "shortcut-cost";
        if (reason || ammo?.warning) status.classList.add("shortcut-warning");
        if (ammo) appendItemLabel(status, detail);
        else if (!stacked) status.textContent = detail;
        else {
            status.classList.add("shortcut-values");
            const parts = costs ?? [choice?.amount];
            if (selection) parts.push(selection);
            if (reason) parts.push(reason);
            if (fail) parts.push(fail);
            for (const part of parts.filter(Boolean)) {
                const value = document.createElement("span");
                const damage = part.startsWith("Self-damage") || part.startsWith("! Self-damage ");
                const mana = part.startsWith("Mana ") || part.startsWith("SP ");
                if ((damage && lethalDamage) || (mana && lowMana)) value.className = "shortcut-warning";
                if (damage) value.classList.add("shortcut-damage");
                value.textContent = part;
                status.append(value);
            }
        }
        if (stacked && !pinned) label.append(status);
        else if (!stacked && pinned) label.prepend(status, " ");
        else element.append(status);
    }
    if (pin && !pinned) element.append(menuIcon("pin"));
}

function shortcutGroupName(action) {
    if (action === "Cast") return world?.quickActions?.spellGroup ?? "Spells";
    if (action === "Fire") return "Fire ammunition";
    return shortcutCommands.get(shortcutGroups.get(action))?.[1];
}

function showShortcutFeedback(message, error = false) {
    shortcutFeedback.hidden = false;
    shortcutFeedback.classList.toggle("error", error);
    shortcutFeedback.replaceChildren(message);
}

function storeShortcuts(entries) {
    if (!activeCharacter || activeCharacter.pendingShortcuts) {
        return "Shortcuts unavailable. Save the game and try again.";
    }
    const { slot, id } = activeCharacter;
    const previous = preferences.shortcuts;
    preferences.shortcuts = { ...previous, [slot]: { id, entries } };
    savePreferences();
    if (preferencesWriteFailed) {
        preferences.shortcuts = previous;
        return "Could not save shortcuts. Check browser storage and try again.";
    }
}

function renderItemDescription(element, detail) {
    if (element.renderedDescription === detail) return;
    renderDescription(element, detail);
    for (const choice of context.shortcuts ?? []) element.append(detailShortcutButton(choice));
}

function detailShortcutButton(choice) {
    const button = makeButton("");
    button.className = "detail-shortcut";
    function update() {
        const saved = shortcutEntries().some(entry => entry.binding.id === choice.id);
        button.classList.remove("error");
        button.disabled = saved;
        button.textContent = (saved ? "Added" : "+ Add shortcut") + " · " + choice.action;
        button.setAttribute("aria-label", (saved ? "Added " : "Add shortcut for ") + choice.label);
    }
    update();
    button.onclick = () => {
        if (request === undefined || !playingGame || !button.isConnected ||
            !(context.shortcuts?.includes(choice) || menu?.rows.some(row => row.shortcut === choice))) return;
        update();
        if (button.disabled) return;
        const error = storeShortcuts([...shortcutEntries(), { binding: savedShortcut(choice) }]);
        if (error) {
            button.classList.add("error");
            button.textContent = error;
            button.setAttribute("aria-label", error);
        } else update();
    };
    return button;
}

function saveShortcuts(entries) {
    if (request === undefined || mode !== "command" || !isShortcutPanel() || actionsScreen.hidden) return false;
    const error = storeShortcuts(entries);
    if (error) {
        showShortcutFeedback(error, true);
        return false;
    }
    shortcutFeedback.hidden = true;
    shortcutUndo = undefined;
    renderQuickActions(world);
    return true;
}

function appendShortcut(pin) {
    if (!shortcutPreview) return;
    const binding = shortcutPreview.command ?? savedShortcut(shortcutPreview.choice);
    const entries = [...shortcutEntries(), { binding }];
    if (pin) {
        const slot = freePin(entries);
        if (!slot) {
            const elements = [...actionsScreen.children];
            const scroll = actionsScreen.scrollTop;
            const details = shortcutDetails.hidden;
            shortcutDetails.hidden = pinShortcut.hidden = assignShortcut.hidden = true;
            shortcutPreview.cancelReplacement = () => {
                delete shortcutPreview.cancelReplacement;
                actionsScreen.replaceChildren(...elements);
                actionsScreen.scrollTop = scroll;
                shortcutDetails.hidden = details;
                pinShortcut.hidden = assignShortcut.hidden = false;
                pinShortcut.focus({ preventScroll: true });
            };
            renderShortcutReplacement(entries, entries.length - 1, true);
            actionsScreen.querySelector("button")?.focus();
            return;
        }
        entries.at(-1).pin = slot;
    }
    finishShortcut(entries, entries.length - 1);
}

function finishShortcut(entries, index) {
    if (!saveShortcuts(entries)) return;
    showPanel("shortcuts", panelTrigger);
    focusShortcut(index)?.classList.add("shortcut-added");
}

addShortcut.onclick = () => showPanel("addShortcut", panelTrigger);

function focusShortcut(index, selector = ".shortcut-run") {
    const row = actionsScreen.querySelector(`.shortcut-row[data-index="${index}"]`);
    const button = row?.querySelector(selector) ?? addShortcut;
    button?.focus({ preventScroll: true });
    (row ?? button)?.scrollIntoView({ block: "nearest" });
    return row;
}

function showShortcutTools(index, mode) {
    const scroll = actionsScreen.scrollTop;
    shortcutTools = mode === "close" ? undefined : { index, mode };
    renderShortcuts();
    actionsScreen.scrollTop = scroll;
    if (mode === "replace") actionsScreen.querySelector("button:enabled")?.focus();
    else focusShortcut(index, ".shortcut-toggle");
}

function removeShortcut(entries, index, neighbor) {
    const next = entries.filter((_, position) => position !== index);
    if (!saveShortcuts(next)) return;
    shortcutUndo = { saved: characterShortcuts(), entries, index };
    const focusIndex = neighbor > index ? neighbor - 1 : neighbor;
    showShortcutTools(focusIndex ?? 0, "close");
    const undo = makeButton("Undo");
    undo.onclick = () => {
        if (!shortcutUndo || characterShortcuts() !== shortcutUndo.saved ||
            JSON.stringify(loadPreferences().shortcuts) !== JSON.stringify(preferences.shortcuts)) {
            showShortcutFeedback("Shortcuts changed. Cannot undo removal.", true);
            return;
        }
        const { entries, index } = shortcutUndo;
        if (saveShortcuts(entries)) showShortcutTools(index);
    };
    showShortcutFeedback("Shortcut removed.");
    shortcutFeedback.append(undo);
}

function freePin(entries) {
    return [1, 2].find(slot => !entries.some(entry => entry.pin === slot));
}

function renderShortcutReplacement(entries, index, adding = false) {
    const title = document.createElement("h3");
    title.textContent = "Replace pinned shortcut";
    const buttons = [];
    entries.forEach(({ binding, pin }, target) => {
        if (!pin) return;
        const prefix = (buttons.length + 1) + " · ";
        const name = shortcutCommands.get(binding)?.[1] ?? binding.label;
        const button = makeButton(prefix + shortcutCaption(binding), prefix + name);
        button.onclick = () => {
            const next = [...entries];
            next[target] = { ...entries[index], pin };
            next[index] = { binding };
            if (adding) finishShortcut(next, target);
            else if (saveShortcuts(next)) showShortcutTools(target);
        };
        buttons.push(button);
    });
    if (!adding) {
        const cancel = makeButton("Cancel");
        cancel.onclick = () => showShortcutTools(index);
        buttons.push(cancel);
    }
    actionsScreen.replaceChildren(title, ...buttons);
}

function renderShortcuts() {
    const entries = shortcutEntries();
    shortcutActions.hidden = shortcutTools?.mode === "replace";
    if (shortcutActions.hidden) return renderShortcutReplacement(entries, shortcutTools.index);
    const pins = [];
    const others = [];
    entries.forEach((entry, index) => {
        if (entry.pin) pins.push(index);
        else others.push(index);
    });
    const available = new Map(world.quickActions.shortcuts.map(choice => [choice.id, choice]));
    const rows = [];
    function appendRow(index, position, group) {
        const entry = entries[index];
        const row = document.createElement("div");
        row.className = "shortcut-row";
        row.dataset.index = index;
        rows.push(row);
        const run = makeButton("");
        run.className = "shortcut-run";
        renderShortcut(run, entry, index, { available });
        const name = run.getAttribute("aria-label");
        const expanded = shortcutTools?.index === index;
        const toggle = makeButton("⋯", "Actions for " + name);
        toggle.className = "shortcut-toggle";
        toggle.setAttribute("aria-expanded", String(expanded));
        toggle.onclick = () => showShortcutTools(index, expanded ? "close" : undefined);
        const main = document.createElement("div");
        main.className = "shortcut-main";
        main.append(run, toggle);
        row.append(main);
        if (!expanded) return;
        const tools = document.createElement("div");
        tools.className = "shortcut-tools";
        const action = entry.pin ? "Unpin" : "Pin";
        const pin = makeButton("", action + " " + name);
        if (entry.pin) pin.className = "unpin";
        pin.append(menuIcon("pin"), action);
        pin.onclick = () => {
            const slot = freePin(entries);
            if (!entry.pin && !slot) return showShortcutTools(index, "replace");
            const next = [...entries];
            next[index] = { binding: entry.binding, pin: entry.pin ? undefined : slot };
            if (saveShortcuts(next)) showShortcutTools(index);
        };
        const moveButton = (direction, target) => {
            const button = makeButton("", "Move " + name + " " + direction);
            button.append(menuIcon(direction));
            button.disabled = target === undefined;
            button.onclick = () => {
                const next = [...entries];
                [next[index], next[target]] = [next[target], next[index]];
                if (saveShortcuts(next)) showShortcutTools(target);
            };
            return button;
        };
        const remove = makeButton("", "Remove " + name);
        remove.append(menuIcon("trash"));
        remove.className = "danger-action";
        const previous = group[position - 1];
        const next = group[position + 1];
        remove.onclick = () => removeShortcut(entries, index, next ?? previous);
        tools.append(pin);
        if (group.length > 1) tools.append(moveButton("up", previous), moveButton("down", next));
        else remove.append("Remove");
        tools.append(remove);
        row.append(tools);
    }

    pins.forEach(appendRow);
    others.forEach(appendRow);
    if (!entries.length) {
        const empty = document.createElement("p");
        empty.className = "menu-summary";
        empty.textContent = "Add commands, spells or items for quick access during a game.";
        rows.push(empty);
    }
    actionsScreen.replaceChildren(...rows);
}

function shortcutGroupButton(panel, label) {
    const button = makeButton(label);
    button.className = "shortcut-choice";
    button.dataset.panel = panel;
    button.setAttribute("aria-controls", actionsScreen.id);
    button.onclick = () => showPanel(panel, panelTrigger);
    return button;
}

function setCommandSearchOpen(open) {
    commandSearch.hidden = !open;
    commandSearchToggle.setAttribute("aria-expanded", String(open));
    commandSearchToggle.setAttribute("aria-label", open ? "Close search" : "Search commands");
    if (!open) commandSearch.value = "";
}

commandSearchToggle.addEventListener("click", () => {
    const opening = commandSearch.hidden;
    const filtered = !!commandSearch.value.trim();
    setCommandSearchOpen(opening);
    if (filtered) commandSearch.oninput();
    (opening ? commandSearch : commandSearchToggle).focus({ preventScroll: true });
});

commandSearch.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.isComposing) event.stopPropagation();
});

function renderCommandList(rows) {
    const header = openPanel === "shortcutCommands" ? shortcutHeader : viewBar;
    header.append(commandSearchToggle, commandSearch);
    commandSearchToggle.hidden = false;
    setCommandSearchOpen(false);
    const empty = document.createElement("div");
    empty.className = "menu-empty";
    empty.setAttribute("role", "status");

    function filterCommands() {
        const query = commandSearch.value.trim().toLowerCase();
        let heading;
        let matched = false;
        for (const row of rows) {
            if (row.tagName === "H3") {
                heading = row;
                heading.hidden = true;
            } else {
                row.hidden = !row.getAttribute("aria-label").toLowerCase().includes(query);
                if (!row.hidden) {
                    matched = true;
                    if (heading) heading.hidden = false;
                }
            }
        }
        if (shortcutPreview?.button.hidden) {
            shortcutPreview.button.removeAttribute("aria-current");
            shortcutPreview = undefined;
            shortcutFeedback.hidden = pinShortcut.hidden = assignShortcut.hidden = true;
        }
        empty.hidden = matched;
        empty.textContent = matched ? "" : "No matching commands.";
        actionsScreen.scrollTop = 0;
    }

    commandSearch.oninput = filterCommands;
    actionsScreen.replaceChildren(...rows, empty);
    filterCommands();
}

function renderShortcutCommands() {
    shortcutDetails.hidden = pinShortcut.hidden = assignShortcut.hidden = true;
    const saved = new Set(shortcutEntries().map(entry => entry.binding));
    const buttons = [];
    for (const [title, entries] of shortcutCommandGroups) {
        const commands = entries.filter(([id]) => !commandUnavailableReason(shortcutCommands.get(id)));
        if (!commands.length) continue;
        const heading = document.createElement("h3");
        heading.textContent = title;
        buttons.push(heading);
        for (const [id] of commands) {
            const command = shortcutCommands.get(id);
            const button = makeButton(command[1]);
            button.dataset.previewKey = commandKey(command, world.roguelike);
            addMenuShortcut(button, button.dataset.previewKey);
            button.className = "shortcut-choice";
            button.disabled = saved.has(id);
            if (button.disabled) button.append(addedMarker());
            button.onclick = () => {
                shortcutPreview?.button.removeAttribute("aria-current");
                shortcutPreview = { button, command: id };
                button.focus({ preventScroll: true });
                button.setAttribute("aria-current", "true");
                pinShortcut.hidden = assignShortcut.hidden = assignShortcut.disabled = false;
                pinShortcut.setAttribute("aria-label", "Add and pin " + command[1]);
                assignShortcut.textContent = "Add";
                assignShortcut.setAttribute("aria-label", "Add " + command[1]);
                showShortcutFeedback(command[1]);
                button.scrollIntoView({ block: "nearest" });
            };
            buttons.push(button);
        }
    }
    renderCommandList(buttons);
}

function renderShortcutEditor() {
    const { shortcuts, magic } = world.quickActions;
    const buttons = [shortcutGroupButton("shortcutCommands", "Commands")];
    if (magic) {
        const spells = shortcutGroupButton("Cast", "Magic");
        spells.disabled = !shortcuts.some(entry => entry.action === "Cast");
        buttons.push(spells);
    }
    const items = shortcutGroupButton("shortcutItems", "Items");
    items.disabled = !shortcuts.some(entry => entry.action !== "Cast");
    buttons.push(items);
    actionsScreen.replaceChildren(...buttons);
}

function renderShortcutLabel(element, row, choice) {
    let label = choice.label.slice(choice.action.length + 1);
    if (row.detail.startsWith("Equipped · ×")) label = label.replace(" (equipped)", "");
    const count = choice.amount.startsWith("×") ? choice.amount : undefined;
    const detail = count ? row.detail.split(" · ").filter(part => part !== count).join(" · ") : row.detail;
    renderMenuLabel(element, { ...row, detail }, label);
    if (count) {
        const amount = document.createElement("span");
        amount.className = "shortcut-count";
        amount.textContent = count;
        element.append(amount);
    }
}

function showShortcutDetails(scroll = actionsScreen.scrollTop) {
    const { row, choice } = shortcutPreview;
    shortcutPreview.list = { elements: [...actionsScreen.children], scroll };
    const summary = document.createElement("div");
    summary.className = "shortcut-option";
    renderShortcutLabel(summary, row, choice);
    const description = document.createElement("div");
    description.className = "detail-text";
    renderDescription(description, row.description ?? "No further information.");
    actionsScreen.replaceChildren(summary, description);
    shortcutDetails.hidden = true;
    actionsScreen.scrollTop = 0;
    actionsScreen.focus({ preventScroll: true });
}

shortcutDetails.addEventListener("click", () => showShortcutDetails());
assignShortcut.addEventListener("click", () => appendShortcut(false));
pinShortcut.addEventListener("click", () => appendShortcut(true));

function addedMarker() {
    const marker = document.createElement("small");
    marker.textContent = "Added";
    return marker;
}

function renderShortcutChoices(rows) {
    const saved = new Set(shortcutEntries().map(entry => entry.binding.id));
    const choices = new Map(world.quickActions.shortcuts.map(entry => [entry.id, entry]));
    const groupBooks = new Set(rows.map(row => row.book)).size > 1;
    const elements = [];
    const selected = shortcutPreview?.choice.id;
    const scroll = shortcutPreview?.list?.scroll;
    let book;
    let initial;
    for (const row of rows) {
        const choice = choices.get(row.id);
        if (choice?.action !== openPanel) continue;
        if (groupBooks && book !== row.book) {
            book = row.book;
            const heading = document.createElement("h3");
            heading.textContent = book;
            elements.push(heading);
        }
        const button = document.createElement("button");
        button.type = "button";
        button.className = "shortcut-choice shortcut-option";
        renderShortcutLabel(button, row, choice);
        if (saved.has(choice.id)) button.append(addedMarker());
        elements.push(button);
        function preview() {
            shortcutPreview?.button.removeAttribute("aria-current");
            shortcutPreview = { button, row, choice };
            button.setAttribute("aria-current", "true");
            pinShortcut.hidden = assignShortcut.disabled = saved.has(choice.id);
            pinShortcut.setAttribute("aria-label", "Add and pin " + choice.label);
            assignShortcut.textContent = assignShortcut.disabled ? "Added" : "Add";
            assignShortcut.setAttribute("aria-label", assignShortcut.textContent + " " + choice.label);
            button.scrollIntoView({ block: "nearest" });
        }
        button.onclick = preview;
        if (!initial || selected === choice.id) initial = preview;
    }
    if (!initial) {
        shortcutPreview = undefined;
        actionsScreen.textContent = "No choices available.";
        return;
    }
    actionsScreen.replaceChildren(...elements);
    shortcutDetails.hidden = assignShortcut.hidden = false;
    initial();
    if (scroll !== undefined && selected === shortcutPreview.choice.id) showShortcutDetails(scroll);
    else shortcutPreview.button.focus({ preventScroll: true });
}

function renderActionsPanel() {
    actionsScreen.scrollTop = 0;
    if (openPanel === "shortcuts") {
        renderShortcuts();
        return;
    }
    if (openPanel === "shortcutCommands") {
        renderShortcutCommands();
        return;
    }
    if (openPanel === "shortcutItems") {
        const groups = [...shortcutGroups.keys()].filter(action => action !== "Cast" &&
            world.quickActions.shortcuts.some(entry => entry.action === action));
        actionsScreen.replaceChildren(...groups.map(action =>
            shortcutGroupButton(action, shortcutGroupName(action))));
        return;
    }
    if (openPanel === "addShortcut") {
        renderShortcutEditor();
        return;
    }
    if (shortcutGroups.has(openPanel)) {
        shortcutDetails.hidden = pinShortcut.hidden = assignShortcut.hidden = true;
        const loading = document.createElement("div");
        loading.className = "menu-summary shortcut-option";
        loading.textContent = "Loading…";
        actionsScreen.replaceChildren(loading);
        worker.postMessage({ type: "shortcut-choices", request, action: openPanel });
        return;
    }
    if (["controls", "theme", "dangerIndicator", "mapZoom"].includes(openPanel)) {
        const theme = openPanel === "theme";
        const layout = openPanel === "controls";
        const mapZoom = openPanel === "mapZoom";
        const preference = mapZoom ? zoomPreference() : layout ? "mapButtonSide" : openPanel;
        const label = document.createElement("h3");
        label.textContent = layout ? "Control layout" : theme ? "Appearance" : panelTitles[openPanel];
        label.hidden = !layout;
        const choices = document.createElement("div");
        choices.className = "setting-choices";
        choices.setAttribute("role", "group");
        choices.setAttribute("aria-label", label.textContent);
        const selected = theme ? atlasTheme.choice : preferences[preference];
        const names = layout ? layoutByMapButtonSide : theme ? themeNames : dangerIndicatorNames;
        const options = mapZoom ? [0, ...mapScales].map(scale => [scale, zoomLabel(scale)]) : Object.entries(names);
        for (const [value, name] of options) {
            const button = makeButton(name);
            if (theme) button.dataset.theme = value;
            button.setAttribute("aria-pressed", String(selected === value));
            button.onclick = () => {
                if (theme) {
                    if (atlasTheme.choice !== value) atlasTheme.set(value);
                    return;
                }
                preferences[preference] = value;
                if (mapZoom) {
                    const view = views.map;
                    view.fit = false;
                    view.zoomLayout = undefined;
                    view.zoomPending = true;
                    if (value) view.zoom = mapScales.indexOf(value);
                    recenterView();
                } else if (layout) main.dataset.mapButtonSide = value;
                else updateDangerIndicator();
                savePreferences();
                for (const choice of choices.children) choice.setAttribute("aria-pressed", String(choice === button));
            };
            choices.append(button);
        }
        actionsScreen.replaceChildren(label, choices);
        if (theme) {
            const button = makeButton(panelTitles.mapZoom);
            button.removeAttribute("aria-label");
            button.dataset.panel = "mapZoom";
            button.setAttribute("aria-controls", actionsScreen.id);
            const current = document.createElement("span");
            current.className = "setting-value";
            current.textContent = zoomLabel(preferences[zoomPreference()]);
            button.append(current);
            button.onclick = () => showPanel("mapZoom", openMenu);
            actionsScreen.append(button);
        }
        if (layout) {
            const row = document.createElement("div");
            row.className = "run-distance";
            const heading = document.createElement("h3");
            const reset = makeButton("Reset", `Reset run swipe radius to ${defaultRunDistance} px`);
            row.append(heading, reset);
            const slider = document.createElement("input");
            Object.assign(slider, { type: "range", ...runDistanceRange, value: preferences.runDistance });
            slider.setAttribute("aria-label", "Run swipe radius");
            const updateDistance = () => {
                heading.textContent = `Run swipe radius · ${slider.value} px`;
                slider.setAttribute("aria-valuetext", `${slider.value} px`);
                reset.disabled = slider.valueAsNumber === defaultRunDistance;
            };
            const saveDistance = () => {
                preferences.runDistance = slider.valueAsNumber;
                savePreferences();
            };
            let previewTimer;
            const showPreview = () => {
                clearTimeout(previewTimer);
                updateDistance();
                runPreview.style.setProperty("--radius", `${slider.value}px`);
                runPreview.style.setProperty("--fraction", slider.valueAsNumber / runDistanceRange.max);
                slider.classList.add("previewing-run");
            };
            const scheduleFade = () => {
                clearTimeout(previewTimer);
                previewTimer = setTimeout(() => slider.classList.remove("previewing-run"), 500);
            };
            slider.oninput = showPreview;
            slider.onpointerup = slider.onpointercancel = slider.onlostpointercapture = scheduleFade;
            slider.onkeyup = slider.onblur = scheduleFade;
            slider.onchange = saveDistance;
            reset.onclick = () => {
                slider.value = defaultRunDistance;
                showPreview();
                scheduleFade();
                saveDistance();
            };
            updateDistance();
            actionsScreen.append(row, slider);
        }
        return;
    }
    const currentGraphics = views.map.frame?.graphicsMode ?? 0;
    if (openPanel === "tiles") {
        const rows = [...graphicsModes].map(([id, { label }]) => {
            const button = makeInput("set-tiles", id, label);
            if (id === currentGraphics) button.setAttribute("aria-current", "true");
            return button;
        });
        setTilesStatus("");
        actionsScreen.replaceChildren(...rows, tilesStatus);
        return;
    }
    if (openPanel === "commands" && world?.quickActions?.commanding) {
        renderCommandList(monsterCommandsList.map(([key, label]) => {
            const button = makeInput("quick-action", keyCode(key), label);
            button.dataset.key = key;
            addMenuShortcut(button, key);
            return button;
        }));
        return;
    }
    const commandButton = (key, label, className) => {
        const button = makeKey(key, label);
        addMenuShortcut(button, key);
        if (className) button.classList.add(className);
        if (className !== "menu-link" && pageCommands.has(label)) button.classList.add("opens-page");
        return button;
    };
    if (openPanel === "menu") {
        const saveExitButton = (key, label, icon) => {
            const button = makeKey(key, label);
            button.className = icon + "-action";
            button.prepend(menuIcon(icon));
            return button;
        };
        const panelButton = (panel, label, value, icon = panel) => {
            const button = makeButton(label);
            button.prepend(menuIcon(icon));
            if (value) {
                button.removeAttribute("aria-label");
                const current = document.createElement("span");
                current.className = "setting-value";
                current.textContent = value;
                button.append(current);
            }
            button.dataset.panel = panel;
            button.setAttribute("aria-controls", actionsScreen.id);
            button.onclick = () => showPanel(panel, openMenu);
            return button;
        };
        const commands = panelButton("commands", "Commands");
        const keys = makeButton(keyboardOpen ? "Hide keyboard" : "Keyboard");
        keys.prepend(keyboardIcon.cloneNode(true));
        keys.setAttribute("aria-controls", keyboard.id);
        keys.disabled = !!mapDirectionAction;
        keys.onclick = () => {
            showPanel();
            toggleKeyboard();
        };
        const light = document.documentElement.dataset.theme === "light";
        const group = (name, ...buttons) => {
            const fieldset = document.createElement("fieldset");
            fieldset.setAttribute("aria-label", name);
            fieldset.append(...buttons);
            return fieldset;
        };
        actionsScreen.replaceChildren(
            mapInfoActions, commands, keys,
            group("Interface",
                panelButton("controls", "Controls", layoutByMapButtonSide[preferences.mapButtonSide]),
                panelButton("dangerIndicator", panelTitles.dangerIndicator, dangerIndicatorNames[preferences.dangerIndicator]),
                panelButton("tiles", "Tiles", graphicsModes.get(currentGraphics).label),
                panelButton("theme", "Theme", themeNames[atlasTheme.choice], light ? "sun" : "moon")),
            group("Game",
                commandButton("=", "Options", "menu-link"), commandButton("~", "Knowledge", "menu-link"),
                commandButton("?", "Help", "menu-link")),
            group("Saving and exiting",
                saveExitButton("Save", "Save", "save"),
                saveExitButton("SaveAndQuit", "Save and quit", "quit"),
                saveExitButton("Q", "Retire character and quit", "retire"))
        );
    } else if (openPanel === "commands") {
        const commands = extraCommands.filter(command => !commandUnavailableReason(command));
        commands.push(["Enter", "All Angband commands"]);
        const rows = commands.map(entry => commandButton(commandKey(entry, world?.roguelike), entry[1]));
        const grouped = [];
        for (const [title, keys] of [
            ["Explore", ["p", ".", "R", "l", "[", "]", "<", ">", "/", "M"]],
            ["Fight", ["m", "f", "v", "h", "*", "s"]],
            ["Items", ["U", "r", "q", "u", "a", "z", "E", "A", "F", "g", "d", "K"]],
            ["Interact", ["+", "T", "D", "o", "c"]],
            ["Other commands", ["G", "b", "S", "n", ":", "Enter"]],
        ]) {
            const heading = document.createElement("h3");
            heading.textContent = title;
            grouped.push(heading, ...rows.filter((_, index) => keys.includes(commands[index][0])));
        }
        renderCommandList(grouped);
    }
}

function activatePanelShortcut(event) {
    if (actionsScreen.inert || event.key === "Tab" || (event.key === "Enter" && event.target !== actionsScreen)) return;
    let shortcut = event.key;
    if (event.ctrlKey || event.metaKey) {
        if (event.shiftKey || (event.metaKey && shortcut.toLowerCase() !== "s")) return;
        shortcut = `Ctrl+${shortcut.toUpperCase()}`;
    }
    const buttons = actionsScreen.querySelectorAll("button[data-key]:enabled, button[data-preview-key]:enabled");
    const button = [...buttons].find(({ dataset }) => {
        const key = dataset.previewKey ?? dataset.key;
        return (keyNames.get(key) ?? key) === shortcut;
    });
    if (!button?.getClientRects().length) return;
    event.preventDefault();
    if (!event.repeat) button.click();
}

function setTilesStatus(message, error = false) {
    tilesStatus.classList.toggle("error", error);
    tilesStatus.textContent = message;
}

async function chooseTiles(input, button) {
    if (input.code === views.map.frame?.graphicsMode) {
        showPanel();
        return;
    }
    const selectionRequest = request;
    const stillChoosing = () => openPanel === "tiles" && actionsScreen.contains(button);
    loadingTiles = button;
    setTilesStatus("Loading tiles…");
    updateControls();
    try {
        await loadTiles(input.code);
        if (stillChoosing()) {
            setTilesStatus("");
            if (request === selectionRequest && sendInput(input)) {
                preferences.tiles = input.code;
                savePreferences();
                showPanel();
            }
        }
    } catch (error) {
        console.error(error);
        if (stillChoosing()) setTilesStatus("Could not load tiles. Try again.", true);
    } finally {
        if (loadingTiles === button) loadingTiles = undefined;
        updateControls();
    }
}

function birthModifierRows(rows) {
    return characterRows(rows.map(({ label, value }) => ({
        label, value: value < 0 ? `−${-value}` : `+${value}`,
    })));
}

function renderBirthCard(birth, statMethod) {
    const { race, className, stats, skills, abilities, hitDie, xpModifier, infravision } = birth;
    const card = statMethod ? statMethodCharacter : birthCard;
    const title = [race, className].filter(Boolean).join(" ");
    if (birthCardBody.parentElement !== card) {
        card.firstElementChild.append(birthChoice, birthDescription);
        card.append(birthCardBody);
    } else if (birthChoice.textContent === title) return;
    birthChoice.textContent = title;
    birthDescription.textContent = birthDescriptions.get(className || race) ?? "";
    birthRaceDescription.textContent = statMethod ? birthDescriptions.get(race) ?? "" : "";
    birthRaceDescription.hidden = !birthRaceDescription.textContent;

    const adjustments = birthModifierRows(stats);
    adjustments.setAttribute("aria-label", className ? "Combined race and class stat adjustments" : "Race stat adjustments");
    stats.forEach(({ value }, i) => {
        if (value) adjustments.children[i].classList.add(value > 0 ? "positive" : "negative");
    });
    birthAdjustments.replaceChildren(adjustments);
    const vitals = [{ label: "Hit die", value: hitDie }, { label: "XP modifier", value: `${xpModifier}%` }];
    if (infravision >= 0) vitals.push({ label: "Infravision", value: `${infravision} ft` });
    birthVitals.replaceChildren(characterRows(vitals));
    birthAbilities.hidden = !abilities.length;
    birthAbilities.querySelector("h3").textContent = className ? "Class abilities" : "Race abilities";
    birthAbilities.querySelector("p").textContent = abilities.join(" · ");
    birthSkills.replaceChildren(birthModifierRows(skills));
    (statMethod ? statMethodCharacter : birthPreview).scrollTop = 0;
}

function renderBirthStats(stats, changed) {
    const { roll } = stats;
    if (changed) birthStatsScreen.classList.remove("keyboard-navigation");
    if (birthNameSource !== stats.name || randomBirthNamePending) {
        setNameValue(birthNameValue, stats.name);
        birthNameSource = stats.name;
        randomBirthNamePending = false;
    }
    const focused = document.activeElement;
    const focusedRow = !changed && birthStatRows.contains(focused) ? focused.closest("button") : null;
    birthStatsScreen.classList.toggle("rolled-stats", !!roll);
    birthIdentity.textContent = `${stats.race} ${stats.className}`;
    birthRollVitals.textContent = roll ? `HP ${roll.hp} · SP ${roll.mana}` : "";
    if (!roll) {
        const spent = stats.rows.reduce((sum, stat) => sum + stat.cost, 0);
        birthPoints.textContent = `Total Cost: ${spent}/${spent + stats.remaining}`;
    }
    if (!birthHistoryEdited && birthHistoryValue.value !== stats.history) birthHistoryValue.value = stats.history;
    birthStatRows.replaceChildren(...stats.rows.map((stat, index) => {
        const row = statRow(stat);
        if (roll) return row;

        row.classList.toggle("current", index === stats.cursor);
        const base = row.querySelector(".stat-base");
        const decrease = makeInput("sell-stat", index, "−");
        decrease.setAttribute("aria-label", `Decrease ${stat.name}`);
        decrease.disabled = !stat.canDecrease;
        const increase = makeInput("buy-stat", index, "+");
        increase.setAttribute("aria-label", `Increase ${stat.name}`);
        increase.disabled = !stat.canIncrease;
        base.prepend(decrease);
        base.append(increase);
        row.insertCell().textContent = stat.cost;
        return row;
    }));
    if (changed) birthStatsScreen.scrollTop = 0;
    if (focusedRow) {
        const row = birthStatRows.children[Number(focusedRow.dataset.value)];
        const button = row?.querySelector(`[data-input="${focusedRow.dataset.input}"]:enabled`);
        (button ?? row?.querySelector("button:enabled"))?.focus({ preventScroll: true });
    }
}

function saveSlotLabel(row) {
    return row.name.replace(/^Use /, "").replace(/^(Slot \d+ · )(\d+)(?= game turns?: )/,
        (_, slot, turns) => slot + resultNumber.format(Number(turns)));
}

function focusSelectedSave(reveal = false) {
    const row = activeList.rows.querySelector('[data-menu-cursor]');
    if (reveal && row) scrollMenuRowIntoView(row, activeList.scrollArea);
    const selected = row ?? menuActions.querySelector('button[data-input="new-game"]');
    (selected ?? activeList.rows).focus({ preventScroll: true });
}

function knowledgeTerm(word) {
    if (/^(known|unknown|seen|unseen|alive|dead|shape|ignored|tried|kills)$/.test(word)) {
        const status = new RegExp("\\b" + word + "\\b");
        return text => status.test(text);
    }
    if (/^\d|\d$/.test(word)) {
        const literal = word.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
        const start = /^\d/.test(word) ? "(?:^|\\D)" : "";
        const end = /\d$/.test(word) ? "(?!\\d)" : "";
        const number = new RegExp(start + literal + end);
        return text => number.test(text);
    }
    return text => text.includes(word);
}

function knowledgeProperties(properties, terms, numbers, path) {
    const values = terms.filter(match => numbers.includes(match) || properties.some(property => match(property.value)));
    const names = terms.filter(match => !values.includes(match) && properties.some(property => match(property.name)));
    const required = terms.filter(match => !match(path) || (names.length && values.includes(match)));
    if (!required.length) return [];

    const matches = properties.filter(({ name, value }) =>
        (!names.length || names.some(match => match(name))) &&
        required.some(match => match(name) || match(value)));
    if (!required.every(match => matches.some(({ name, value }) => match(name) || match(value)))) return;
    return matches.map(property => property.text);
}

function knowledgeResults(rows, query) {
    const words = query.split(/\s+/);
    const terms = words.map(knowledgeTerm);
    const numbers = terms.filter((_, i) => /^[+-]?\d+$/.test(words[i]));
    const kills = numbers.length && words.some(word => /^kills:?$/.test(word));
    const groups = new Map();
    const sections = [];
    let count = 0;
    for (const row of rows) {
        if (row.sectionOnly) sections[row.section] = row;
        if (!row.enabled) continue;
        const section = sections[row.section];
        const group = section.group ?? section.name;
        const name = row.name.toLowerCase();
        const detail = row.detail?.toLowerCase() ?? "";
        if (kills && row.itemDetail && !numbers.every(match => match(row.itemDetail))) continue;
        const path = [name, section.name, detail, row.itemDetail, row.price].join(" ").toLowerCase();
        let properties;
        if (row.properties && !name.includes(query)) {
            properties = knowledgeProperties(row.properties, terms, numbers, path);
            if (!properties) continue;
        } else if (!terms.every(match => match(path))) continue;
        let rank;
        if (name === query) rank = 0;
        else if (detail === query) rank = 1;
        else if (name.startsWith(query)) rank = 2;
        else if (name.includes(query)) rank = 3;
        else rank = 4;
        if (!groups.has(group)) groups.set(group, [[], [], [], [], []]);
        groups.get(group)[rank].push({ row, properties });
        count++;
    }

    const visible = [];
    for (const [group, ranked] of groups) {
        const limit = knowledgeLimits.get(group) ?? (groups.size > 1 ? 5 : knowledgePageSize);
        let remaining = limit;
        for (const matches of ranked) {
            const shown = Math.min(remaining, matches.length);
            for (let i = 0; i < shown; i++) {
                const { row, properties } = matches[i];
                const section = sections[row.section];
                const detail = section.group && !row.sectionOnly ? section.name : row.detail;
                const context = [detail, row.itemDetail, properties?.join(" · ")].filter(Boolean).join(" · ");
                visible.push({ ...row, group, detail: context });
            }
            if (shown < matches.length) {
                visible.push({ group, moreFrom: limit, nextIndex: matches[shown].row.index });
                break;
            }
            remaining -= shown;
        }
    }
    return { visible, count };
}

function menuScrollSize(scrollArea) {
    return { scrollArea, width: scrollArea.clientWidth, height: scrollArea.clientHeight };
}

function highlightMenuRow(rows, index) {
    for (const row of rows.querySelectorAll('[data-input="menu-row"]')) {
        const current = row.dataset.value === String(index);
        row.toggleAttribute("data-menu-cursor", current);
        if (current) row.setAttribute("aria-current", "true");
        else row.removeAttribute("aria-current");
    }
}

function scrollMenuRowIntoView(row, scrollArea, previousTop) {
    if (!scrollArea.clientHeight) return;
    const choice = row.closest(".described-choice");
    const bounds = (choice ?? row).getBoundingClientRect();
    const screen = scrollArea.getBoundingClientRect();
    const top = screen.top + scrollArea.clientTop;
    const bottom = top + scrollArea.clientHeight - (pickerList.screen.contains(row) ? pickerListShadow.offsetHeight : 0);
    const target = Math.max(top, Math.min(previousTop ?? bounds.top, bottom - bounds.height));
    if (Math.abs(bounds.top - target) >= 0.5) scrollArea.scrollTop += bounds.top - target;
}

function animateMenuChoices(choices, previousTops) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const offsets = choices.map((row, i) => previousTops[i] - row.getBoundingClientRect().top);
    choices.forEach((row, i) => {
        const opening = row.classList.contains("described-choice");
        if (!opening && Math.abs(offsets[i]) < 1) return;
        const from = { transform: `translateY(${offsets[i]}px)` };
        if (opening) from.clipPath = `inset(0 0 ${row.lastElementChild.offsetHeight}px)`;
        row.animate([from, { transform: "none", clipPath: "inset(0)" }], { duration: 150, easing: "ease-out" });
    });
}

function renderStoreSummary(summary, { store, rows }, stockIndex) {
    summary.replaceChildren();
    if (!store.home) {
        const gold = document.createElement("strong");
        gold.className = "store-gold";
        gold.textContent = `Gold Remaining: ${store.gold} au`;
        summary.append(gold);
    }
    if (store.owner) {
        const owner = document.createElement("strong");
        owner.textContent = store.owner;
        const status = document.createElement("span");
        status.textContent = store.noSelling ? "Selling disabled" :
            `Shopkeeper’s buying limit: ${store.maxCost} au per item`;
        summary.prepend(owner);
        summary.append(status);
    } else if (stockIndex !== undefined) {
        const price = rows.find(row => row.index === stockIndex)?.price;
        if (price) summary.append(price);
    }
    summary.hidden = !summary.textContent;
}

function renderMenuLabel(button, row, label, birth = false) {
    const description = document.createElement("span");
    const spell = row.spellInfo !== undefined;
    button.classList.toggle("game-ink", !!row.color);
    description.textContent = label;
    if (row.unaffordable) description.style.color = "var(--muted)";
    else if (row.color && (!spell || !button.disabled)) description.style.color = gameTextColor(row.color);
    if (spell) button.classList.add("spell-choice");
    if (row.detail) {
        const detail = document.createElement("small");
        detail.textContent = row.detail;
        if (birth) {
            detail.id = `birth-method-${row.index}-description`;
            button.setAttribute("aria-describedby", detail.id);
        }
        if (row.spellInfo) {
            const info = document.createElement("span");
            info.style.color = gameTextColor(row.color);
            info.textContent = row.spellInfo;
            detail.append(" · ", info);
        }
        description.append(detail);
    }
    button.replaceChildren(description);
}

function makeMenuButton(row, label = row.name, birth = false, ending = false) {
    const button = makeInput("menu-row", row.index, label);
    button.disabled = !row.enabled;
    renderMenuLabel(button, row, label, birth);
    if (ending) setKeyHint(button, keyFromCode(row.key));
    else if (row.key) addMenuShortcut(button, keyFromCode(row.key));
    return button;
}

function equipmentPage({ properties, selection }) {
    return selection >= 0 ? "items" : properties ? "properties" : "slots";
}

function saveEquipmentPosition(input) {
    const { items, rows, summary } = pageList;
    const search = summary.querySelector("input");
    const page = equipmentPage(menu.equipment);
    const previous = equipmentPositions.get(page);
    const groups = new Map([...rows.querySelectorAll("details")].map(group =>
        [group.dataset.group, group.dataset.wasOpen === undefined ? group.open : group.dataset.wasOpen === "true"]));
    const selecting = input.type === "menu-row" || input.type === "menu-preview";
    equipmentPositions.set(page, {
        top: items.scrollTop, groups, search: search?.value,
        cursor: selecting ? input.code : previous?.cursor,
        action: selecting ? input.type : previous?.action
    });
}

function sizeEquipmentHeader() {
    const { items, rows } = pageList;
    const card = rows.querySelector(".equipment-current");
    const pin = card && !card.querySelector('[aria-expanded="true"]') &&
        card.offsetHeight < items.clientHeight / 2;
    card?.classList.toggle("pinned", pin);
    items.style.setProperty("--equipment-offset", pin ? card.offsetHeight + "px" : "");
}

function positionEquipment(state) {
    const { items, rows } = pageList;
    sizeEquipmentHeader();
    const saved = equipmentPositions.get(equipmentPage(state.equipment));
    const selected = saved && rows.querySelector(`[data-input="${saved.action}"][data-value="${saved.cursor}"]`);
    const focus = selected?.getClientRects().length ? selected :
        [...rows.querySelectorAll("button, details:not([open]) > summary")].find(el => el.getClientRects().length);
    (focus ?? rows).focus({ preventScroll: true });
    items.scrollTop = saved?.top ?? 0;
    if (selected && saved.action === "menu-preview" && !selected.closest(".pinned")) {
        selected.scrollIntoView({ block: state.equipment.expanded === saved.cursor ? "start" : "nearest" });
    }
    lastMenuScrollSize = menuScrollSize(items);
}

function equipmentCard(row, state) {
    const { current, expanded, properties, canCompare } = state.equipment;
    const card = document.createElement("div");
    card.className = "equipment-card";
    if (row.index === current) {
        card.classList.add("equipment-current");
        const heading = document.createElement("h3");
        heading.textContent = "Currently equipped";
        card.append(heading);
    }
    const button = makeMenuButton(row);
    button.dataset.input = "menu-preview";
    button.setAttribute("aria-expanded", String(expanded === row.index));
    const label = button.firstElementChild;
    if (row.visual) button.prepend(menuSymbol(row.visual));
    if (row.effects?.length) {
        const effects = document.createElement("small");
        effects.className = "equipment-effects";
        if (properties) {
            const value = document.createElement("strong");
            value.textContent = row.effects[0];
            effects.append(value);
            if (row.effects.length > 1) effects.append(" · ", row.effects.slice(1).join(" · "));
        } else {
            effects.textContent = row.effects.join(" · ");
        }
        label.append(effects);
    }
    card.append(button);
    if (expanded === row.index) {
        const body = document.createElement("div");
        body.className = "detail-text";
        renderDescription(body, state.description || "No further information.");
        card.append(body);
        if (canCompare) {
            const compare = makeInput("menu-row", row.index, "Compare with…");
            compare.className = "opens-page";
            card.append(compare);
        }
    }
    return card;
}

function filterProperties(search, groups, list = pageList) {
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const section of groups) {
        let any = false;
        for (const button of section.querySelectorAll("button")) {
            button.hidden = !button.dataset.name.includes(query);
            if (!button.hidden) any = true;
        }
        section.hidden = !any;
        if (any) ++matches;
        if (query && section.dataset.wasOpen === undefined) section.dataset.wasOpen = String(section.open);
        if (query) section.open = any;
        else if (section.dataset.wasOpen !== undefined) {
            section.open = section.dataset.wasOpen === "true";
            delete section.dataset.wasOpen;
        }
    }
    list.empty.hidden = matches > 0;
    list.items.scrollTop = 0;
}

function renderEquipment(state, list = pageList) {
    const { summary, sections, rows, empty } = list;
    const { selection, current, properties, restore, status } = state.equipment;
    const index = selection < 0;
    const page = equipmentPage(state.equipment);
    if (!restore) {
        if (index) equipmentPositions.clear();
        else equipmentPositions.delete(page);
    }
    const saved = equipmentPositions.get(page);
    sections.setAttribute("aria-label", "Compare equipment");
    summary.replaceChildren();
    rows.replaceChildren();
    const groups = new Map();
    const entries = index && properties ?
        [...state.rows].sort((a, b) => Number(!!b.entryCount) - Number(!!a.entryCount)) : state.rows;
    for (const row of entries) {
        let parent = rows;
        if (row.group) {
            if (!groups.has(row.group)) {
                const group = document.createElement("details");
                group.dataset.group = row.group;
                const title = document.createElement("summary");
                title.textContent = row.group;
                group.append(title);
                group.open = saved?.groups?.get(row.group) ?? (!index && (groups.size === 0 || !row.collapsible));
                groups.set(row.group, group);
                rows.append(group);
            }
            parent = groups.get(row.group);
        }
        if (index) {
            const button = makeMenuButton(row);
            if (properties) button.dataset.name = row.name.toLowerCase();
            else button.classList.add("equipment-slot");
            if (row.visual) button.prepend(menuSymbol(row.visual));
            const count = document.createElement("span");
            count.className = "knowledge-count";
            count.textContent = row.entryCount;
            button.append(count);
            const noun = properties ? "item" : "replacement";
            button.setAttribute("aria-label", [row.name, row.detail,
                row.entryCount + " " + noun + (row.entryCount === 1 ? "" : "s")].filter(Boolean).join(", "));
            parent.append(button);
        } else {
            parent.append(equipmentCard(row, state));
        }
    }
    if (!index) {
        for (const group of groups.values()) group.firstChild.append(` (${group.childElementCount - 1})`);
    }
    empty.hidden = index || groups.size > 0;
    empty.textContent = index ? "No matches." : properties ? "No items with this known property." : "No replacements for this slot.";
    if (index && properties) {
        const search = document.createElement("input");
        search.type = "search";
        search.autocomplete = "off";
        search.placeholder = "Search properties";
        search.setAttribute("aria-label", search.placeholder);
        search.value = saved?.search ?? "";
        search.addEventListener("input", () => filterProperties(search, groups.values()));
        summary.append(search);
        if (search.value) filterProperties(search, groups.values(), list);
    } else if (!index && properties) {
        const player = document.createElement("strong");
        player.textContent = "@ Player";
        summary.append(player, status);
    } else if (!index && current < 0) {
        summary.textContent = "Empty slot";
    }
    summary.hidden = !summary.childNodes.length;
}

function navigateSectionList(event) {
    const { sections, rows, summary } = pageList;
    const search = summary.querySelector("input");
    const typing = event.target === search;
    if (!typing && !sections.hidden && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        if (!event.repeat) sections.children[event.key === "ArrowLeft" ? 0 : 1].click();
        return;
    }
    const step = event.key === "ArrowDown" || (typing && event.key === "Enter") ? 1 :
        event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const choices = [...rows.querySelectorAll("summary, button:enabled")].filter(el => el.getClientRects().length);
    const next = choices.indexOf(document.activeElement) + step;
    (next < 0 ? search ?? choices[0] : choices[next])?.focus();
}

function memoryActions() {
    const group = document.createElement("fieldset");
    group.className = "memory-actions";
    group.setAttribute("aria-label", "Monster memory");

    function addAction(type, label, announcement, hint) {
        const button = makeInput(type, -1, announcement);
        button.setAttribute("aria-haspopup", "dialog");
        const title = document.createElement("span");
        title.textContent = label;
        if (hint) {
            const detail = document.createElement("small");
            detail.textContent = hint;
            title.append(detail);
            button.setAttribute("aria-description", hint);
        }
        const verb = document.createElement("span");
        verb.textContent = type === "recover-memory" ? "Undo" : "Export";
        if (type !== "recover-memory") verb.append(exportSaveIcon.content.cloneNode(true));
        button.replaceChildren(title, verb);
        group.append(button);
    }

    if (context.memory) {
        addAction("export-memory", "Monster memory", "Export Monster memory", "Shared by all characters");
    } else if (context.memoryError) {
        const message = document.createElement("p");
        message.className = "error";
        message.textContent = "Could not read Monster memory.";
        group.append(message);
    }
    if (context.canRecover) {
        addAction("recover-memory", "Last merge", "Undo Monster memory merge");
    } else if (context.previousMemory) {
        addAction("export-previous", "Previous memory", "Export previous Monster memory");
    }
    return group;
}

function renderMenu(state, description = state?.listChoice || state?.equipment ? "" : state?.description ?? "") {
    const { screen: menuScreen, description: menuDescription, rows: menuRows,
        sections: menuSections, summary: menuSummary, items: menuItems, empty: menuEmpty } = activeList;
    menuScreen.hidden = !state;
    menuDescription.hidden = !description;
    if (inspectingChoice && description === context.detail) renderItemDescription(menuDescription, description);
    else renderDescription(menuDescription, description);
    menuScreen.classList.toggle("options-menu", Boolean(state?.options));
    optionSaveStatus.hidden = !state?.options || !state.actions.length;
    const saveMessage = state?.defaultsSaved ? "Saved as defaults." : "";
    if (optionSaveStatus.textContent !== saveMessage) optionSaveStatus.textContent = saveMessage;
    menuScreen.classList.toggle("save-slots", mode === "save-slots");
    menuScreen.classList.toggle("birth-menu", Boolean(state?.birth));
    menuScreen.classList.toggle("item-sources", !!state?.burden || !!state?.pickup || state?.useItems !== undefined);
    const itemActions = !!state?.selectionTitle && !state.listChoice && !state.store && !state.card;
    menuScreen.classList.toggle("item-actions", itemActions);
    menuScreen.classList.toggle("use-items-menu", state?.useItems !== undefined);
    menuScreen.classList.toggle("unique-menu", state?.uniqueFilter !== undefined);
    menuScreen.classList.toggle("knowledge-stats", !!state?.summary);
    menuScreen.classList.toggle("knowledge-card", !!state?.card);
    menuScreen.classList.toggle("equipment-browser", !!state?.equipment);
    const outcome = !!context.outcome;
    const saveSlots = mode === "save-slots";
    menuActions.classList.toggle("birth-actions", Boolean(state?.birth));
    menuActions.classList.toggle("save-slot-actions", saveSlots);
    menuActions.classList.toggle("store-inspection", !!state?.store?.inspectOnly);
    if (!state) {
        activeList.state = undefined;
        menuCursor = undefined;
        if (activeList === pageList) outcomeActions.replaceChildren();
        return;
    }
    if (state === activeList.state) return;
    if (state.birth) renderBirthCard(state.birth, state.choice);
    const previous = activeList.state;
    activeList.state = state;
    const active = state.sections?.find((section) => section.active)?.id;
    const previousActive = previous?.sections?.find((section) => section.active)?.id;
    const differentList = !previous || state.id !== previous.id || active !== previousActive ||
        (!state.store && state.selectionTitle !== previous.selectionTitle) || state.title !== previous.title ||
        state.options !== previous.options || state.prompt !== previous.prompt;
    const previousScroll = activeList.scrollArea.scrollTop;
    const changingDescription = !differentList && state.listChoice && (state.description || previous.description) &&
        (state.cursor !== previous.cursor || !!state.description !== !!previous.description);
    const previousTops = changingDescription ? Array.from(menuRows.children, row => row.getBoundingClientRect().top) : null;
    const knowledgeIndex = state.title === "Knowledge";
    const query = state.search ? knowledgeSearch.value.trim().toLowerCase() : "";
    const results = query ? knowledgeResults(state.rows, query) : undefined;
    let rows = results?.visible ?? (state.search ? state.rows.filter(row => row.sectionOnly) : state.rows);
    const stores = knowledgeIndex && !query && rows.find(row => row.group);
    menuSections.hidden = !stores && (state.sections?.length ?? 0) <= 1;
    menuSections.setAttribute("aria-label", stores ? "Knowledge" :
        state.uniqueFilter !== undefined ? "Filter uniques" : "Item lists");
    const opensPage = knowledgeIndex || state.entryCount !== undefined || state.store?.inspectOnly ||
        state.title === "Item ignoring setup" || state.title === "Identify symbol" ||
        state.title === "Debug" || state.title === "Debug mode commands" || state.title === "Create spoilers" ||
        state.title === "Knowledge - shapes" || state.title === "Quality ignore menu" || state.title === "All Angband commands";
    const commands = state.choice && !state.listChoice && !state.birth && !state.store &&
        state.optionValue === undefined && state.title !== "Screen dump";
    menuScreen.classList.toggle("knowledge-index", knowledgeIndex);
    menuScreen.classList.toggle("search-results", !!state.search);
    const scrollItems = !!state.search || saveSlots || !!state.store || !!state.summary || !!state.equipment || !menuSections.hidden;
    menuScreen.classList.toggle("scroll-menu-items", scrollItems);
    const scrollArea = scrollItems ? menuItems : menuScreen;
    activeList.scrollArea = scrollArea;
    menuCursor = state.cursor;
    const sections = stores ? [
        { id: 0, label: "Reference", active: !knowledgeStores },
        { id: 1, label: stores.group, active: knowledgeStores },
    ] : state.sections ?? [];
    menuSections.replaceChildren(...sections.map((section) => {
        const button = makeInput(stores ? "knowledge-section" : "menu-section", section.id, section.label);
        if (stores) button.setAttribute("aria-controls", menuRows.id);
        else button.disabled = (section.active && state.useItems === undefined) || section.enabled === false;
        button.setAttribute("aria-pressed", String(section.active));
        return button;
    }));
    if (state.equipment) {
        renderEquipment(state);
        return;
    }
    if (knowledgeIndex && !query && !context.postmortem) {
        rows = rows.filter(row => row.name !== "Character history");
    }
    if (stores) {
        rows = rows.filter(row => Boolean(row.group) === knowledgeStores);
        if (!state.search && !rows.some(row => row.index === menuCursor && row.enabled)) {
            menuCursor = rows.find(row => row.enabled)?.index;
        }
    }
    if (state.search && !rows.some(row => row.index === menuCursor && row.enabled)) menuCursor = -1;
    const raceSummary = !state.choice && state.birth?.className && state.birth.race;
    if (state.store) {
        renderStoreSummary(menuSummary, state);
    } else {
        menuSummary.textContent = results?.count ?
            `${results.count} ${results.count === 1 ? "match" : "matches"}` : state.summary || state.burden || raceSummary || "";
        menuSummary.hidden = !menuSummary.textContent;
    }
    if (rows.some(row => row.spellInfo !== undefined) && world?.maxSp) {
        const resource = document.createElement("strong");
        resource.className = "spell-resource";
        resource.textContent = `SP ${world.sp} / ${world.maxSp}`;
        menuSummary.prepend(resource);
        menuSummary.hidden = false;
    }
    menuEmpty.hidden = rows.length > 0 || !!state.card;
    menuEmpty.textContent = saveSlots ? "No saved games." : query ? "No matches." :
        state.uniqueFilter !== undefined ? "No uniques match this filter." :
        state.useItems !== undefined ? "No items in this category." : "No items.";
    const focused = document.activeElement?.closest("button[data-input]");
    const focusedCode = focused && (menuRows.contains(focused) || outcomeActions.contains(focused)) ?
        focused.dataset.value : undefined;
    let current;
    const endings = [];
    const choices = [];
    if (state.card) {
        const body = document.createElement("div");
        body.className = "detail-text";
        body.id = "knowledge-card-text";
        renderDescription(body, state.card);
        if (state.card.lighting) {
            body.tabIndex = 0;
            body.prepend(lightingVariants(state.card.lighting));
        }
        choices.push(body);
    }
    let group;
    for (const row of rows) {
        if (row.moreFrom !== undefined) {
            const more = document.createElement("button");
            more.type = "button";
            more.textContent = "Show more";
            more.setAttribute("aria-label", `Show more in ${row.group}`);
            more.addEventListener("click", () => {
                knowledgeLimits.set(row.group, row.moreFrom + knowledgePageSize);
                pageList.state = undefined;
                renderMenu(state);
                menuRows.querySelector(`button[data-value="${row.nextIndex}"]`)?.focus();
            });
            choices.push(more);
            continue;
        }
        const label = saveSlots ? saveSlotLabel(row) : row.name;
        const ending = outcome && ["n", "q"].some((key) => row.key === keyCode(key));
        const button = makeMenuButton(row, label, state.birth, ending);
        if (state.burden && row.enabled && !row.opensPage) {
            button.classList.add("opens-actions");
            button.setAttribute("aria-haspopup", "dialog");
        } else if (opensPage || row.opensPage || (outcome && !ending) || (state.options && row.checked === undefined) ||
            (commands && pageCommands.has(row.name)) || (itemActions && row.name === "Inspect")) {
            button.classList.add("opens-page");
        }
        if (knowledgeIndex && !row.enabled) {
            const status = document.createElement("small");
            status.textContent = "Unavailable";
            button.append(status);
        }
        if (row.checked !== undefined) {
            button.setAttribute("aria-pressed", String(row.checked));
            button.classList.toggle("read-only", !row.enabled);
        }
        if (state.optionValue && row.name === state.optionValue) button.setAttribute("aria-current", "true");
        if (row.index === menuCursor && !button.disabled) {
            current = button;
            button.dataset.menuCursor = "";
            if (state.birth || saveSlots || state.store?.itemActions || (state.listChoice && state.description)) {
                button.setAttribute("aria-current", "true");
            }
            if (state.birth && !state.choice) button.setAttribute("aria-describedby", "birth-description");
        }
        if (row.entryCount !== undefined) {
            const count = document.createElement("span");
            count.className = "knowledge-count";
            count.textContent = row.entryCount;
            button.append(count);
        }
        if (row.price) {
            const price = document.createElement("span");
            price.className = "price";
            price.classList.toggle("unaffordable", !!row.unaffordable);
            price.textContent = row.price;
            button.append(price);
        }
        const lighting = row.lighting && lightingVariants(row.lighting);
        if (lighting) button.append(lighting);
        button.setAttribute("aria-label",
            [label, row.entryCount, query && row.group !== label ? row.group : "", state.birth ? "" : row.detail, row.spellInfo,
                lighting?.getAttribute("aria-label"),
                row.checked === undefined ? row.price : ""]
                .filter(Boolean).join(", "));
        if (row.visual) button.prepend(menuSymbol(row.visual));
        if (!stores && group !== row.group) {
            group = row.group;
            if (group) {
                const heading = document.createElement("h3");
                heading.textContent = group;
                choices.push(heading);
            }
        }
        if (state.listChoice && state.description && row.index === menuCursor) {
            const choice = document.createElement("div");
            choice.className = "described-choice";
            const text = document.createElement("p");
            text.id = menuScreen.id + "-row-description";
            renderDescription(text, state.description);
            button.setAttribute("aria-describedby", text.id);
            choice.append(button, text);
            if (row.shortcut) choice.append(detailShortcutButton(row.shortcut));
            choices.push(choice);
        } else if (saveSlots && row.enabled) {
            const controls = document.createElement("div");
            controls.className = "save-slot-row";
            const slot = /^(Slot \d+(?: · [\d,]+ game turns?)?): (.+)$/s.exec(label);
            if (slot) {
                const number = document.createElement("small");
                number.textContent = slot[1];
                button.lastElementChild.replaceChildren(number, slot[2]);
            }
            const remove = makeInput("delete-save", row.index, `Delete save: ${label}`);
            remove.className = "delete-save";
            remove.setAttribute("aria-haspopup", "dialog");
            remove.replaceChildren(deleteSaveIcon.content.cloneNode(true));
            const exportSave = makeInput("export-save", row.index, `Export save: ${label}`);
            exportSave.className = "export-save";
            exportSave.title = "Export save";
            exportSave.setAttribute("aria-haspopup", "dialog");
            exportSave.replaceChildren(exportSaveIcon.content.cloneNode(true));
            controls.append(button, exportSave, remove);
            choices.push(controls);
        } else {
            (ending ? endings : choices).push(button);
        }
    }
    if (saveSlots && (context.memory || context.memoryError || context.canRecover || context.previousMemory)) {
        choices.push(memoryActions());
    }
    menuRows.replaceChildren(...choices);
    outcomeActions.replaceChildren(...endings);
    const focusedAction = menuActions.contains(document.activeElement) ?
        document.activeElement.dataset.key ?? document.activeElement.dataset.input : undefined;
    menuActions.replaceChildren(...state.actions.map((action) => {
        if (saveSlots && action.key === 0) return makeInput("new-game", 0, action.label);
        const button = state.store && !state.store.inspectOnly ? makeInput("store-action", action.key, action.label) :
            makeKey(String.fromCharCode(action.key), action.label);
        const key = keyFromCode(action.key);
        setKeyHint(button, key);
        if (state.listChoice && key === "?" && state.rows.some(row => row.spellInfo !== undefined)) {
            button.setAttribute("aria-expanded", String(action.label === "Hide description"));
            button.setAttribute("aria-controls", menuScreen.id);
        }
        return button;
    }));
    if (saveSlots) {
        const importSave = makeInput("import-save", -1, "Import");
        importSave.setAttribute("aria-haspopup", "dialog");
        menuActions.prepend(importSave);
    }
    if (focusedAction && !differentList) {
        [...menuActions.children].find((button) => (button.dataset.key ?? button.dataset.input) === focusedAction)
            ?.focus({ preventScroll: true });
    }
    scrollArea.scrollTop = differentList ? 0 : previousScroll;
    if (previousTops && current && choices.length === previousTops.length) {
        const index = choices.indexOf(current.closest(".described-choice") ?? current);
        scrollMenuRowIntoView(current, scrollArea, previousTops[index]);
        animateMenuChoices(choices, previousTops);
    } else if (current && menuRows.contains(current) && !differentList && state.cursor !== previous.cursor) {
        scrollMenuRowIntoView(current, scrollArea);
    }
    if (!differentList && state.cursor !== previous.cursor && document.activeElement === document.body) {
        current?.focus({ preventScroll: true });
    } else if (focusedCode && !differentList && !focused?.isConnected) {
        const button = focused.dataset.input === "menu-row" && state.cursor !== previous.cursor ? current :
            [...menuRows.querySelectorAll("button[data-input]"), ...endings].find((row) =>
                row.dataset.value === focusedCode && row.dataset.input === focused.dataset.input);
        if (button?.matches(":enabled")) button.focus({ preventScroll: true });
    }
}

function showKeys(panel, keys) {
    panel.replaceChildren(...keys.map((row) => {
        const line = document.createElement("div");
        line.className = "keyboard-row";
        line.append(...row);
        return line;
    }));
}

function renderKeyboard() {
    const onMap = mode === "command";
    const layers = [
        ["qwertyuiop", "asdfghjkl", "zxcvbnm"],
        ["1234567890", "-=,.;:<>/?", "!@#$%&*()"],
        ["[]{}\\", "|`'\"", "+_~^"],
    ];
    const rows = layers[keyboardLayer].map((line) =>
        [...line].map((key) => makeKey(keyboardLayer === 0 && shifted ? key.toUpperCase() : key)));
    const nextLayer = (keyboardLayer + 1) % layers.length;
    const switchLayer = makeButton(["ABC", "123", "#+="][nextLayer],
        ["Letters", "Numbers", "More symbols"][nextLayer]);
    switchLayer.onclick = () => {
        keyboardLayer = nextLayer;
        renderKeyboard().focus({ preventScroll: true });
    };
    const shift = makeButton("⇧", "Uppercase for next letter");
    shift.setAttribute("aria-pressed", String(shifted));
    shift.onclick = () => {
        shifted = !shifted;
        renderKeyboard();
        keyboard.querySelector("[aria-pressed]").focus({ preventScroll: true });
    };
    if (keyboardLayer === 0) rows.at(-1).unshift(shift);
    const tab = makeKey("Tab", "Tab");
    if (onMap && keyboardLayer === 0) rows[1].unshift(tab);
    if (!onMap || keyboardLayer === 1) rows.at(-1).push(makeKey("Backspace", "⌫", "Delete character"));
    const space = makeKey(" ", "Space");
    space.className = "space-key";
    const utility = [switchLayer];
    if (!onMap) utility.push(space, tab);
    if (mode === "key" || onMap) {
        const control = makeButton("Ctrl", "Control for next letter");
        control.setAttribute("aria-pressed", String(controlKey));
        control.onclick = () => {
            controlKey = !controlKey;
            control.setAttribute("aria-pressed", String(controlKey));
        };
        utility.push(control);
    }
    if (onMap) {
        keyboardUtilities.replaceChildren(...utility, space);
    } else {
        rows.push(utility);
    }
    showKeys(keyboard, rows);
    keyboard.lastElementChild.classList.toggle("keyboard-utility-row", !onMap);
    updateAimKeyboard();
    return switchLayer;
}

const digits = () => [
    [..."12345"].map((key) => makeKey(key)),
    [..."67890"].map((key) => makeKey(key)),
];
showKeys(quantity, [
    ...digits(),
    [makeKey("*", "All"), makeKey("Backspace", "⌫", "Delete digit")],
]);
showKeys(optionDigits, [
    ...digits(),
    [makeKey("ArrowLeft", "←", "Move text cursor left"), makeKey("ArrowRight", "→", "Move text cursor right"),
        makeKey("Backspace", "⌫", "Delete digit")],
]);
const [lowDigits, highDigits] = digits();
showKeys(rest, [
    Array.from(restLabels, ([key, label]) => makeKey(key, label)),
    lowDigits,
    [...highDigits, makeKey("Backspace", "⌫", "Delete digit")],
]);
for (const button of [...quantity.querySelectorAll('[data-key="*"]'), ...rest.firstElementChild.children]) {
    setKeyHint(button);
}

function toggleKeyboard() {
    keyboardOpen = !keyboardOpen;
    if (keyboardOpen) {
        setMapListsOpen(false);
        keyboardLayer = 0;
        shifted = false;
        controlKey = false;
        renderKeyboard();
    }
    updateControls();
    if (activeView !== views.map || isLooking()) centerPending = true;
    draw();
    (keyboardOpen ? keyboard.querySelector("button") : mapKeyboardToggle)?.focus({ preventScroll: true });
}

function positionStoreCommands() {
    const dock = controls.getBoundingClientRect();
    storeCommands.style.setProperty("--dock-height", dock.height + "px");
    storeCommands.style.right = document.documentElement.clientWidth - dock.right + "px";
    storeCommands.style.width = `min(30rem, ${dock.width}px)`;
}

const storeDockSize = new ResizeObserver(positionStoreCommands);

storeMore.addEventListener("click", () => {
    const commands = ["pack", "equipment", "quiver", "browse", "wear", "takeoff",
        "knowledge", "inscribe", "uninscribe", "ignore"];
    const list = storeCommands.querySelector(".action-buttons");
    list.replaceChildren(...commands.map(id => makeActionCommand(shortcutCommands.get(id), menu.store.roguelike)));
    positionStoreCommands();
    storeDockSize.observe(controls);
    storeMore.setAttribute("aria-expanded", "true");
    storeCommands.showModal();
    list.scrollTop = 0;
});

storeCommands.addEventListener("close", () => {
    storeDockSize.disconnect();
    storeMore.setAttribute("aria-expanded", "false");
});

storeCommands.addEventListener("click", event => {
    event.stopPropagation();
    const button = event.target.closest("button[data-key]");
    if (event.target === storeCommands || button) storeCommands.close();
    if (button) sendInput({ type: "key", code: keyCode(button.dataset.key) });
});

bindMapControl(mapKeyboardToggle, async () => {
    if (keyboard.inert) return;
    if (keyboardOpen && !reducedMotion.matches) {
        const currentRequest = request;
        keyboard.inert = keyboardUtilities.inert = true;
        const transitions = [...keyboard.getAnimations(), ...keyboardUtilities.getAnimations()];
        await Promise.allSettled(transitions.map(animation => animation.finished));
        keyboard.inert = keyboardUtilities.inert = false;
        if (request !== currentRequest || keyboard.hidden || mapKeyboardToggle.disabled) return;
    }
    toggleKeyboard();
});

function showPlayerActions() {
    if (mode !== "command" || request === undefined || !context.worldView || !world ||
        !messagePause.hidden || heroActions.matches(":disabled")) return;
    if (!mapCellActions.hidden && context.mapCell.here) {
        mapDirectionAction = undefined;
        dismissMapActions();
        return;
    }
    if (sendInput({ type: "map-cell", x: world.x, y: world.y, openMenu: true })) {
        playerActionsTrigger = heroActions;
    }
}

heroActions.addEventListener("keydown", (event) => {
    if (mode !== "command" || event.key !== "ArrowUp" || event.altKey || event.ctrlKey || event.metaKey ||
        heroActions.getAttribute("aria-expanded") === "true") return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) showPlayerActions();
});
heroActions.addEventListener("click", () => {
    if (isShortcutPanel()) showPanel();
    showPlayerActions();
});
cancelTarget.addEventListener("click", () => {
    if (mapDirectionAction) dismissMapActions();
    else sendInput({ type: "key", code: keyCode("Escape") });
});
lookCenter.addEventListener("click", () => {
    if (sendInput({ type: "key", code: keyCode("p") })) centerPending = true;
});
bindMapControl(openMenu, () => {
    if (mode === "command" && request !== undefined) showPanel("menu", openMenu);
});

function openCharacter(trigger, scroll) {
    if (request === undefined || infoCharacter.disabled || hud.hidden || hud.inert || !messagePause.hidden || messageDialog.open) return;
    cancelMapSwipe();
    if (mode === "command") {
        if (sendInput({ type: "open-character" })) characterEntry = { trigger, scroll };
    } else if (context.character) {
        showPanel("character", trigger);
    }
}

hudCharacter.addEventListener("click", () => openCharacter(hudCharacter));
infoCharacter.addEventListener("click", () => {
    const scroll = actionsScreen.scrollTop;
    showPanel();
    openCharacter(infoCharacter, scroll);
});

function measurePickerHeight() {
    const height = controls.getBoundingClientRect().height;
    let lists;
    if (menu?.burden && context.sectionPreviews) {
        lists = Object.values(context.sectionPreviews);
    } else if (menu?.useItems !== undefined && allUseItems && menu.rows.length !== allUseItems.length) {
        lists = [allUseItems];
    } else return height;

    const { items, rows } = pickerList;
    if (items.scrollHeight > items.clientHeight) return height;
    const listHeight = items.getBoundingClientRect().height;
    const previews = lists.map(entries => {
        const preview = rows.cloneNode(false);
        preview.inert = true;
        for (const row of entries) preview.append(makePreviewButton(row));
        return preview;
    });
    items.append(...previews);
    const maxHeight = Math.max(listHeight, ...previews.map(preview => preview.getBoundingClientRect().height));
    for (const preview of previews) preview.remove();
    return height - listHeight + maxHeight;
}

function updatePickerOverflow() {
    if (picker.hidden) return;
    if (main.classList.contains("stable-picker") && !pickerExpanded &&
        !controls.style.getPropertyValue("--picker-height") && controls.clientHeight) {
        controls.style.setProperty("--picker-height", measurePickerHeight() + "px");
    }
    const list = pickerList.scrollArea;
    const description = pickerList.description;
    const listOverflow = list.scrollHeight - list.clientHeight;
    const descriptionOverflow = description.scrollHeight - description.clientHeight;
    const moreRows = listOverflow - Math.max(0, list.scrollTop) > 1;
    const moreText = descriptionOverflow - Math.max(0, description.scrollTop) > 1;
    pickerListShadow.hidden = !moreRows;
    pickerDescriptionShadow.hidden = !moreText;
}

let actionsHeight = 0;
const menuResize = new ResizeObserver((entries) => {
    if (entries.some(({ target }) => target === actionsScreen)) {
        const height = actionsScreen.clientHeight;
        const focused = document.activeElement;
        if (height && height < actionsHeight && focused !== actionsScreen && actionsScreen.contains(focused)) {
            const row = focused.getBoundingClientRect();
            const top = actionsScreen.getBoundingClientRect().top + actionsScreen.clientTop;
            if (row.top >= top && row.top < top + actionsHeight) scrollMenuRowIntoView(focused, actionsScreen);
        }
        actionsHeight = height;
    }
    const { rows, scrollArea } = activeList;
    if (main.classList.contains("in-store") && entries.some(({ target }) => target === pageList.scrollArea)) {
        const selected = pageList.rows.querySelector('[data-menu-cursor]');
        if (selected) scrollMenuRowIntoView(selected, pageList.scrollArea);
    }
    if (entries.some(({ target }) => target === scrollArea)) {
        if (menu?.equipment) sizeEquipmentHeader();
        const previous = lastMenuScrollSize;
        const size = menuScrollSize(scrollArea);
        lastMenuScrollSize = size;
        if (previous?.scrollArea === scrollArea && size.width && size.height &&
            (size.width < previous.width || size.height < previous.height)) {
            const selected = rows.querySelector('[data-menu-cursor]');
            if (selected && (menu?.birth || selected === document.activeElement)) {
                scrollMenuRowIntoView(selected, scrollArea);
            }
        }
    }
    updatePickerOverflow();
});
for (const area of [pageList.screen, pageList.items, actionsScreen, picker, tradeDetails,
    pickerList.screen, pickerList.items, pickerList.rows, pickerList.description]) {
    menuResize.observe(area);
}
picker.addEventListener("scroll", updatePickerOverflow, { capture: true, passive: true });
tradeDetails.addEventListener("toggle", updatePickerOverflow);
window.addEventListener("resize", () => {
    controls.style.removeProperty("--picker-height");
    updatePickerOverflow();
});

pickerToggle.addEventListener("click", () => {
    if (pickerToggle.hidden || pickerToggle.disabled) return;
    pickerExpanded = !pickerExpanded;
    saveMenuExpansion(pickerKey(), pickerExpanded);
    updateView();
    updateControls();
    const selected = pickerList.rows.querySelector('[data-menu-cursor]');
    if (!pickerExpanded && selected) scrollMenuRowIntoView(selected, pickerList.scrollArea);
});

function isMessageSummary(entry) {
    return entry.summary || /^(Paralyzed(?: \/ Knocked Out)?|Knocked Out) for \d+ turns?\. HP \d+ → \d+\.$/.test(entry.text);
}

function renderMessageRecall() {
    const query = messageSearch.value.trim();
    const pattern = query ? new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu") : null;
    const items = [];
    let previousTurn;
    let matched = 0;
    for (const entry of recalledMessages) {
        const line = formatMessage(entry);
        const matches = pattern ? [...line.matchAll(pattern)] : [];
        if (pattern && !matches.length) continue;
        const turn = entry.turn ?? -1;
        if (turn !== previousTurn) {
            const heading = document.createElement("li");
            heading.className = "message-turn";
            heading.textContent = turn < 0 ? "Earlier messages" : `Turn ${turn}`;
            items.push(heading);
            previousTurn = turn;
        }
        const item = document.createElement("li");
        const summary = isMessageSummary(entry);
        item.className = summary ? "message-summary" : entry.warning ? `message-warning ${entry.warning}` : "message-event";
        if (summary) {
            const label = document.createElement("span");
            label.className = "message-kind";
            label.textContent = "Summary";
            item.append(label);
        }
        const text = document.createElement("span");
        text.className = "message-text";
        if (entry.color && !entry.warning) text.style.color = gameTextColor(entry.color);
        let end = 0;
        for (const match of matches) {
            const highlighted = document.createElement("mark");
            highlighted.textContent = match[0];
            text.append(line.slice(end, match.index), highlighted);
            end = match.index + match[0].length;
        }
        text.append(line.slice(end));
        item.append(text);
        items.push(item);
        matched++;
    }
    messages.replaceChildren(...items);
    messageSearchStatus.hidden = !pattern && matched > 0;
    messageSearchStatus.textContent = pattern ?
        `${matched} ${matched === 1 ? "match" : "matches"}` : "No messages.";
    messages.scrollTop = messages.scrollHeight;
    updateMessageFade();
}

function updateMessageFade() {
    messages.classList.toggle("scrolled", messages.scrollTop > 1);
}

function setMessageSearchOpen(open) {
    messageSearch.hidden = !open;
    messageSearchToggle.setAttribute("aria-expanded", String(open));
    messageSearchToggle.setAttribute("aria-label", open ? "Close search" : "Find messages");
    const showBack = open || openPanel === "menu" || messageDialogTitle.textContent === "Messages";
    messageDialogClose.firstChild.textContent = showBack ? "Back" : "Close";
    if (!open) messageSearch.value = "";
}

messages.addEventListener("scroll", updateMessageFade, { passive: true });
knowledgeSearchToggle.addEventListener("click", () => {
    const opening = !menu?.search;
    if (!sendInput({ type: "key", code: keyCode(opening ? "/" : "Escape") })) return;
    if (opening) {
        knowledgeSearch.value = "";
        knowledgeScroll = 0;
        knowledgeSearch.hidden = false;
        knowledgeSearch.focus({ preventScroll: true });
    }
});
knowledgeClear.addEventListener("click", () => {
    knowledgeSearch.value = "";
    knowledgeSearch.focus();
    filterKnowledge();
});
knowledgeSearch.addEventListener("input", filterKnowledge);

function filterKnowledge() {
    if (!menu?.search) return;
    if (!pageList.sections.hidden) knowledgePositions.set(knowledgeStores, pageList.items.scrollTop);
    knowledgeClear.hidden = !knowledgeSearch.value;
    knowledgeLimits.clear();
    knowledgeScroll = 0;
    menu.cursor = -1;
    pageList.state = undefined;
    renderMenu(menu);
    pageList.scrollArea.scrollTop = pageList.sections.hidden ? 0 : knowledgePositions.get(knowledgeStores) ?? 0;
}
messageSearchToggle.addEventListener("click", () => {
    const opening = messageSearch.hidden;
    const wasFiltered = Boolean(messageSearch.value.trim());
    setMessageSearchOpen(opening);
    if (wasFiltered) renderMessageRecall();
    (opening ? messageSearch : messageSearchToggle).focus({ preventScroll: true });
});
messageSearch.addEventListener("input", renderMessageRecall);
messageSearch.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) {
        event.preventDefault();
        messages.focus({ preventScroll: true });
    }
});
function openMessageRecall(inputRequest, postmortem = false) {
    messageRecallInput = inputRequest;
    if (messageDialog.open) return;
    messageDialogTitle.textContent = postmortem ? "Messages" : "Message recall";
    setMessageSearchOpen(false);
    messageSearchToggle.disabled = true;
    messageSearchStatus.textContent = "Loading messages…";
    messageSearchStatus.hidden = false;
    messages.replaceChildren();
    if (!postmortem && playingGame && world) {
        hudPlaceholder.hidden = hud.hidden || !menuBackdrop.hidden;
        hudPlaceholder.style.height = hud.offsetHeight + "px";
        hud.replaceWith(hudPlaceholder);
        messageDialog.prepend(hud);
        hudCharacter.inert = true;
        hud.hidden = hud.inert = false;
        renderHudSummary(world);
    }
    messageDialog.showModal();
    messages.focus({ preventScroll: true });
    worker.postMessage({ type: "message-recall", recall: ++messageRecallRequest });
}

function canExpandJournal() {
    return !journal.hidden && journal.parentElement === messageRecall && main.classList.contains("in-world") &&
        (journalExploreStop?.message || journalEntries?.some(entry => entry.text.trim()));
}

function updateScrollThumb(content, thumb) {
    const { clientHeight, scrollHeight, scrollTop } = content;
    const overflow = scrollHeight - clientHeight;
    thumb.hidden = overflow <= 0;
    if (thumb.hidden) return;
    const height = Math.max(12, clientHeight * clientHeight / scrollHeight);
    const progress = Math.max(0, Math.min(1, scrollTop / overflow));
    thumb.style.height = height + "px";
    thumb.style.transform = `translateY(${progress * (clientHeight - height)}px)`;
}

function updateJournalScroll() {
    updateScrollThumb(recentMessages, journalScrollThumb);
}
recentMessages.addEventListener("scroll", updateJournalScroll);
new ResizeObserver(positionJournalDialog).observe(recentMessages);

let monsterRecallRequest = 0;
let monsterTap;
let compactScroll, expandedScroll;

function updateMonsterControl() {
    monsterHealth.disabled = mode !== "command" || request === undefined || !context.worldView || !world?.monsterHealth?.cell ||
        saving || deletingSave || stopped || applyingUpdate || running || !stopAction.hidden || !messagePause.hidden ||
        !!openPanel || !!mapDirectionAction || keyboardOpen || !mapCellActions.hidden || !mapLists.hidden ||
        !unavailableScreen.hidden || !!world?.quickActions?.commanding;
    if (monsterHealth.disabled) closeMonsterRecall();
}

function closeMonsterRecall() {
    if (!monsterDialog.open) return;
    monsterTap = undefined;
    compactScroll = expandedScroll = undefined;
    monsterHealth.setAttribute("aria-expanded", "false");
    monsterDialog.close();
    renderDescription(monsterDescription, "");
}

function updateMonsterScroll() {
    if (monsterDialog.open) updateScrollThumb(monsterDescription, monsterScrollThumb);
}

function positionMonsterDialog() {
    if (!monsterDialog.open) return;
    const { viewport, gridElement, frame, grid } = views.map;
    const map = viewport.getBoundingClientRect();
    const full = !monsterClose.hidden;
    const top = Math.max(visualViewport?.offsetTop ?? 0, full ? hud.getBoundingClientRect().top : map.top);
    let bottom = full ? controls.getBoundingClientRect().bottom : mapArea(map).bottom;
    if (!full && frame?.player && grid) {
        const bounds = gridElement.getBoundingClientRect();
        const playerTop = bounds.top + frame.player.y * bounds.height / grid.rows;
        if (playerTop >= top) bottom = Math.min(bottom, playerTop - 4);
    }
    const limit = (visualViewport?.offsetTop ?? 0) + (visualViewport?.height ?? innerHeight);
    monsterDialog.style.left = map.left + "px";
    monsterDialog.style.width = map.width + "px";
    monsterDialog.style.top = top + "px";
    monsterDialog.style.setProperty("--recall-height", Math.min(limit, bottom) - top + "px");
}

function setMonsterExpanded(full) {
    const scroll = monsterDescription.scrollTop;
    if (full) compactScroll = scroll;
    monsterClose.hidden = !full;
    monsterDialog.classList.toggle("expanded", full);
    updateExpandButton(expandMonster, "Monster recall", full);
    monsterHeading.setAttribute("aria-label", `${full ? "Back" : "Close"}: ${world.monsterHealth.name}`);
    positionMonsterDialog();
    monsterDescription.scrollTop = !full && scroll === expandedScroll ? compactScroll : scroll;
    expandedScroll = full ? monsterDescription.scrollTop : undefined;
    monsterDescription.focus({ preventScroll: true });
    updateMonsterScroll();
}

function backFromMonsterRecall() {
    if (monsterClose.hidden) closeMonsterRecall();
    else setMonsterExpanded(false);
}

function openMonsterRecall() {
    if (monsterHealth.disabled || monsterHealth.hidden || !mapSwipeEnabled() || multiTouch) return;
    cancelControlGesture();
    cancelMapSwipe();
    renderHeading(monsterTitle, world.monsterHealth.name, world.monsterHealth.visual);
    monsterHeading.querySelector(".monster-health-bar").replaceWith(monsterBar.cloneNode(true));
    monsterDialog.style.setProperty("--monster-health-color", monsterHealth.style.getPropertyValue("--monster-health-color"));
    monsterDescription.setAttribute("aria-busy", "true");
    renderDescription(monsterDescription, "Loading…");
    monsterHealth.setAttribute("aria-expanded", "true");
    monsterDialog.showModal();
    setMonsterExpanded(false);
    worker.postMessage({ type: "monster-recall", request, recall: ++monsterRecallRequest });
}

for (const surface of [monsterHealth, monsterDialog]) {
    surface.addEventListener("pointerdown", event => {
        monsterTap = event.isPrimary && event.button === 0 ? {
            request, pointer: event.pointerId, button: event.target.closest("button"),
            x: event.clientX, y: event.clientY, time: event.timeStamp,
        } : undefined;
    });
    const checkTap = event => {
        if (monsterTap && (monsterTap.pointer !== event.pointerId ||
            Math.hypot(event.clientX - monsterTap.x, event.clientY - monsterTap.y) > 8)) monsterTap = undefined;
        if (monsterTap && event.type === "pointerup") monsterTap.released = true;
    };
    surface.addEventListener("pointermove", checkTap);
    surface.addEventListener("pointerup", checkTap);
    surface.addEventListener("pointercancel", () => { monsterTap = undefined; });
    surface.addEventListener("lostpointercapture", () => {
        if (!monsterTap?.released) monsterTap = undefined;
    });
    surface.addEventListener("click", event => {
        const tap = monsterTap;
        monsterTap = undefined;
        const button = event.target.closest("button");
        if (event.detail && (!tap?.released || tap.request !== request || tap.button !== button ||
            event.timeStamp - tap.time > 500)) return;
        if (surface === monsterHealth) openMonsterRecall();
        else if (button === expandMonster) setMonsterExpanded(monsterClose.hidden);
        else if (button === monsterClose) closeMonsterRecall();
        else if (button === monsterHeading || monsterClose.hidden) backFromMonsterRecall();
    });
}
monsterDialog.addEventListener("cancel", event => {
    event.preventDefault();
    backFromMonsterRecall();
});
monsterDescription.addEventListener("scroll", updateMonsterScroll);
new ResizeObserver(updateMonsterScroll).observe(monsterDescription);
window.addEventListener("resize", positionMonsterDialog);
visualViewport?.addEventListener("resize", positionMonsterDialog);

function positionJournalDialog() {
    if (!journalDialog.open) return;
    const rect = (collapseEffects.hidden ? journal : mapEffects).getBoundingClientRect();
    journalDialog.style.left = rect.left + "px";
    journalDialog.style.width = rect.width + "px";
    const top = visualViewport?.offsetTop ?? 0;
    const bottom = top + (visualViewport?.height ?? innerHeight);
    journalDialog.style.maxHeight = (collapseEffects.hidden ? Math.min(rect.bottom, bottom) - top :
        bottom - Math.max(rect.top, top)) + "px";
    const height = journalDialog.getBoundingClientRect().height;
    updateJournalScroll();
    const anchor = collapseEffects.hidden ? rect.bottom - height : rect.top;
    journalDialog.style.top = Math.max(top, Math.min(anchor, bottom - height)) + "px";
    journalDialog.style.setProperty("--journal-preview-height", rect.height + "px");
}

function renderExpandedEffects() {
    recentMessages.replaceChildren(...mapConditions.map(effect => {
        const name = effect.fullLabel;
        return statusLabel("span", effect, name ? name[0].toUpperCase() + name.slice(1) : effect.label);
    }));
    recentMessages.scrollTop = 0;
    positionJournalDialog();
}

function showJournalDialog(effects) {
    journalDialog.classList.toggle("show-effects", effects);
    journalDialogTitle.textContent = effects ? "Effects" : "Recent messages";
    expandJournal.hidden = effects;
    collapseEffects.hidden = !effects;
    journalDialog.showModal();
    if (effects) return renderExpandedEffects();
    positionJournalDialog();
    renderJournal();
}

bindMapControl(mapEffects, () => showJournalDialog(true));
messageRecall.addEventListener("click", () => {
    if (!canExpandJournal()) return openMessageRecall();
    showJournalDialog(false);
});
let journalTap;
journalDialog.addEventListener("pointerdown", event => {
    journalTap = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : undefined;
});
journalDialog.addEventListener("pointermove", event => {
    if (journalTap && Math.hypot(event.clientX - journalTap.x, event.clientY - journalTap.y) > 8) {
        journalTap = undefined;
    }
});
journalDialog.addEventListener("pointercancel", () => {
    journalTap = undefined;
});
journalDialog.addEventListener("click", event => {
    if (event.detail && !journalTap) return;
    journalTap = undefined;
    journalDialog.close();
    if (event.target.closest("#expand-journal")) openMessageRecall();
});
window.addEventListener("resize", positionJournalDialog);
visualViewport?.addEventListener("resize", positionJournalDialog);
pausedRecall.addEventListener("click", () => {
    if (!continueMessage.disabled) openMessageRecall();
});
infoMessages.addEventListener("click", () => {
    infoMessages.focus({ preventScroll: true });
    openMessageRecall();
});
function backFromMessageSearch(event) {
    if (!messageSearch.hidden) {
        event.preventDefault();
        messageSearchToggle.click();
    }
}
messageDialog.addEventListener("cancel", backFromMessageSearch);
messageDialogClose.form.addEventListener("submit", backFromMessageSearch);
messageDialog.addEventListener("close", () => {
    if (hud.parentElement === messageDialog) {
        hudPlaceholder.replaceWith(hud);
        hudCharacter.inert = false;
        updateHudVisibility();
    }
    recalledMessages = [];
    messages.replaceChildren();
    const inputRequest = messageRecallInput;
    messageRecallInput = undefined;
    if (inputRequest !== undefined && inputRequest === request)
        sendInput({ type: "key", code: keyCode("Escape") });
});
function interruptAction(button) {
    if (pendingInput === undefined || button.disabled) return;
    worker.postMessage({ type: "interrupt", request: pendingInput });
    button.disabled = true;
}

stopAction.addEventListener("click", () => interruptAction(stopAction));

function usesMapSwipe() {
    return (mode === "command" || (isTargeting() && !isLooking()) || isGridDirection()) && !!context.worldView;
}

function mapSwipeEnabled() {
    return usesMapSwipe() && activeView === views.map && !views.map.viewport.hidden && !openPanel && !menu &&
        mapCellActions.hidden && mapLists.hidden && !keyboardOpen &&
        messagePause.hidden && !journalDialog.open && !messageDialog.open && !monsterDialog.open && !document.hidden &&
        !saving && !deletingSave && !stopped && !applyingUpdate;
}

function updateMapSwipeControls() {
    views.map.viewport.classList.toggle("swipe-movement", usesMapSwipe());
    if (controlGesture && (controlGesture.request !== request || !canUseControlGesture(controlGesture.button))) cancelControlGesture();
    if (mapSwipe && (!mapSwipeEnabled() ||
        mapSwipe.request !== request)) cancelMapSwipe();
}

function cancelMapSwipe() {
    const swipe = mapSwipe;
    mapSwipe = undefined;
    mapSwipeIndicator.hidden = true;
    mapSwipeCell.hidden = true;
    if (!swipe) return;
    mapSwipeHint.classList.remove("visible");
    if (views.map.viewport.hasPointerCapture(swipe.pointer))
        views.map.viewport.releasePointerCapture(swipe.pointer);
}

const sectorDirections = [6, 3, 2, 1, 4, 7, 8, 9];

function mapDirection(dx, dy, previous) {
    const angle = Math.atan2(dy, dx);
    if (previous) {
        const delta = angle - sectorDirections.indexOf(previous) * Math.PI / 4;
        if (Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) <= Math.PI / 8 + Math.PI / 60) return previous;
    }
    return sectorDirections[(Math.round(angle / (Math.PI / 4)) + 8) % 8];
}

function mapSwipeThreshold(swipe) {
    return swipe.run ? preferences.runDistance * 0.8 : preferences.runDistance;
}

function moveMapSwipe(event) {
    const swipe = mapSwipe;
    if (!swipe || swipe.pointer !== event.pointerId) return;
    if (!mapSwipeEnabled() || request !== swipe.request || multiTouch) {
        cancelMapSwipe();
        return;
    }
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    const distance = Math.hypot(dx, dy);
    swipe.clientX = event.clientX;
    swipe.clientY = event.clientY;
    if (distance <= mapSwipeCancelDistance) swipe.direction = undefined;
    else if (distance >= mapSwipeDistance) swipe.direction = mapDirection(dx, dy, swipe.direction);
    if (!swipe.activated && !swipe.direction) return;
    swipe.activated = true;
    if (swipe.canRun) {
        swipe.run = distance >= mapSwipeThreshold(swipe) && (swipe.run || event.type !== "pointerup");
    }
    renderMapSwipe();
}

function renderMapSwipe() {
    const swipe = mapSwipe;
    if (!swipe?.activated) return;
    const view = views.map;
    const direction = !mapDirectionAction || mapDirectionAction.targets.some(cell => cell.direction === swipe.direction) ?
        mapDirections[swipe.direction] : undefined;
    const action = swipe.aim ? "Aim" : swipe.directional ? targetActionLabel() : swipe.run ? "Run" : "Walk";
    const label = direction ? `${action} ${direction.name}` : "Cancel";
    if (mapSwipeLabel.textContent !== label) mapSwipeLabel.textContent = label;
    mapSwipeIndicator.classList.toggle("walk-run", swipe.canRun && !!direction);
    mapSwipeIndicator.classList.toggle("run-direction", mode === "run-direction" || !!swipe.run);
    mapSwipeIndicator.classList.toggle("cancelled", !direction);
    const bounds = view.viewport.getBoundingClientRect();
    if (swipe.canRun) {
        const arrow = direction ? direction.arrow : "×";
        const hint = direction ? action : "Cancel";
        if (mapSwipeHint.dataset.arrow !== arrow) mapSwipeHint.dataset.arrow = arrow;
        if (mapSwipeHint.textContent !== hint) mapSwipeHint.firstElementChild.textContent = hint;
        mapSwipeHint.classList.add("visible");
        if (main.classList.contains("short-map")) {
            const button = openMenu.getBoundingClientRect();
            const inset = parseFloat(getComputedStyle(main).gap);
            const beside = bounds.right - button.right >= mapSwipeHint.offsetWidth + 2 * inset;
            const left = button.right - bounds.left + (beside ? inset : -mapSwipeHint.offsetWidth);
            const top = button.bottom - bounds.top + (beside ? -mapSwipeHint.offsetHeight : inset);
            mapSwipeHint.style.setProperty("--hint-left", `${left}px`);
            mapSwipeHint.style.setProperty("--hint-top", `${top}px`);
        }
    }
    mapSwipeIndicator.style.left = `${bounds.left}px`;
    mapSwipeIndicator.style.top = `${bounds.top}px`;
    mapSwipeIndicator.style.width = `${bounds.width}px`;
    mapSwipeIndicator.style.height = `${bounds.height}px`;
    mapSwipeIndicator.hidden = false;
    const x = swipe.x - bounds.left;
    const y = swipe.y - bounds.top;
    mapSwipeOrigin.style.left = `${x}px`;
    mapSwipeOrigin.style.top = `${y}px`;
    mapSwipeOrigin.style.width = mapSwipeOrigin.style.height = `${mapSwipeCancelDistance * 2}px`;
    const dx = swipe.clientX - swipe.x;
    const dy = swipe.clientY - swipe.y;
    const distance = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    if (swipe.canRun && direction) {
        mapSwipeOrigin.style.setProperty("--direction-angle", `${sectorDirections.indexOf(swipe.direction) * 45}deg`);
        mapSwipeOrigin.style.setProperty("--ring-size", `${2 * mapSwipeThreshold(swipe)}px`);
    }
    const start = mapSwipeCancelDistance + 2;
    mapSwipeRay.hidden = distance <= start;
    if (!mapSwipeRay.hidden) {
        mapSwipeRay.style.left = `${x + Math.cos(angle) * start}px`;
        mapSwipeRay.style.top = `${y + Math.sin(angle) * start}px`;
        const limit = swipe.canRun ? preferences.runDistance + 6 : 106;
        mapSwipeRay.style.width = `${Math.min(limit, distance) - start}px`;
        mapSwipeRay.style.transform = `translateY(-50%) rotate(${angle}rad)`;
    }
    const origin = mode === "target" && !context.freeAim ? undefined :
        swipe.commanding ? world?.quickActions?.commandedMonster :
        swipe.aim && context.target ? context.target : view.frame?.player;
    const cell = direction && origin ? {
        x: origin.x + (swipe.direction - 1) % 3 - 1,
        y: origin.y + 1 - Math.floor((swipe.direction - 1) / 3),
    } : undefined;
    mapSwipeCell.hidden = !cell || !view.grid ||
        cell.x < view.grid.x || cell.x >= view.grid.x + view.grid.columns ||
        cell.y < view.grid.y || cell.y >= view.grid.y + view.grid.rows;
    if (!mapSwipeCell.hidden) {
        mapSwipeCell.style.setProperty("--swipe-column", cell.x - view.grid.x);
        mapSwipeCell.style.setProperty("--swipe-row", cell.y - view.grid.y);
    }
}

document.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || !views.map.viewport.contains(event.target)) cancelMapSwipe();
}, { capture: true });

for (const view of [views.map, views.target]) {
    let tap;

    function cancelTap() {
        tap = undefined;
    }

    window.addEventListener("blur", cancelTap);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) cancelTap();
    });

    function selectCell({ x, y, request: pressedRequest, pointerType }, openMenu = false) {
        const type = mode === "target" ? "target-cell" : mode === "aim" ? "aim-cell" :
            view === views.map && mode === "command" && !mapDirectionAction &&
                (openMenu || pointerType === "mouse") ? "map-cell" : undefined;
        const source = view === views.map ? view.frame : views.terminal.frame;
        if (request === undefined || pressedRequest !== request || activeView !== view ||
            !type || !view.grid || !view.gridElement.contains(document.elementFromPoint(x, y)) ||
            view.rendered !== source || (view !== views.map && !sameRegion(view.region, view.crop))) return;
        const { x: left, y: top, columns, rows } = view.grid;
        const grid = view.gridElement.getBoundingClientRect();
        const column = Math.floor((x - grid.left) * columns / grid.width);
        const row = Math.floor((y - grid.top) * rows / grid.height);
        if (column < 0 || column >= columns || row < 0 || row >= rows) return;
        const cellX = left + column;
        const cellY = top + row;
        if (view === views.map && !containsCell(view.region, { x: cellX, y: cellY })) return;
        sendInput({ type, x: cellX, y: cellY, openMenu, mouse: pointerType === "mouse" });
    }

    view.viewport.addEventListener("pointerdown", (event) => {
        cancelTap();
        if (view === views.map) cancelMapSwipe();
        if (!event.isPrimary || event.button !== 0) return;
        tap = { request, x: event.clientX, y: event.clientY, pointer: event.pointerId,
            pointerType: event.pointerType };
        const directional = isGridDirection() || !!mapDirectionAction;
        if (view === views.map && (directional || event.pointerType === "touch") && !multiTouch &&
            request !== undefined && !running && mapSwipeEnabled()) {
            const commanding = mode === "command" && !!world?.quickActions?.commanding;
            const canRun = mode === "command" && !directional && !commanding;
            mapSwipe = { ...tap, aim: isTargeting(), directional, commanding, canRun, activated: false };
            view.viewport.setPointerCapture(event.pointerId);
        }
    });
    view.viewport.addEventListener("pointermove", (event) => {
        if (tap?.pointer === event.pointerId &&
            Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 8) cancelTap();
        if (view === views.map) moveMapSwipe(event);
    });
    view.viewport.addEventListener("pointerup", (event) => {
        if (view !== views.map || mapSwipe?.pointer !== event.pointerId) return;
        moveMapSwipe(event);
        const swipe = mapSwipe;
        if (!swipe) return;
        if (swipe.activated || Math.hypot(event.clientX - swipe.x, event.clientY - swipe.y) > 8) cancelTap();
        cancelMapSwipe();
        if (!swipe.direction) return;
        if (mapDirectionAction) {
            chooseMapDirection(swipe.direction);
            return;
        }
        sendInput(swipe.directional || swipe.aim ? { type: "key", code: keyCode(String(swipe.direction)) } :
            { type: "quick-action", code: keyCode(String(swipe.direction)), run: swipe.run });
    });
    view.viewport.addEventListener("pointercancel", () => {
        cancelTap();
        if (view === views.map) cancelMapSwipe();
    });
    view.viewport.addEventListener("lostpointercapture", (event) => {
        if (view === views.map && mapSwipe?.pointer === event.pointerId) {
            cancelTap();
            cancelMapSwipe();
        }
    });
    view.viewport.addEventListener("click", (event) => {
        if (!tap || event.detail === 0) return;
        const pressed = tap;
        cancelTap();
        selectCell({ ...pressed, x: event.clientX, y: event.clientY });
    });
    if (view === views.map) {
        view.viewport.addEventListener("contextmenu", (event) => {
            if (!view.gridElement?.contains(event.target)) return;
            event.preventDefault();
            cancelTap();
            if (mode === "command" && event.button === 2 &&
                (event.pointerType === "mouse" || (!event.pointerType && finePointer.matches)))
                selectCell({ x: event.clientX, y: event.clientY, request }, true);
        });
        view.viewport.addEventListener("scroll", cancelTap);
        document.addEventListener("touchstart", (event) => {
            if (event.touches.length > 1) {
                cancelTap();
                cancelMapSwipe();
            }
        }, { capture: true, passive: true });
    }
}

document.addEventListener("contextmenu", (event) => {
    if (event.pointerType === "touch" && !event.target.matches('input[type="text"], textarea'))
        event.preventDefault();
});

bindMapControl(zoomOut, () => changeZoom(-1));
bindMapControl(zoomIn, () => changeZoom(1));

function touchDistance(first, second) {
    return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
}

const mapViewport = views.map.viewport;
const zoomStepRatio = 1.18;
const touchOptions = { capture: true, passive: false };
let multiTouch = false;
let zoomDistance;
let zoomViewport;
let mapPanPosition;

function mapGestureViewport() {
    return activeView.viewport.hidden ? mapViewport : activeView.viewport;
}

document.addEventListener("touchstart", (event) => {
    if (event.touches.length < 2) return;
    cancelControlGesture();
    const [first, second] = event.touches;
    if (!multiTouch) {
        const viewport = mapGestureViewport();
        if (viewport.hidden || !viewport.contains(first.target) || !viewport.contains(second.target)) return;
        zoomViewport = viewport;
    }
    if (event.cancelable) event.preventDefault();
    zoomDistance = !multiTouch && event.touches.length === 2 ? touchDistance(first, second) : undefined;
    mapPanPosition = zoomDistance !== undefined && zoomViewport === mapViewport ?
        { x: (first.clientX + second.clientX) / 2, y: (first.clientY + second.clientY) / 2 } : undefined;
    multiTouch = true;
}, touchOptions);

document.addEventListener("touchmove", (event) => {
    if ((controlGesture || sectionSwipe?.horizontal) && event.cancelable) event.preventDefault();
    if (!multiTouch) return;
    if (event.cancelable) event.preventDefault();
    if (zoomDistance === undefined || event.touches.length !== 2) return;
    const [first, second] = event.touches;
    if (zoomViewport !== mapGestureViewport() || zoomViewport.hidden ||
        ![first, second].every(({ clientX, clientY }) =>
            zoomViewport.contains(document.elementFromPoint(clientX, clientY)))) {
        zoomDistance = undefined;
        mapPanPosition = undefined;
        return;
    }
    if (mapPanPosition) {
        const x = (first.clientX + second.clientX) / 2;
        const y = (first.clientY + second.clientY) / 2;
        zoomViewport.scrollLeft += mapPanPosition.x - x;
        zoomViewport.scrollTop += mapPanPosition.y - y;
        mapPanPosition = { x, y };
    }
    const distance = touchDistance(first, second);
    if (distance === 0) return;
    if (zoomDistance > 0) {
        const steps = Math.trunc(Math.log(distance / zoomDistance) / Math.log(zoomStepRatio));
        if (steps === 0 || (mapPanPosition && Math.abs(distance - zoomDistance) < 12)) return;
        if (changeZoom(steps, mapPanPosition)) {
            zoomDistance = undefined;
            return;
        }
    }
    zoomDistance = distance;
}, touchOptions);

function endTouches(event) {
    if (!multiTouch) return;
    if (event.cancelable) event.preventDefault();
    zoomDistance = undefined;
    zoomViewport = undefined;
    if (mapPanPosition) draw();
    mapPanPosition = undefined;
    multiTouch = event.touches.length > 0;
}

document.addEventListener("touchend", endTouches, touchOptions);
document.addEventListener("touchcancel", endTouches, touchOptions);
for (const type of ["gesturestart", "gesturechange"]) {
    document.addEventListener(type, (event) => {
        const viewport = mapGestureViewport();
        if (!viewport.hidden && viewport.contains(event.target)) event.preventDefault();
    });
}

const viewResize = new ResizeObserver((entries) => {
    const overlay = entries.find(entry => entry.target === mapOverlay);
    if (overlay) mainView.style.setProperty("--map-overlay-height", `${overlay.contentRect.height}px`);
    if (activeView.viewport.hidden || !entries.some(({ target }) => target === activeView.viewport ||
        (activeView !== views.terminal &&
            (target === viewBar || target === mapEffects || target === monsterHealth || target === mapOverlay)))) return;
    const gap = parseFloat(getComputedStyle(main).gap);
    const height = activeView.viewport.clientHeight - (mapEffects.hidden ? 0 : mapEffects.offsetHeight + gap);
    const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const inWorld = main.classList.contains("in-world");
    const length = Math.max(viewBar.offsetWidth, viewBar.offsetHeight);
    const inset = parseFloat(getComputedStyle(viewBar).marginBlockEnd);
    const spare = height - (inWorld && mapOverlay.offsetHeight ? mapOverlay.offsetHeight + gap : 0)
        - length - 2 * inset;
    const short = main.classList.toggle("short-map", spare < (main.classList.contains("short-map") ? gap : 0));
    main.classList.toggle("shared-tools", !short && inWorld && spare < monsterHealth.offsetHeight + gap);
    const tinyHeight = 44 + 9 * fontSize;
    main.classList.toggle("tiny-map", short && height < tinyHeight &&
        activeView.viewport.clientWidth >= length + 4 * fontSize);
    mapEffectsFit = mainView.clientHeight >= tinyHeight;
    updateMapEffects();
    if (short) mainView.style.setProperty("--tools-width", `${length}px`);
    if (activeView === views.map && (main.classList.contains("in-world") || context.list)) {
        const top = activeView.viewport.getBoundingClientRect().top;
        const covered = mapTop(top) - top;
        const offset = covered ? `${covered}px` : "";
        if (mapDanger.style.getPropertyValue("--map-danger-top") !== offset)
            mapDanger.style.setProperty("--map-danger-top", offset);
    }
    if (activeView === views.map && (inspectionPanel.hidden ||
        (context.list && !context.listSelection?.cell))) draw();
    else recenterView();
});
for (const { viewport } of Object.values(views)) viewResize.observe(viewport);
viewResize.observe(viewBar);
viewResize.observe(mapOverlay);
viewResize.observe(mapEffects);
viewResize.observe(monsterHealth);
let mapHiddenByList = false;
let mapScaleTimer;
const mapResize = new ResizeObserver((entries) => {
    const grid = entries.find(entry => entry.target === views.map.gridElement);
    const layout = views.map.zoomLayout;
    if (entries.some(entry => entry.target === document.documentElement) ||
        (grid?.contentRect.width && layout && layout.font !== getComputedStyle(document.documentElement).fontSize)) {
        clearTimeout(mapScaleTimer);
        mapScaleTimer = setTimeout(() => {
            views.map.zoomPending = true;
            if (activeView === views.map) draw();
        }, 200);
    }
    if (grid) {
        const returning = mapHiddenByList;
        mapHiddenByList = !grid.contentRect.width && (inspectionExpanded || (!picker.hidden && pickerExpanded));
        const position = views.map.position;
        const positioned = position?.width === grid.contentRect.width && position.height === grid.contentRect.height;
        if (entries.length === 1 && (positioned || isLooking() || returning || mapHiddenByList)) return;
    }
    if (activeView === views.map && !hud.hidden && !hud.inert) recenterView();
});
mapResize.observe(document.documentElement);
mapResize.observe(views.map.gridElement);
views.map.viewport.addEventListener("scroll", draw, { passive: true });

function requestBackgroundSave() {
    closeMonsterRecall();
    cancelControlGesture();
    cancelMapSwipe();
    if (!worker || stopped || backgroundSaveRequested) return;
    backgroundSaveRequested = true;
    worker.postMessage({ type: "background-save" });
}

document.addEventListener("visibilitychange", () => {
    updateDangerIndicator();
    if (document.hidden) {
        buttonPress = undefined;
        requestBackgroundSave();
    } else backgroundSaveRequested = false;
});
window.addEventListener("pagehide", requestBackgroundSave);
window.addEventListener("blur", cancelMapSwipe);
window.addEventListener("blur", cancelControlGesture);
window.addEventListener("pageshow", () => {
    if (!document.hidden) backgroundSaveRequested = false;
});

function directionForKey(key) {
    return mapDirections.findIndex((entry, index) => entry && (entry.key === key ||
        String(index) === key || (world?.roguelike && entry.roguelike === key)));
}

let travelStopKey;
document.addEventListener("keyup", event => {
    if (event.key === travelStopKey) travelStopKey = undefined;
});

document.addEventListener("keydown", (event) => {
    if (main.inert) return;
    if (event.repeat && (event.key === "Escape" || event.key === "Enter") && !event.isComposing &&
        !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        return;
    }
    cancelMapSwipe();
    if (storeCommands.open) {
        const buttons = [...storeCommands.querySelectorAll("button")];
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            const index = buttons.indexOf(document.activeElement);
            buttons[(index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length].focus();
        } else if (!event.repeat && !event.metaKey && !event.altKey) {
            const key = event.ctrlKey ? "Ctrl+" + event.key.toUpperCase() : event.key;
            const command = buttons.find(button => button.dataset.key === key);
            if (command) {
                event.preventDefault();
                command.click();
            }
        }
        return;
    }
    if (saveErrorDialog.open || deleteSaveDialog.open || recoveryDialog.open || importSaveDialog.open || exportSaveDialog.open ||
        journalDialog.open || messageDialog.open || monsterDialog.open) return;
    if (menu?.search || event.target === knowledgeSearch) {
        if (event.isComposing) return;
        if (event.key === "Escape") {
            event.preventDefault();
            if (!event.repeat) sendInput({ type: "key", code: keyCode("Escape") });
        } else if (event.key === "ArrowDown" || (event.key === "ArrowUp" && event.target !== knowledgeSearch) ||
            (event.key === "Enter" && event.target === knowledgeSearch)) {
            event.preventDefault();
            const buttons = [...pageList.rows.querySelectorAll("button:enabled")].filter(button => button.getClientRects().length);
            const step = event.key === "ArrowUp" ? -1 : 1;
            const next = buttons.indexOf(document.activeElement) + step;
            (next < 0 ? knowledgeSearch : buttons[Math.min(next, buttons.length - 1)])?.focus();
        }
        return;
    }
    if (!messagePause.hidden) {
        if ((event.target === pausedRecall || zoom.contains(event.target)) && (event.key === "Enter" || event.key === " ")) return;
        if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
        const code = keyCode(event.key);
        if (code && event.key !== "Tab") {
            event.preventDefault();
            if (!event.repeat) acknowledgeMessage(code);
        }
        return;
    }
    if (mode === undefined || saving || deletingSave || event.isComposing || event.altKey) return;
    if (!characterNameEditor.hidden) {
        if (event.key === "Escape") {
            event.preventDefault();
            if (request !== undefined && !event.repeat) editCharacterName(false);
        }
        return;
    }
    if (context.birthStats && (event.target === birthNameValue || event.target === birthHistoryValue)) {
        if (event.key === "Escape") {
            event.preventDefault();
            event.target.blur();
        }
        return;
    }
    if (isTextEntry(mode)) {
        if (event.key === "Escape" || (mode === "name" && event.key === "*" && !event.ctrlKey && !event.metaKey)) {
            event.preventDefault();
            if (!event.repeat) sendInput({ type: "key", code: keyCode(event.key) });
        }
        return;
    }
    if (mode === "help") {
        const key = event.key.toUpperCase();
        const button = helpButtons.find(button => button.getAttribute("aria-keyshortcuts") === key);
        if (event.ctrlKey || event.metaKey || (!button && key !== "ESCAPE" && key !== "?")) return;
        event.preventDefault();
        if (event.repeat) return;
        if (button) showHelpPage(button.dataset.helpPage);
        else backFromHelp();
        return;
    }
    if (!unavailableScreen.hidden) {
        if (event.key === "Escape") {
            event.preventDefault();
            if (!event.repeat) sendInput({ type: "key", code: keyCode("Escape") });
        }
        return;
    }
    if (event.repeat && event.key === travelStopKey) {
        event.preventDefault();
        return;
    }
    if ((exploring || runningByDirection) && !event.ctrlKey && !event.metaKey &&
        event.key !== "5" && directionForKey(event.key) > 0) {
        travelStopKey = event.key;
        interruptAction(stopAction);
        event.preventDefault();
        return;
    }
    if (event.key === "Escape" && pendingInput !== undefined && (running || !stopAction.hidden)) {
        interruptAction(stopAction);
        event.preventDefault();
        return;
    }
    if (event.isComposing && menu?.equipment) return;
    if (event.key === "Escape" && closeInputPanel(mode !== "key")) {
        event.preventDefault();
        return;
    }
    const listSelection = context.listSelection;
    if (listSelection && request !== undefined && event.key === "r" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (!event.repeat && !closeInputPanel(false)) openListDetails(listSelection);
        return;
    }
    if (openPanel === "menu" || openPanel === "commands" || openPanel === "shortcuts" || openPanel === "shortcutCommands") {
        activatePanelShortcut(event);
        return;
    }
    if (openPanel || listSelection?.reading) return;
    if (!characterTabs.hidden && !event.ctrlKey && !event.metaKey &&
        (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        if (!event.repeat) characterTabs.children[event.key === "ArrowLeft" ? 0 : 1].click();
        return;
    }
    if (menu?.title === "Knowledge" && !menu.search && !pageList.sections.hidden &&
        !event.ctrlKey && !event.metaKey && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        navigateSectionList(event);
        return;
    }
    if (menu?.equipment && event.key !== "Escape") {
        if (!event.ctrlKey && !event.metaKey) navigateSectionList(event);
        return;
    }
    if (event.ctrlKey || event.metaKey) {
        const key = event.key.toLowerCase();
        if (mode === "key" && event.ctrlKey && !event.metaKey && /^[a-z]$/.test(key)) {
            event.preventDefault();
            if (!event.repeat) sendInput({ type: "key", code: key.charCodeAt(0) & 31 });
            return;
        }
        const code = event.metaKey ? (key === "s" ? keyCode("Save") : 0) :
            /^[a-z]$/.test(key) ? key.charCodeAt(0) & 31 : 0;
        if (mode === "command" && request !== undefined && !event.shiftKey && code) {
            event.preventDefault();
            if (!event.repeat) sendInput({ type: "key", code });
        }
        return;
    }
    if (event.key === "Enter" && menu?.birth &&
        activeList.rows.contains(event.target) && event.target.closest('[data-menu-cursor]')) {
        event.preventDefault();
        if (!event.repeat) sendInput({ type: "menu-row", code: menuCursor });
        return;
    }
    if ((event.key === "Enter" || event.key === " ") &&
        event.target instanceof Element && event.target.closest("button, a, summary")) return;
    if (!mapCellActions.hidden && !mapDirectionAction && mapLists.hidden) {
        const stairKey = context.mapCell.here && ["<", ">"].includes(event.key);
        const key = keyCode(event.key);
        const matches = context.mapCell.actions.filter(action => action.key === key);
        const action = matches.length === 1 ? matches[0] : undefined;
        if (stairKey || action?.targets || (action && event.key === "/")) {
            event.preventDefault();
            if (action && !event.repeat) mapActionButton(action)?.click();
            return;
        }
    }
    const navigationMenu = !mapLists.hidden ? mapLists :
        !mapCellActions.hidden && context.mapCell?.here && !mapDirectionAction ? mapCellActions : undefined;
    if (navigationMenu === mapCellActions && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        if (mapActionFooter.contains(document.activeElement)) {
            const buttons = mapActionFooter.querySelectorAll("button:enabled:not([hidden])");
            const next = event.key === "ArrowLeft" ? buttons[0] : buttons[buttons.length - 1];
            next?.focus();
        }
        return;
    }
    if (navigationMenu && (["ArrowUp", "ArrowDown"].includes(event.key) ||
        (navigationMenu === mapLists && ["ArrowLeft", "ArrowRight"].includes(event.key)))) {
        event.preventDefault();
        const buttons = [...navigationMenu.querySelectorAll("button:enabled:not([hidden])")]
            .filter(button => button.getClientRects().length);
        const index = buttons.indexOf(document.activeElement);
        const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
        const next = forward ? buttons[index + 1] ?? buttons[0] : buttons[index - 1] ?? buttons.at(-1);
        next?.focus();
        return;
    }
    if (mapDirectionAction && event.key !== "Tab") {
        event.preventDefault();
        if (!event.repeat) {
            chooseMapDirection(directionForKey(event.key));
        }
        return;
    }
    if ((mode === "results-list" || mode === "results-file") && event.key !== "Escape" &&
        event.key !== context.resultsList?.action?.key) return;
    if (mode === "birth-review" && !["Enter", "Escape", "s", "S"].includes(event.key) &&
        (!context.rerollCharacter || !["r", "R"].includes(event.key))) return;
    if (mode === "character" && event.key === "c" && !characterNameEdit.hidden) {
        event.preventDefault();
        if (!event.repeat) editCharacterName(true);
        return;
    }
    if (mode === "character" && characterScreen.contains(event.target) &&
        [" ", "ArrowUp", "ArrowDown"].includes(event.key)) return;

    if (event.key === "Tab" || (menu?.card?.lighting && event.key !== "Escape")) return;
    if (menu?.card && event.target === pickerHeading && event.key === "Enter") {
        event.preventDefault();
        return;
    }
    if (menu && event.key === "Enter") {
        event.preventDefault();
        if (menu.rows.some((row) => row.index === menuCursor && row.enabled)) {
            sendInput({ type: "menu-row", code: menuCursor });
        } else if (mode === "save-slots" && !menu.rows.length) {
            menuActions.querySelector('button[data-input="new-game"]')?.click();
        }
        return;
    }
    if (mode === "details" && context.detail !== undefined &&
        !["Escape", "Enter", "[", "]"].includes(event.key) &&
        event.key !== context.browseKey &&
        !(context.sortByExp !== undefined && event.key === "x")) return;
    const code = keyCode(event.key);
    if (code) {
        if (mode === "birth-stats") birthStatsScreen.classList.add("keyboard-navigation");
        event.preventDefault();
        if (!event.repeat || (mode === "command" && event.key.startsWith("Arrow")) ||
            (mode === "option-number" && event.key === "Backspace")) {
            sendInput({ type: "key", code });
        }
    }
});

async function start() {
    lastJournal = undefined;
    retry.hidden = true;
    launch.classList.remove("error");
    if (!offlineController()) {
        progress.removeAttribute("value");
        progress.hidden = false;
        status.textContent = "Downloading Angband for offline play…";
    }

    try {
        const ready = await prepareOffline((percent) => {
            progress.value = Math.max(progress.value, percent);
            status.textContent = `Downloading Angband for offline play… ${Math.floor(progress.value)}%`;
        });
        if (!ready) {
            window.location.reload();
            return;
        }
    } catch (error) {
        console.error(error);
        status.textContent = error.message;
        launch.classList.add("error");
        progress.hidden = true;
        retry.hidden = false;
        return;
    }

    progress.hidden = true;
    status.textContent = "Starting Angband…";
    try {
        const workerURL = new URL("./engine-worker.js", import.meta.url);
        if (preferences.lastSave) workerURL.searchParams.set("slot", preferences.lastSave);
        worker = new Worker(workerURL, { type: "module" });
        worker.addEventListener("message", handleWorkerMessage);
        worker.addEventListener("error", (event) => {
            console.error(event.message);
            stop("Could not start Angband.", true);
        });
    } catch (error) {
        console.error(error);
        status.textContent = "Could not start Angband.";
        launch.classList.add("error");
        retry.hidden = false;
    }
}

retry.addEventListener("click", () => {
    if (stopped) window.location.reload();
    else void start();
});
start();

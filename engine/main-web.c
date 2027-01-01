/* Copyright (C) 2026 PocketAngband contributors. SPDX-License-Identifier: GPL-2.0-only */

#include "main.h"
#include "buildid.h"
#include "cave.h"
#include "effects.h"
#include "effects-info.h"
#include "game-input.h"
#include "game-world.h"
#include "grafmode.h"
#include "init.h"
#include "message.h"
#include "mon-desc.h"
#include "mon-lore.h"
#include "mon-predicate.h"
#include "mon-util.h"
#include "monster.h"
#include "obj-chest.h"
#include "obj-desc.h"
#include "obj-gear.h"
#include "obj-ignore.h"
#include "obj-info.h"
#include "obj-knowledge.h"
#include "obj-pile.h"
#include "obj-properties.h"
#include "obj-tval.h"
#include "obj-util.h"
#include "object.h"
#include "player.h"
#include "player-attack.h"
#include "player-calcs.h"
#include "player-properties.h"
#include "player-spell.h"
#include "player-timed.h"
#include "player-util.h"
#include "project.h"
#include "savefile.h"
#include "store.h"
#include "target.h"
#include "trap.h"
#include "ui-command.h"
#include "ui-display.h"
#include "ui-menu.h"
#include "ui-game.h"
#include "ui-input.h"
#include "ui-keymap.h"
#include "ui-knowledge.h"
#include "ui-map.h"
#include "ui-mon-lore.h"
#include "ui-object.h"
#include "ui-output.h"
#include "ui-player.h"
#include "ui-prefs.h"
#include "ui-target.h"
#include "z-file.h"
#include "z-rand.h"
#include "z-type.h"
#include <emscripten.h>

enum { TRAVEL_STEP_DELAY_MS = 40, EXPLORE_SHORT_DELAY_MS = 10 };

static enum web_input_mode input_mode;
static int monster_recall_request;
static const char *input_prompt;
struct web_text_entry {
    const char *title;
    const struct object *item;
    const char *note;
    bool automatic;
};

static const struct web_text_entry *text_entry;
static const char *cast_warning;
static cmd_code direction_command;
static struct command *aim_command;
static cmd_code aim_action;
static bool aim_at_monster;
static int aim_beam_length;
static bool aim_strike;
static struct command *effect_spell;
static bool web_has_overhead_map(void);
static bool walk_destination(struct loc grid);
static struct monster *obvious_map_monster(struct loc grid);
static bool background_save;
static bool store_changed;
static bool checkpoint_dirty;
static bool checkpoint_failed;
static const struct player_shape *checkpoint_shape;
static uint32_t checkpoint_energy = UINT32_MAX;
static uint32_t damage_energy;
static int pending_damage;
static int last_damage;
static unsigned damage_sequence;
static int forced_turns;
static int forced_start_hp;
static bool was_paralyzed;
static bool was_knocked_out;
static bool action_messages_pending;
static bool capture_explore_stop;
static bool capture_next_explore_stop_message;
static void web_text_color(char *buffer, size_t size, int attr);
static const char *const input_modes[] = {
    [WEB_INPUT_TERMINAL] = "terminal",
    [WEB_INPUT_COMMAND] = "command",
    [WEB_INPUT_MENU] = "menu",
    [WEB_INPUT_NAME] = "name",
    [WEB_INPUT_TEXT] = "text",
    [WEB_INPUT_KEY] = "key",
    [WEB_INPUT_QUANTITY] = "quantity",
    [WEB_INPUT_CONFIRM] = "confirm",
    [WEB_INPUT_AIM] = "aim",
    [WEB_INPUT_TARGET] = "target",
    [WEB_INPUT_LOCATE] = "locate",
    [WEB_INPUT_SAVE_SLOTS] = "save-slots",
    [WEB_INPUT_DIRECTION] = "direction",
    [WEB_INPUT_RUN_DIRECTION] = "run-direction",
    [WEB_INPUT_MORE] = "more",
    [WEB_INPUT_REST] = "rest",
    [WEB_INPUT_OVERVIEW] = "overview",
    [WEB_INPUT_DETAILS] = "details",
    [WEB_INPUT_HELP] = "help",
    [WEB_INPUT_MESSAGE_RECALL] = "message-recall",
    [WEB_INPUT_HISTORY] = "history",
    [WEB_INPUT_BIRTH_STATS] = "birth-stats",
    [WEB_INPUT_BIRTH_ROLL] = "birth-roll",
    [WEB_INPUT_BIRTH_REVIEW] = "birth-review",
    [WEB_INPUT_CHARACTER] = "character",
    [WEB_INPUT_SPLASH] = "splash",
    [WEB_INPUT_OPTION_NUMBER] = "option-number",
    [WEB_INPUT_VICTORY] = "victory",
    [WEB_INPUT_RESULTS_LIST] = "results-list",
    [WEB_INPUT_RESULTS_FILE] = "results-file",
    [WEB_INPUT_RETIRE] = "retire",
};

enum web_input_mode web_set_input_mode(enum web_input_mode mode)
{
    enum web_input_mode previous = input_mode;
    input_mode = mode;
    return previous;
}

char web_choose_shape_action(const char *verb)
{
    struct menu *menu = menu_dynamic_new();
    char title[96], action[96];
    strnfmt(title, sizeof(title), "Change back and %s?", verb);
    strnfmt(action, sizeof(action), "Change back and %s", verb);
    menu->title = title;
    menu->selections = "yrn";
    menu->web_no_keyboard = true;
    menu_dynamic_add(menu, action, 'y');
    menu_dynamic_add(menu, "Return to normal", 'r');
    menu_dynamic_add(menu, "Stay in current form", 'n');
    menu->cursor = 2;
    menu_layout(menu, &SCREEN_REGION);
    int result = menu_dynamic_select(menu);
    menu_dynamic_free(menu);
    return result == 'y' || result == 'r' ? result : 'n';
}

const char *web_set_prompt(const char *prompt)
{
    const char *previous = input_prompt;
    input_prompt = prompt;
    return previous;
}

static bool web_edit_text(const struct web_text_entry *entry, const char *prompt, char *buf, size_t size)
{
    const struct web_text_entry *previous = text_entry;
    text_entry = entry;
    bool entered = get_string(prompt, buf, size);
    text_entry = previous;
    return entered;
}

bool web_get_command_string(struct command *cmd, const char *title, const char *prompt, char *buf, size_t size)
{
    struct object *obj = NULL;
    if (cmd->code == CMD_INSCRIBE) cmd_get_arg_item(cmd, "item", &obj);
    struct web_text_entry entry = { .title = title, .item = obj, .note = obj ? quark_str(obj->note) : NULL };
    return web_edit_text(&entry, prompt, buf, size);
}

bool web_edit_autoinscription(struct object_kind *kind, const char *rune, const char *note,
        char *buf, size_t size)
{
    char title[256];
    struct object obj = { 0 };
    if (kind) {
        obj.kind = kind;
        obj.tval = kind->tval;
        obj.sval = kind->sval;
        obj.number = 1;
        obj.known = &obj;
        if (kind->aware || !kind->flavor) {
            of_copy(obj.flags, kind->flags);
            obj.effect = kind->effect;
            obj.time = kind->time;
        }
        object_desc(title, sizeof(title), &obj, ODESC_BASE | ODESC_CAPITAL | ODESC_NO_SEEN, player);
    } else {
        my_strcpy(title, rune, sizeof(title));
        my_strcap(title);
    }
    struct web_text_entry entry = { .title = title, .item = kind ? &obj : NULL,
        .note = note, .automatic = true };
    my_strcpy(buf, note ? note : "", size);
    return web_edit_text(&entry, "Inscribe with:", buf, size);
}

const char *web_set_text_prompt(const char *prompt)
{
    if (input_mode == WEB_INPUT_QUANTITY || (text_entry && (text_entry->item || text_entry->automatic)))
        Term_gotoxy(0, 0);
    return web_set_prompt(prompt);
}

EM_JS(void, clear_action_messages, (void), {
    Module['actionMessages'] = [];
});

void web_clear_displayed_messages(void)
{
    if (!action_messages_pending) clear_action_messages();
}

bool web_has_pending_messages(void)
{
    return action_messages_pending;
}

void web_mark_messages_displayed(void)
{
    action_messages_pending = false;
}

EM_JS(void, web_explore_stopped, (void), {
    if (!Module['exploreStop']) Module['exploreStop'] = {};
});

bool web_capture_explore_stop(bool capture)
{
    capture_explore_stop = capture && player->upkeep->exploring;
    if (capture_explore_stop) web_explore_stopped();
    else capture_next_explore_stop_message = false;
    return capture_explore_stop;
}

void web_mark_next_explore_stop_message(void)
{
    capture_next_explore_stop_message = capture_explore_stop;
}

EM_JS(void, mark_explore_stop_message, (void), {
    const message = Module['actionMessages'].at(-1);
    if (message && !Module['exploreStop'].message) {
        /* The journal needs the same entry to distinguish identical messages. */
        Module['exploreStop'].message = message;
        message.exploreStop = true;
    }
});

void web_mark_explore_stop_message(void)
{
    if (capture_explore_stop && action_messages_pending) {
        mark_explore_stop_message();
        web_capture_explore_stop(false);
    }
}

EM_JS(void, web_mark_incoming_hit, (void), {
    const message = Module['actionMessages'].at(-1);
    if (message) message.incomingHit = true;
});

void web_note_damage(int damage)
{
    pending_damage += damage;
    damage_sequence++;
}

EM_JS(void, web_begin_command, (void), {
    Module['commandStart'] = Module['journalCount'] || 0;
});

EM_JS(void, web_commit_turn, (void), {
    if (Module['turnStart'] !== Module['commandStart']) {
        Module['turnStart'] = Module['commandStart'];
        Module['journalChanged'] = true;
    }
});

static const char *message_warning(int type)
{
    if (type == MSG_HITPOINT_WARN) return "low-hp";
    if (type == MSG_DRAIN_STAT) return "stat-drain";
    return NULL;
}

EM_JS(void, append_action_message, (const char *message, int type, const char *color, bool notice, bool recovery, bool attack, const char *warning), {
    const entries = Module['actionMessages'];
    const text = UTF8ToString(message);
    const previous = entries.at(-1);
    Module['journalChanged'] = true;
    if (previous?.text === text && previous.type === type && previous.id > (Module['commandStart'] || 0)) {
        previous.count++;
        return;
    }
    const id = (Module['journalCount'] || 0) + 1;
    Module['journalCount'] = id;
    const entry = { id, text, type, count: 1, color: UTF8ToString(color), notice: !!notice,
        recovery: !!recovery, attack: !!attack, warning: warning ? UTF8ToString(warning) : null };
    entries.push(entry);
    if (!Module['recentMessages']) Module['recentMessages'] = [];
    const recent = Module['recentMessages'];
    const last = recent.at(-1);
    if (last?.text === text && last.type === type) {
        entry.previousCount = (last.previousCount || 0) + last.count;
        if (Module['exploreStop']?.message === last) {
            Module['exploreStop'].message = entry;
            entry.exploreStop = true;
        }
        recent.pop();
    }
    recent.push(entry);
    const recentLimit = 30;
    if (recent.length > recentLimit) {
        const start = Module['turnStart'] || 0;
        const keep = new Set(recent.slice(-recentLimit));
        for (const key of ["warning", "incomingHit", "recovery", "attack", "exploreStop"]) {
            keep.add(recent.findLast(item => item.id > start && item[key]));
        }
        keep.add(recent.find(item => item.id > start && item.text === "You have won the game!"));
        Module['recentMessages'] = recent.filter(item => keep.has(item));
    }
});

bool web_capture_action_message(const char *message, int type)
{
    if (!player || !character_dungeon || player->is_dead || !player->upkeep->playing) return false;
    if (!*message) return true;
    web_clear_displayed_messages();
    char color[8];
    web_text_color(color, sizeof(color), message_type_color(type));
    bool attack = type == MSG_HIT || type == MSG_MISS || type == MSG_SHOOT_HIT ||
        (type >= MSG_HIT_GOOD && type <= MSG_HIT_HI_SUPERB) ||
        type == MSG_KILL || type == MSG_KILL_UNIQUE || type == MSG_KILL_KING;
    append_action_message(message, type, color, type == MSG_NOTICE, type == MSG_RECOVER, attack, message_warning(type));
    action_messages_pending = true;
    if (capture_next_explore_stop_message) web_mark_explore_stop_message();
    return true;
}

void web_add_journal_message(const char *message)
{
    message_add(message, MSG_GENERIC);
    web_capture_action_message(message, MSG_GENERIC);
}

bool web_confirm_cast(struct command *cmd, const char *warning, const char *prompt)
{
    message_add(warning, MSG_GENERIC);
    cast_warning = warning;
    web_set_aim_command(cmd);
    bool confirmed = get_check(prompt);
    cast_warning = NULL;
    web_set_aim_command(NULL);
    return confirmed;
}

cmd_code web_set_direction_command(cmd_code code)
{
    cmd_code previous = direction_command;
    direction_command = code;
    return previous;
}

EM_JS(void, set_aim_options, (bool current, int target_count,
        int x, int y, const int *path, int length, const char *description, bool can_inspect,
        bool location_only, bool monster_only, bool can_select, bool targets_player, int aim_direction), {
    Module['inputContext'] = { current: !!current, targetCount: target_count, target: current ? { x, y } : undefined,
        aimPath: length ? HEAP32.slice(path >>> 2, (path >>> 2) + length) : undefined,
        aimDirection: aim_direction, locationOnly: !!location_only, monsterOnly: !!monster_only, canSelect: !!can_select,
        targetDescription: UTF8ToString(description), canInspect: !!can_inspect, targetsPlayer: !!targets_player,
        prepared: Module['aimCommand'] };
});

EM_JS(void, set_aim_command, (const char *name, int mana), {
    Module['aimCommand'] = name ? { name: UTF8ToString(name), mana } : undefined;
});

EM_JS(void, set_cast_confirmation, (const char *name, int mana, int sp, int fail, const char *damage, bool lethal), {
    Module['aimCommand'] = { name: UTF8ToString(name), mana, sp, fail, damage: UTF8ToString(damage), lethal: !!lethal };
});

void web_set_aim_command(struct command *cmd)
{
    char name[192];
    int mana = -1, index;
    struct object *obj;
    aim_command = cmd;
    aim_action = cmd ? cmd->code : CMD_NULL;
    aim_at_monster = false;
    aim_beam_length = 0;
    aim_strike = false;
    if (!cmd) {
        set_aim_command(NULL, -1);
        return;
    }
    if (cmd->code == CMD_CAST && cmd_get_arg_choice(cmd, "spell", &index) == CMD_OK) {
        const struct class_spell *spell = spell_by_index(player, index);
        if (cast_warning) {
            char damage[80] = "";
            int maximum = web_spell_cost(damage, sizeof(damage), spell);
            set_cast_confirmation(spell->name, spell->smana, player->csp, spell_chance(index),
                damage, maximum > 0 && maximum > player->chp);
            return;
        }
        my_strcpy(name, spell->name, sizeof(name));
        web_spell_cost(name, sizeof(name), spell);
        for (struct effect *e = spell->effect; e; e = effect_next(e)) {
            if (e->index == EF_CURSE || e->index == EF_COMMAND || e->index == EF_SINGLE_COMBAT)
                aim_at_monster = true;
            if (e->index == EF_SHORT_BEAM)
                aim_beam_length = e->radius + (e->other > 0 ? player->lev / e->other : 0);
            if (e->index == EF_STRIKE) aim_strike = true;
        }
        mana = spell->smana;
    } else if (cmd_get_arg_item(cmd, "item", &obj) == CMD_OK && obj) {
        if (aim_action == CMD_USE) {
            if (tval_is_ammo(obj)) aim_action = CMD_FIRE;
            else if (tval_is_wand(obj)) aim_action = CMD_USE_WAND;
            else if (tval_is_rod(obj)) aim_action = CMD_USE_ROD;
            else if (obj_is_activatable(obj)) aim_action = CMD_ACTIVATE;
        }
        object_desc(name, sizeof(name), obj, ODESC_PREFIX | ODESC_FULL, player);
    } else {
        my_strcpy(name, cmd_verb(cmd->code), sizeof(name));
    }
    set_aim_command(name, mana);
}

bool web_requires_monster(void)
{
    return aim_at_monster || player->timed[TMD_COMMAND];
}

static bool aiming_projectile(void)
{
    return aim_action == CMD_FIRE || aim_action == CMD_THROW;
}

bool web_can_aim_at(struct loc grid)
{
    return square_in_bounds_fully(cave, grid) &&
        (!web_requires_monster() || target_able(square_monster(cave, grid)));
}

bool web_valid_aim(int dir)
{
    struct loc grid;
    if (dir != DIR_TARGET) return dir != DIR_UNKNOWN && !web_requires_monster();
    if (!target_okay()) return false;
    if (web_requires_monster()) return target_get_monster() != NULL;
    target_get(&grid);
    return web_can_aim_at(grid);
}

void web_set_effect_spell(struct command *cmd)
{
    effect_spell = cmd;
}

bool web_begin_spell_aim(void)
{
    if (!effect_spell) return false;
    web_set_aim_command(effect_spell);
    return true;
}

void web_mark_nearest_fire(void)
{
    if (aim_action == CMD_FIRE) aim_command->fire_at_nearest = true;
}

struct web_store_trade {
    struct store *store;
    struct object *item;
    const char *verb;
    int stock_index;
    int maximum;
    bool all;
};

static const struct web_store_trade *current_trade;

static int stock_price(struct store *store, struct object *stock, int amount)
{
    if (!tval_can_have_charges(stock) || amount == stock->number)
        return price_item(store, stock, false, amount);

    struct object part = { 0 };
    object_copy_amt(&part, stock, amount);
    int price = price_item(store, &part, false, amount);
    object_wipe(&part);
    return price;
}

int web_store_price_one(struct store *store, struct object *stock)
{
    return stock_price(store, stock, 1);
}

static int stock_limit(const struct web_store_trade *trade, bool single)
{
    struct object *stock = trade->item;
    struct store *store = trade->store;
    int high = MIN(single ? 1 : stock->number, inven_carry_num(player, stock));
    bool home = store->feat == FEAT_HOME;
    int unit_price = home ? 0 : web_store_price_one(store, stock);
    if (!home && unit_price > player->au) {
        msg("You do not have enough gold for this item.");
        return 0;
    }
    if (!high || (!home && !object_flavor_is_aware(stock) && pack_is_full())) {
        msg("You cannot carry that many items.");
        return 0;
    }
    if (home || high < 2) return high;
    if (!tval_can_have_charges(stock))
        return unit_price ? MIN(high, player->au / unit_price) : high;

    int low = 1;
    while (low < high) {
        int mid = low + (high - low + 1) / 2;
        if (stock_price(store, stock, mid) <= player->au) low = mid;
        else high = mid - 1;
    }
    return low;
}

static int quantity_maximum = -1;
static const char *quantity_action;

void web_set_quantity_action(const char *action)
{
    quantity_action = action;
}

static int quantity_amount(const char *value, int maximum, bool letter_means_all)
{
    if (streq(value, "*") || (letter_means_all && isalpha((unsigned char)value[0]) && !value[1]))
        return maximum;
    if (!value[0] || value[strspn(value, "0123456789")]) return -1;
    int amount = atoi(value);
    return amount <= maximum ? amount : -1;
}

int web_get_quantity(const char *prompt, int maximum)
{
    char value[8] = "1";
    int amount = -1;
    enum web_input_mode previous = web_set_input_mode(WEB_INPUT_QUANTITY);
    quantity_maximum = maximum;
    while (get_string(prompt, value, sizeof(value))) {
        amount = quantity_amount(value, maximum, true);
        if (amount >= 0) break;
    }
    quantity_maximum = -1;
    web_set_input_mode(previous);
    return amount;
}

int web_store_quantity(struct store *store, struct object *item, int stock_index, bool fixed)
{
    bool from_stock = stock_index >= 0;
    bool home = store->feat == FEAT_HOME;
    const char *verb = from_stock ? (home ? "Take" : "Buy") :
        home ? "Stash" : OPT(player, birth_no_selling) ? "Give" : "Sell";
    struct web_store_trade trade = { store, item, verb, stock_index, item->number, !from_stock && fixed };
    if (from_stock) trade.maximum = stock_limit(&trade, fixed);
    if (!trade.maximum) return 0;
    int owned = from_stock && (home || object_flavor_is_aware(item)) ? find_inven(item) : 0;
    char prompt[80], value[8] = "1";
    strnfmt(prompt, sizeof(prompt), "%s how many%s? (max %d)", verb,
        owned ? format(" (you have %d)", owned) : "", trade.maximum);

    enum web_input_mode previous = web_set_input_mode(WEB_INPUT_QUANTITY);
    if (trade.all) my_strcpy(value, "*", sizeof(value));
    current_trade = &trade;
    bool entered = get_string(prompt, value, sizeof(value));
    current_trade = NULL;
    web_set_input_mode(previous);
    if (!entered) return 0;
    return trade.all ? trade.maximum : MAX(0, quantity_amount(value, trade.maximum, false));
}

EM_JS(void, set_edit_value, (const char *value, int cursor, bool initial), {
    Module['inputContext'] = { value: UTF8ToString(value), cursor, initial: !!initial };
});

EM_JS(void, set_quantity_limit, (int maximum, bool valid, const char *verb), {
    Module['inputContext'].quantity = { maximum, valid: !!valid, verb: verb ? UTF8ToString(verb) : undefined };
});

EM_JS(void, set_trade_quote, (const char *verb, const char *item, int maximum, int amount,
        int price, int gold, bool usable, int stock_index, bool fixed), {
    Module['inputContext'].trade = { verb: UTF8ToString(verb), item: UTF8ToString(item), maximum, amount,
        price, gold, usable: !!usable, stockIndex: stock_index, fixed: !!fixed };
});

EM_JS(void, add_inscription_details, (const char *scope, const char *type, bool wearable, bool equipped,
        bool throwing, bool activation, bool fuel, bool readable, bool roguelike, bool pickup_always), {
    Module['inputContext'].inscription = { scope: UTF8ToString(scope), type: UTF8ToString(type), wearable: !!wearable,
        equipped: !!equipped, throwing: !!throwing, activation: !!activation, fuel: !!fuel,
        readable: !!readable, roguelike: !!roguelike, pickupAlways: !!pickup_always };
});

EM_JS(void, set_text_value, (const char *value, size_t size, bool multiline, int x, int y), {
    Module['inputContext'] = { value: UTF8ToString(value), textMaxBytes: size - 1,
        multiline: !!multiline, promptCell: x > 0 ? { x, y } : undefined };
});

void web_set_text_value(const char *value, size_t size, bool multiline, int x, int y)
{
    const struct object *obj = text_entry ? text_entry->item : NULL;
    const char *note = text_entry ? text_entry->note : NULL;
    set_text_value(note && strlen(note) >= size ? note : value, size, multiline, x, y);
    if (!obj && !(text_entry && text_entry->automatic)) return;
    const char *scope = !text_entry->automatic ? "item" : obj ? "kind" : "rune";
    bool known = obj && obj->known && obj->known->kind == obj->kind;
    bool wearable = known && tval_is_wearable(obj);
    bool equipped = wearable && object_is_equipped(player->body, obj);
    bitflag flags[OF_SIZE] = { 0 };
    if (known) object_flags_known(obj, flags);
    bool activation = wearable && object_effect(obj->known) && randcalc(obj->time, 0, MAXIMISE) > 0;
    bool fuel = known && tval_is_light(obj) && !equipped && (text_entry->automatic || obj->timeout > 0) &&
        of_has(flags, OF_TAKES_FUEL) && !of_has(flags, OF_NO_FUEL);
    add_inscription_details(scope, tval_find_name(known ? obj->tval : TV_NULL),
        wearable, equipped, of_has(flags, OF_THROWING), activation, fuel,
        known && tval_is_book_k(obj->kind) && obj_can_browse(obj),
        OPT(player, rogue_like_commands), OPT(player, pickup_always));
}

EM_JS(void, web_set_name_value, (const char *value, size_t size), {
    Module['inputContext'] = { value: UTF8ToString(value), nameMaxBytes: size - 1 };
});

EM_JS(int, web_read_text_fields, (char *buf, size_t size, char *history, size_t history_size), {
    const input = Module['submittedText'];
    Module['submittedText'] = undefined;
    const fits = (value, limit) => typeof value === "string" && !value.includes(String.fromCharCode(0)) &&
        lengthBytesUTF8(value) < limit;
    if (!fits(input?.value, size)) return 0;
    if (input.history !== undefined) {
        if (!history || !fits(input.history, history_size)) return 0;
        stringToUTF8(input.history, history, history_size);
    }
    stringToUTF8(input.value, buf, size);
    return input.history === undefined ? 1 : 2;
});

bool web_read_text(char *buf, size_t size)
{
    return web_read_text_fields(buf, size, NULL, 0) == 1;
}

static const char *direction_center_label(cmd_code command)
{
    if (command == CMD_OPEN && chest_check(player, player->grid, CHEST_OPENABLE))
        return "Open here";
    if (command == CMD_DISARM && chest_check(player, player->grid, CHEST_TRAPPED))
        return "Disarm here";
    return NULL;
}

void web_set_direction_center(bool available)
{
    const char *label = available ? direction_center_label(direction_command) : NULL;
    EM_ASM({
        Module['inputContext'] = { centerLabel: $0 ? UTF8ToString($0) : undefined };
    }, label);
}

EM_JS(void, publish_target_options, (bool free_aim, bool can_select,
        bool can_inspect, bool attack, bool looking, bool walk_to), {
    Module['targetOptions'] = { ...Module['inputContext'], freeAim: !!free_aim,
        canSelect: !!can_select, canInspect: !!can_inspect, attack: !!attack, looking: !!looking };
    if (walk_to) Module['targetOptions'].target.walkTo = true;
});

void web_set_target_options(bool free_aim, int count, bool can_select,
        bool can_inspect, bool attack, bool looking, int x, int y)
{
    struct loc grid = loc(x, y);
    web_set_aim_options(grid, count, free_aim, -1);
    publish_target_options(free_aim, can_select, can_inspect, attack, looking,
        looking && walk_destination(grid) && !obvious_map_monster(grid));
}

EM_JS(void, web_set_monster_sort, (bool by_exp), {
    Module['inputContext'] = { ...Module['inputContext'], sortByExp: !!by_exp };
});

static const void *list_block;
static bool list_items;

static void web_text_color(char *buffer, size_t size, int attr)
{
    const uint8_t *color = angband_color_table[attr];
    strnfmt(buffer, size, "#%02x%02x%02x", color[1], color[2], color[3]);
}

EM_JS(void, start_list, (int graphics_mode, const uint8_t *colors, int count), {
    Module['inputContext'] = { list: [], graphicsMode: graphics_mode,
        palette: HEAPU8.slice(colors, colors + 4 * count) };
});

void web_set_list_block(const void *block, bool items)
{
    if (items && player->timed[TMD_IMAGE]) return;
    list_block = block;
    list_items = items;
    if (block) start_list(use_graphics, &angband_color_table[0][0], MAX_COLORS);
}

bool web_is_list_block(const void *block)
{
    return block && block == list_block;
}

EM_JS(void, add_list_row, (const char *text, const char *location, const char *color), {
    Module['inputContext'].list.push({ text: UTF8ToString(text).trim(),
        location: location ? UTF8ToString(location).trim() : undefined,
        color: UTF8ToString(color) });
});

void web_add_list_row(const char *text, const char *location, int attr)
{
    char color[8];
    web_text_color(color, sizeof(color), attr);
    add_list_row(text, location, color);
}

EM_JS(void, web_set_list_entry, (wchar_t symbol, int symbol_attr, int race, int object), {
    const row = Module['inputContext'].list.at(-1);
    row.symbol = symbol;
    row.symbolAttr = symbol_attr;
    row.race = race;
    row.object = object;
});

EM_JS(void, set_list_row_cell, (int x, int y, bool walk_to), {
    Module['inputContext'].list.at(-1).cell = { x, y, walkTo: !!walk_to };
});

static struct loc overhead_cell(struct loc grid)
{
    const term *map = angband_term[WEB_MAP_TERM];
    return loc((grid.x - map->offset_x) * tile_width, (grid.y - map->offset_y) * tile_height);
}

static bool walk_destination(struct loc grid)
{
    return !player->timed[TMD_COMMAND] && !player->timed[TMD_IMAGE] &&
        square_in_bounds_fully(cave, grid) && !loc_eq(grid, player->grid) &&
        square_isknownpassable(player->cave, grid);
}

void web_set_list_row_cell(int dx, int dy)
{
    struct loc grid = loc_offset(player->grid, dx, dy);
    struct loc cell = overhead_cell(grid);
    set_list_row_cell(cell.x, cell.y, list_items && walk_destination(grid));
}

EM_JS(void, set_detail_text, (const wchar_t *text, const uint8_t *attrs, size_t length,
        const uint8_t *colors, int color_count, int graphics_mode, const char *destination), {
    const context = Module['inputContext'];
    const target = UTF8ToString(destination);
    if (target === "screen" && context?.list) {
        context.detail = "";
        return;
    }
    const detail = { codepoints: HEAPU32.slice(text >>> 2, (text >>> 2) + length),
        attributes: HEAPU8.slice(attrs, attrs + length), palette: HEAPU8.slice(colors, colors + 4 * color_count),
        graphicsMode: graphics_mode };
    if (target === "card") Module['inputMenu'].card = detail;
    else if (target === "menu") Module['inputMenu'].description = detail;
    else if (target === "list") Module['listDetail'] = detail;
    else if (target === "shortcut") Module['shortcutChoices'].at(-1).description = detail;
    else if (target === "trade") context.trade.description = detail;
    else if (target === "results") context.resultsList.sections.at(-1).entries.at(-1).description = detail;
    else if (context?.mapDetail) context.detail = detail;
    else Module['inputContext'] = { detail };
});

static void publish_details(textblock *tb, const char *destination)
{
    set_detail_text(textblock_text(tb), textblock_attrs(tb), textblock_length(tb),
        &angband_color_table[0][0], MAX_COLORS, use_graphics, destination);
}

EM_JS(void, set_menu_symbol, (int graphics, int attr, wchar_t symbol, const char *color,
        const char *destination, const char *label), {
    const target = UTF8ToString(destination);
    const menu = target === "search" ? Module['knowledgeSearch'] : Module['inputMenu'];
    const owner = target === "detail" ? Module['inputContext'].detail :
        target === "health" ? Module['worldMonsterHealth'] :
        target === "results" ? Module['inputContext'].resultsList.sections.at(-1).entries.at(-1) :
        target === "card" ? menu.card : menu.rows.at(-1);
    const visual = { graphics, attr, symbol, color: UTF8ToString(color) };
    if (label) {
        if (!owner.lighting) owner.lighting = [];
        owner.lighting.push({ ...visual, label: UTF8ToString(label) });
    } else {
        owner.visual = visual;
    }
});

static void publish_menu_symbol(int attr, wchar_t symbol, const char *destination, const char *label)
{
    char color[8];
    web_text_color(color, sizeof(color), attr % MAX_COLORS);
    set_menu_symbol(use_graphics, attr, symbol, color, destination, label);
}

void web_set_edit_value(const char *value, int cursor, bool initial)
{
    set_edit_value(value, cursor, initial);
    const struct web_store_trade *trade = current_trade;
    if (!trade) {
        if (quantity_maximum >= 0)
            set_quantity_limit(quantity_maximum, quantity_amount(value, quantity_maximum, true) >= 0, quantity_action);
        return;
    }

    bool home = trade->store->feat == FEAT_HOME;
    bool buying = trade->stock_index >= 0 && !home;
    int amount = trade->all ? trade->maximum : MAX(0, quantity_amount(value, trade->maximum, false));
    struct object part = { 0 };
    char name[512];
    object_copy_amt(&part, trade->item, amount ? amount : 1);
    object_desc(name, sizeof(name), &part, ODESC_PREFIX | ODESC_FULL | (buying ? ODESC_STORE : 0), player);
    bool selling = trade->stock_index < 0 && !home && !OPT(player, birth_no_selling);
    int price = buying || selling ? price_item(trade->store, &part, selling, part.number) : -1;
    bool usable = !buying || !tval_is_book_k(part.kind) || obj_can_browse(&part);
    set_trade_quote(trade->verb, name, trade->maximum, amount, price, player->au, usable, trade->stock_index,
        trade->all || trade->maximum == 1);
    object_wipe(&part);
    if (initial && !buying) {
        textblock *tb = object_info(trade->item, OINFO_NONE);
        publish_details(tb, "trade");
        textblock_free(tb);
    }
}

EM_JS(void, set_book_browse_key, (int key), {
    Module['inputContext'].browseKey = String.fromCharCode(key);
});

static void offer_item_shortcuts(struct object *obj);

static struct keypress show_details(textblock *tb, const char *header, int browse_key,
        uint8_t attr, wchar_t symbol, struct object *obj)
{
    enum web_input_mode previous = web_set_input_mode(WEB_INPUT_DETAILS);
    const char *previous_prompt = web_set_prompt(header);
    /* screen_save() redraws the map and erases the active targeting path. */
    if (previous != WEB_INPUT_TARGET) screen_save();
    publish_details(tb, "screen");
    if (obj && object_is_carried(player, obj)) offer_item_shortcuts(obj);
    if (symbol) publish_menu_symbol(attr, symbol, "detail", NULL);
    if (browse_key) set_book_browse_key(browse_key);
    struct keypress choice = inkey();
    web_set_prompt(previous_prompt);
    web_set_input_mode(previous);
    if (previous != WEB_INPUT_TARGET) screen_load();
    return choice;
}

struct keypress web_show_details(textblock *tb, const char *header, int browse_key, struct object *obj)
{
    return show_details(tb, header, browse_key, 0, 0, obj);
}

void web_show_monster_lore(textblock *tb, const char *name, uint8_t attr, wchar_t symbol)
{
    show_details(tb, name, 0, attr, symbol, NULL);
}

EM_JS(void, web_set_overview, (int width, int height), {
    Module['inputContext'] = { overview: { x: 1, y: 1, width, height } };
});

EMSCRIPTEN_KEEPALIVE void web_list_details(int race, int object)
{
    textblock *tb;
    if (race > 0 && race < z_info->r_max) {
        tb = textblock_new();
        lore_description(tb, &r_info[race], get_lore(&r_info[race]), false);
    } else if (object > 0 && object < cave->obj_max && cave->objects[object] && cave->objects[object]->known) {
        tb = object_info(cave->objects[object], OINFO_NONE);
    } else {
        return;
    }
    publish_details(tb, "list");
    textblock_free(tb);
}

EM_JS(void, web_set_option_notice, (const char *message), {
    Module['inputContext'] = { detail: UTF8ToString(message) };
});

EM_JS(void, web_set_history, (const char *text), {
    Module['inputContext'] = { detail: UTF8ToString(text) };
});

EM_JS(void, web_set_birth_review, (bool random_character), {
    Module['inputContext'] = { rerollCharacter: !!random_character };
});

EM_JS(bool, skip_splash, (void), {
    return !!Module['skipSplash'];
});

EM_JS(void, set_splash_version, (const char *version), {
    Module['inputContext'] = { version: UTF8ToString(version) };
});

EM_JS(bool, web_validating_import, (void), {
    return !!Module['validateImport'];
});

EM_JS(void, report_import_validation, (bool ok, const char *name, int level, const char *race,
        const char *class_name, int32_t turns, bool dead, bool random_artifacts, uint32_t seed), {
    Module['reportImport'](ok ? {
        name: UTF8ToString(name), level, race: UTF8ToString(race), className: UTF8ToString(class_name),
        turns, dead: !!dead,
        artifactSeed: random_artifacts ? (seed >>> 0).toString(16).padStart(8, "0") : undefined,
    } : undefined);
});

void web_show_splash(bool startup)
{
    if (startup && web_validating_import()) {
        if (EM_ASM_INT({ return !!Module['validateMemory']; }) && !lore_save("verified.txt")) quit(NULL);
        bool ok = EM_ASM_INT({ return !!Module['validateCharacter']; }) && savefile_load("/import-save", false);
        report_import_validation(ok, ok ? player->full_name : "", ok ? player->lev : 0,
            ok ? player->race->name : "", ok ? player->class->name : "",
            turn, ok && player->is_dead, ok && OPT(player, birth_randarts), seed_randart);
        quit(NULL);
    }
    if (startup) EM_ASM({ Module['userDirectory'] = UTF8ToString($0); }, ANGBAND_DIR_USER);
    if (startup && skip_splash()) return;
    enum web_input_mode previous = web_set_input_mode(WEB_INPUT_SPLASH);
    set_splash_version(buildver);
    (void)inkey();
    web_set_input_mode(previous);
}

EM_JS(void, web_finish_run, (bool new_game), {
    Module['afterRun'] = new_game ? "new-game" : "save-slots";
});

void web_cancel_birth(void)
{
    web_finish_run(false);
    quit(NULL);
}

EM_JS(void, web_set_outcome, (const char *kind, const char *name, const char *race,
        const char *class_name, int level, int depth, int32_t exp, int32_t gold,
        const char *cause, double timestamp, double saved_at), {
    Module['inputContext'] = { outcome: {
        kind: UTF8ToString(kind), name: UTF8ToString(name), race: UTF8ToString(race),
        className: UTF8ToString(class_name), level, depth, exp, gold,
        cause: UTF8ToString(cause), timestamp, savedAt: saved_at,
    } };
});

EM_JS(void, web_set_results_list, (const char *title), {
    Module['inputContext'] = { resultsList: { title: UTF8ToString(title), sections: [{ entries: [] }] } };
});

EM_JS(void, web_add_results_section, (const char *title), {
    Module['inputContext'].resultsList.sections.push({ title: UTF8ToString(title), entries: [] });
});

EM_JS(void, web_add_results_entry, (const char *text, const char *detail, bool highlighted), {
    Module['inputContext'].resultsList.sections.at(-1).entries.push({
        text: UTF8ToString(text), detail: detail ? UTF8ToString(detail) : "", highlighted: !!highlighted,
    });
});

EM_JS(void, set_results_file, (const char *title, const char *path, const char *filename), {
    Module['inputContext'] = { resultsFile: {
        title: UTF8ToString(title), filename: UTF8ToString(filename),
        data: path ? Module['readResultsFile'](UTF8ToString(path)) : undefined,
    } };
});

void web_wait_for_back(enum web_input_mode mode)
{
    enum web_input_mode previous = web_set_input_mode(mode);
    while (inkey().code != ESCAPE) {}
    web_set_input_mode(previous);
}

EM_JS(void, set_results_action, (int key, const char *label), {
    Module['inputContext'].resultsList.action = { key: String.fromCharCode(key), label: UTF8ToString(label) };
});

void web_set_results_item(textblock *description, int attr, wchar_t symbol)
{
    publish_details(description, "results");
    publish_menu_symbol(attr, symbol, "results", NULL);
}

bool web_show_results(int key, const char *label)
{
    if (!key) {
        web_wait_for_back(WEB_INPUT_RESULTS_LIST);
        return false;
    }
    set_results_action(key, label);
    enum web_input_mode previous = web_set_input_mode(WEB_INPUT_RESULTS_LIST);
    keycode_t choice;
    do {
        choice = inkey().code;
    } while (choice != ESCAPE && choice != key);
    web_set_input_mode(previous);
    return choice == key;
}

EM_JS(void, set_help_pages, (const char *help_dir, bool roguelike), {
    const directory = UTF8ToString(help_dir);
    const decoder = new TextDecoder();
    const read = (name) => {
        const data = Module['readResultsFile'](directory + "/" + name);
        return data ? decoder.decode(data) : "";
    };
    Module['inputContext'] = { help: {
        commands: read(roguelike ? "r_comm.txt" : "commands.txt"),
        symbols: read("symbols.txt"),
    } };
});

void web_show_help(bool roguelike)
{
    set_help_pages(ANGBAND_DIR_HELP, roguelike);
    web_wait_for_back(WEB_INPUT_HELP);
}

void web_show_generated_file(const char *title, const char *path, const char *filename)
{
    set_results_file(title, path, filename);
    if (path) file_delete(path);
    web_wait_for_back(WEB_INPUT_RESULTS_FILE);
}

bool web_get_export_filename(const char *suggested, char *filename, size_t size)
{
    my_strcpy(filename, suggested, size);
    return get_string("File name: ", filename, size) &&
        filename[0] && filename[0] != ' ';
}

EM_JS(void, send_file_download, (const char *path, const char *filename, const char *error), {
    Module['downloadFile'](path ? UTF8ToString(path) : undefined, UTF8ToString(filename), UTF8ToString(error));
});

void web_download_file(const char *path, const char *filename, const char *error)
{
    send_file_download(path, filename, error);
    if (path) file_delete(path);
}

EM_JS(void, web_set_character, (const char *name, const char *race, const char *class_name, const char *title,
        int level, const char *history, int hp, int max_hp, int sp, int max_sp, bool magic), {
    Module['characterSheet'] = {
        name: UTF8ToString(name), race: UTF8ToString(race), className: UTF8ToString(class_name),
        title: UTF8ToString(title), level, history: UTF8ToString(history), hp, maxHp: max_hp, sp, maxSp: max_sp,
        magic: !!magic, rows: [], defenses: [],
    };
});

EM_JS(void, add_character_row, (int section, const char *label, const char *value, const char *color), {
    Module['characterSheet'].rows.push({
        section, label: UTF8ToString(label), value: UTF8ToString(value).trim().replace(/ +/g, " "),
        color: UTF8ToString(color),
    });
});

void web_character_row(int section, const char *label, const char *value, int attr)
{
    char color[8] = "";
    if (attr >= 0) web_text_color(color, sizeof(color), attr);
    if (streq(label, "Overweight")) {
        int remaining = weight_remaining(player);
        if (remaining >= 0) {
            label = "Remaining";
            value = format("%d.%d lb", remaining / 10, remaining % 10);
        }
    }
    add_character_row(section, label, value, color);
}

EM_JS(void, web_character_stat, (const char *label, const char *value, bool reduced), {
    Module['characterSheet'].rows.push({
        section: 0, label: UTF8ToString(label), value: UTF8ToString(value).trim(), reduced: !!reduced,
    });
});

EM_JS(void, web_character_stat_breakdown, (const char *base, int race_bonus, int class_bonus,
        int equipment_bonus, const char *best), {
    const row = Module['characterSheet'].rows.at(-1);
    row.breakdown = { base: UTF8ToString(base).trim(), raceBonus: race_bonus, classBonus: class_bonus,
        equipmentBonus: equipment_bonus, best: UTF8ToString(best).trim() };
});

EM_JS_DEPS(character_defense, "$UTF32ToString");
EM_JS(void, add_character_defense, (const char *group, const wchar_t *label, const wchar_t *short_label,
        const char *value, const char *temporary, bool known_rune, int symbol,
        const char *label_color, const char *symbol_color), {
    Module['characterSheet'].defenses.push({
        group: UTF8ToString(group), label: UTF32ToString(label).trim(), shortLabel: UTF32ToString(short_label).trim(),
        value: UTF8ToString(value), temporary: temporary ? UTF8ToString(temporary) : "", knownRune: !!known_rune,
        symbol: String.fromCodePoint(symbol), labelColor: UTF8ToString(label_color), symbolColor: UTF8ToString(symbol_color),
    });
});

void web_character_defense(const char *group, const wchar_t *label, const wchar_t *short_label,
        const char *value, const char *temporary, bool known_rune, int symbol, int label_attr, int symbol_attr)
{
    char label_color[8], symbol_color[8];
    web_text_color(label_color, sizeof(label_color), label_attr);
    web_text_color(symbol_color, sizeof(symbol_color), symbol_attr);
    add_character_defense(group, label, short_label, value, temporary, known_rune,
        symbol, label_color, symbol_color);
}

EM_JS(void, web_character_defense_source, (const char *name, const char *value), {
    const row = Module['characterSheet'].defenses.at(-1);
    if (!row.sources) row.sources = [];
    row.sources.push({ name: UTF8ToString(name), value: UTF8ToString(value) });
});

EM_JS(void, set_menu, (const struct menu *menu, int cursor, const char *prompt, bool no_keyboard, bool choice, bool list), {
    Module['inputMenu'] = { id: menu, cursor, prompt: prompt ? UTF8ToString(prompt) : "",
        rows: [], actions: [], noKeyboard: !!no_keyboard, choice: !!choice, listChoice: !!list };
});

EM_JS(void, web_save_section_preview, (int id), {
    const context = Module['inputContext'] || (Module['inputContext'] = {});
    if (!context.sectionPreviews) context.sectionPreviews = {};
    context.sectionPreviews[id] = Module['inputMenu'].rows;
    Module['inputMenu'] = undefined;
});

void web_set_menu(const struct menu *menu, int cursor, const char *prompt)
{
    set_menu(menu, cursor, prompt, menu->web_no_keyboard,
        menu->web_layout != WEB_MENU_PAGE, menu->web_layout == WEB_MENU_LIST);
}

char web_menu_key(const struct menu *menu, int row)
{
    if (!menu->selections || (menu->flags & (MN_NO_TAGS | MN_REL_TAGS | MN_PVT_TAGS))) return 0;
    return (size_t)row < strlen(menu->selections) ? menu->selections[row] : 0;
}

EM_JS(void, web_begin_search, (void), {
    Module['knowledgeSearch'] = { rows: [] };
});

EM_JS(void, web_search_section, (int section, const char *name, bool store, bool enabled), {
    const search = Module['knowledgeSearch'];
    search.section = section;
    search.rows.push({ index: search.rows.length, section, entry: -2, sectionOnly: true,
        name: UTF8ToString(name), enabled: !!enabled, group: store ? "Stores and Home" : undefined,
        collapsible: !!store });
});

EM_JS(void, web_add_search_entry, (int entry, const char *name, const char *group, const char *price), {
    const search = Module['knowledgeSearch'];
    search.rows.push({ index: search.rows.length, section: search.section, entry, enabled: true,
        name: UTF8ToString(name), detail: group ? UTF8ToString(group) : "", price: price ? UTF8ToString(price) : "" });
});

EM_JS(void, web_set_search_detail, (const char *group, const char *detail), {
    const row = Module['knowledgeSearch'].rows.at(-1);
    if (group || detail) row.itemDetail = [group, detail].filter(Boolean).map(ptr => UTF8ToString(ptr)).join(" · ");
});

EM_JS(void, web_add_search_property, (const char *name, const char *value, const char *text), {
    const row = Module['knowledgeSearch'].rows.at(-1);
    if (!row.properties) row.properties = [];
    row.properties.push({ name: UTF8ToString(name).toLowerCase(), value: UTF8ToString(value).toLowerCase(),
        text: UTF8ToString(text) });
});

EM_JS(void, web_show_search_rows, (int section, int entry), {
    const menu = Module['inputMenu'];
    menu.search = true;
    menu.rows = Module['knowledgeSearch'].rows;
    menu.cursor = menu.rows.findIndex(row => row.section === section && row.entry === entry && row.enabled);
});

EM_JS(int, web_search_target, (int index, int *entry), {
    const row = Module['knowledgeSearch'].rows[index];
    if (!row?.enabled) return -1;
    HEAP32[entry >>> 2] = row.entry;
    return row.section;
});

EM_JS(void, web_end_search, (void), {
    Module['knowledgeSearch'] = undefined;
});

EM_JS(void, web_set_menu_title, (const char *title), {
    Module['inputMenu'].title = UTF8ToString(title);
});

EM_JS(void, web_set_menu_summary, (const char *summary, int count), {
    const menu = Module['inputMenu'];
    menu.summary = UTF8ToString(summary);
    menu.entryCount = count;
});

EM_JS(void, web_set_row_count, (int count), {
    Module['inputMenu'].rows.at(-1).entryCount = count;
});

EM_JS(void, web_set_unique_filter, (int current), {
    const menu = Module['inputMenu'];
    menu.uniqueFilter = current;
    menu.sections = ["All", "Alive", "Dead"].map((label, id) => ({ id, label, active: id === current }));
});

EM_JS(void, web_set_menu_selection_title, (const char *title), {
    Module['inputMenu'].selectionTitle = UTF8ToString(title).trim();
});

EM_JS(void, web_set_pickup_menu, (void), {
    Module['inputMenu'].pickup = true;
});

EM_JS(int, web_preferred_save_cursor, (const char *const *names, int count, int cursor), {
    const preferred = Module['preferredSaveSlot'];
    for (let index = 0; index < count; index++) {
        const name = HEAPU32[(names >>> 2) + index];
        if ((name ? UTF8ToString(name) : "") === preferred) return index;
    }
    return cursor;
});

EM_JS(void, web_set_options_title, (const char *title, bool defaults_saved), {
    Module['inputMenu'].options = UTF8ToString(title);
    Module['inputMenu'].defaultsSaved = !!defaults_saved;
});

EM_JS(void, set_menu_sections, (int current, int available, int equipment,
        int inventory, int floor, int quiver, int throwing), {
    const sections = [[inventory, "Inventory"], [equipment, "Equipment"],
        [quiver, "Quiver"], [floor, "Floor"], [throwing, "Throwing items"]];
    Module['inputMenu'].sections = sections.filter(([id]) => available & id)
        .map(([id, label]) => ({ id, label, active: id === current }));
});

void web_set_menu_sections(int current, int available)
{
    set_menu_sections(current, available, USE_EQUIP, USE_INVEN, USE_FLOOR, USE_QUIVER,
        SHOW_THROWING);
}

enum use_item_category {
    USE_ALL_ITEMS, USE_POTIONS, USE_SCROLLS, USE_RODS, USE_WANDS, USE_STAVES,
    USE_ACTIVATIONS, USE_FOOD, USE_CATEGORY_COUNT
};

struct use_item_menu {
    struct object **items;
    int category;
    bool initial;
};

static int use_item_category(const struct object *obj)
{
    if (tval_is_potion(obj)) return USE_POTIONS;
    if (tval_is_scroll(obj)) return USE_SCROLLS;
    if (tval_is_rod(obj)) return USE_RODS;
    if (tval_is_wand(obj)) return USE_WANDS;
    if (tval_is_staff(obj)) return USE_STAVES;
    if (tval_is_edible(obj)) return USE_FOOD;
    if (obj_is_activatable(obj) && !obj_can_refill(obj)) return USE_ACTIVATIONS;
    return USE_ALL_ITEMS;
}

static char use_item_tag(struct menu *menu, int oid)
{
    const struct use_item_menu *data = menu_priv(menu);
    const struct object *obj = data->items[oid];
    for (int i = 0; i < z_info->pack_size; i++) {
        if (player->upkeep->inven[i] == obj) return all_letters_nohjkl[i];
    }
    for (int i = 0; i < MIN(z_info->quiver_size, 10); i++) {
        if (player->upkeep->quiver[i] == obj) return '0' + i;
    }
    return 0;
}

static void display_use_item(struct menu *menu, int oid, bool cursor, int row, int col, int width)
{
    const struct use_item_menu *data = menu_priv(menu);
    char name[160];
    object_desc(name, sizeof(name), data->items[oid], ODESC_PREFIX | ODESC_FULL, player);
    c_put_str(cursor ? COLOUR_L_BLUE : COLOUR_WHITE, name, row, col);
}

EM_JS(void, set_use_item_sections, (int current, const char *path, bool initial), {
    const menu = Module['inputMenu'];
    menu.useItems = UTF8ToString(path).split("/").pop();
    menu.initialUseCategory = !!initial;
    menu.sections = ["All", "Potions", "Scrolls", "Rods", "Wands", "Staves", "Activate", "Food"]
        .map((label, id) => ({ id, label, active: id === current }));
});

static int device_failure(const struct object *obj)
{
    return object_effect_is_known(obj) ? (9 + get_use_device_chance(obj)) / 10 : -1;
}

static void append_device_failure(char *detail, size_t size, const struct object *obj)
{
    if (!obj_can_fail(obj)) return;
    if (detail[0]) my_strcat(detail, " · ", size);
    int fail = device_failure(obj);
    my_strcat(detail, fail < 0 ? "? fail" : format("%d%% fail", fail), size);
}

static void render_use_items(struct menu *menu)
{
    struct use_item_menu *data = menu_priv(menu);
    web_set_menu(menu, menu->cursor, NULL);
    web_set_menu_selection_title("Use which item?");
    set_use_item_sections(data->category, savefile, data->initial);
    data->initial = false;
    for (int i = 0; i < menu->count; i++) {
        const struct object *obj = data->items[i];
        char name[160], detail[160] = "";
        object_desc(name, sizeof(name), obj, ODESC_PREFIX | ODESC_FULL, player);
        if (object_is_equipped(player->body, obj)) my_strcpy(detail, "Equipped", sizeof(detail));
        else if (!object_is_carried(player, obj)) my_strcpy(detail, "On the floor", sizeof(detail));
        append_device_failure(detail, sizeof(detail), obj);
        web_add_menu_row(i, name, detail, NULL, use_item_tag(menu, i), true);
        EM_ASM({ Module['inputMenu'].rows.at(-1).category = $0; }, use_item_category(obj));
        web_set_menu_row_color(obj->kind->base->attr, false);
    }
}

bool web_choose_use_item(struct object **choice, item_tester tester, int mode)
{
    int maximum = z_info->pack_size + player->body.count + z_info->quiver_size + z_info->floor_size;
    struct object **objects = mem_zalloc(maximum * sizeof(*objects));
    int count = scan_items(objects, maximum, player, mode, tester);
    if (!count) {
        mem_free(objects);
        return false;
    }
    struct object **visible = mem_zalloc(count * sizeof(*visible));
    struct use_item_menu data = { .items = visible, .initial = true };
    menu_iter iterator = { use_item_tag, NULL, display_use_item, NULL, NULL };
    struct menu menu;
    menu_init(&menu, MN_SKIN_OBJECT, &iterator);
    menu.flags = MN_PVT_TAGS | MN_INSCRIP_TAGS | MN_KEYMAP_ESC;
    menu.switch_keys = "/|-";
    menu.web_render = render_use_items;
    menu.web_layout = WEB_MENU_LIST;
    menu.web_no_keyboard = true;
    char inscriptions[10] = { 0 };
    menu.inscriptions = inscriptions;
    int keymap = OPT(player, rogue_like_commands) ? KEYMAP_MODE_ROGUE : KEYMAP_MODE_ORIG;
    int command_key = cmd_lookup_key(CMD_USE, keymap);
    bool handled = true;
    *choice = NULL;
    flush_messages_for_transition();
    while (true) {
        int shown = 0;
        for (int i = 0; i < count; i++) {
            if (!data.category || use_item_category(objects[i]) == data.category) visible[shown++] = objects[i];
        }
        menu_setpriv(&menu, shown, &data);
        memset(inscriptions, 0, sizeof(inscriptions));
        for (int digit = 0; digit < 10; digit++) {
            char tag[8], command_tag[8];
            strnfmt(tag, sizeof(tag), "@%d", digit);
            strnfmt(command_tag, sizeof(command_tag), "@%c%d", command_key, digit);
            for (int i = 0; i < shown; i++) {
                char key = use_item_tag(&menu, i);
                if (key == '0' + digit) { inscriptions[digit] = key; break; }
                if (!inscriptions[digit] && key &&
                        (check_for_inscrip(visible[i], tag) || check_for_inscrip(visible[i], command_tag)))
                    inscriptions[digit] = key;
            }
        }
        menu.cursor = 0;
        menu.top = 0;
        menu_layout(&menu, &SCREEN_REGION);
        ui_event event;
        while (true) {
            event = menu_select(&menu, EVT_KBRD, true);
            if (event.type != EVT_KBRD || strchr(menu.switch_keys, event.key.code)) break;
            int direction = target_dir_allow(event.key, false, true);
            if (direction == 4 || direction == 6) {
                event.type = EVT_SWITCH;
                event.key.code = direction == 4 ? ARROW_LEFT : ARROW_RIGHT;
                break;
            }
        }
        if (event.type == EVT_SELECT && menu.cursor >= 0 && menu.cursor < shown) {
            struct object *obj = visible[menu.cursor];
            if (get_item_allow(obj, command_key, CMD_USE, false)) *choice = obj;
            break;
        }
        if (event.type == EVT_KBRD && strchr(menu.switch_keys, event.key.code)) {
            player->upkeep->command_wrk = event.key.code == '/' ? USE_EQUIP :
                event.key.code == '|' ? USE_QUIVER : USE_FLOOR;
            handled = false;
            break;
        }
        if (event.type != EVT_SWITCH) break;
        int next = event.key.code;
        if (next == ARROW_LEFT || next == ARROW_RIGHT) {
            int step = next == ARROW_LEFT ? -1 : 1;
            next = (data.category + step + USE_CATEGORY_COUNT) % USE_CATEGORY_COUNT;
        }
        if (next >= 0 && next < USE_CATEGORY_COUNT) data.category = next;
    }
    mem_free(visible);
    mem_free(objects);
    return handled;
}

EM_JS(void, web_set_inventory_selection, (int row), {
    Module['inputContext'] = { ...Module['inputContext'], inventoryRow: row };
});

EM_JS(void, web_set_inven_burden, (const char *burden), {
    Module['inputMenu'].burden = UTF8ToString(burden).trimEnd();
});

EM_JS(void, set_store, (const char *name, bool home, bool inspect_only, bool item_actions,
        const char *owner, int max_cost, bool no_selling, bool roguelike), {
    const store = { name: UTF8ToString(name), home: !!home,
        inspectOnly: !!inspect_only, itemActions: !!item_actions, roguelike: !!roguelike };
    if (owner) {
        store.owner = UTF8ToString(owner);
        store.maxCost = max_cost;
        store.noSelling = !!no_selling;
    }
    Module['inputMenu'].store = store;
});

void web_set_store(const struct store *store, bool inspect_only, bool item_actions)
{
    bool home = store->feat == FEAT_HOME;
    const struct owner *owner = !home && inspect_only ? store->owner : NULL;
    set_store(home ? "Your Home" : f_info[store->feat].name, home, inspect_only, item_actions,
        owner ? owner->name : NULL, owner ? owner->max_cost : 0, OPT(player, birth_no_selling),
        OPT(player, rogue_like_commands));
}

static struct store *pending_store;

void web_request_store(void)
{
    pending_store = store_at(cave, player->grid);
    player->upkeep->energy_use = z_info->move_energy;
}

void web_open_pending_store(void)
{
    struct store *store = pending_store;
    pending_store = NULL;
    if (!store || player->is_dead || !player->upkeep->playing ||
        store_at(cave, player->grid) != store || player_is_shapechanged(player)) return;

    /* Transactions can be saved once the entrance turn and the world's response are complete. */
    if (checkpoint_energy != player->total_energy) store_changed = true;
    player_visit_store();
    player->upkeep->energy_use = 0;
    /* Equipment and inscriptions may also have changed since the last transaction. */
    store_changed = true;
}

EM_JS(void, enter_store_menu, (void), {
    if (!Module['storeMenus']) Module['storeMenus'] = [];
    Module['storeMenus'].push(null);
});

void web_enter_store_menu(void)
{
    web_clear_displayed_messages();
    enter_store_menu();
}

EM_JS(void, leave_store_menu, (void), {
    Module['storeMenus'].pop();
});

void web_leave_store_menu(void)
{
    web_clear_displayed_messages();
    leave_store_menu();
}

void web_set_menu_description(textblock *tb)
{
    if (textblock_length(tb)) publish_details(tb, "menu");
}

EM_JS(void, web_add_menu_row, (int index, const char *name, const char *detail,
        const char *price, char key, bool enabled), {
    Module['inputMenu'].rows.push({ index, name: UTF8ToString(name),
        detail: detail ? UTF8ToString(detail).trim() : "",
        price: price ? UTF8ToString(price).trim() : "", key, enabled: !!enabled });
});

EM_JS(void, web_set_row_link, (void), {
    Module['inputMenu'].rows.at(-1).opensPage = true;
});

void web_set_book_link(int cmd)
{
    if (cmd == CMD_BROWSE_SPELL || cmd == CMD_CAST ||
            (cmd == CMD_STUDY && player_has(player, PF_CHOOSE_SPELLS)))
        web_set_row_link();
}

EM_JS(void, web_set_row_group, (const char *name, bool collapsible), {
    const row = Module['inputMenu'].rows.at(-1);
    row.group = UTF8ToString(name);
    row.collapsible = !!collapsible;
});

EM_JS(void, web_set_equipment_page, (bool properties, int selection, int current, int expanded,
        const char *status, bool restore, bool can_compare), {
    const menu = Module['inputMenu'];
    menu.equipment = { properties: !!properties, selection, current, expanded,
        status: status ? UTF8ToString(status) : "", restore: !!restore, canCompare: !!can_compare };
    if (selection < 0) {
        menu.sections = ["By slot", "By property"].map((label, id) => ({ id, label, active: id === properties }));
    }
});

EM_JS(void, web_add_equipment_effect, (const char *text), {
    const row = Module['inputMenu'].rows.at(-1);
    if (!row.effects) row.effects = [];
    row.effects.push(UTF8ToString(text));
});

void web_set_row_symbol(int attr, wchar_t symbol)
{
    publish_menu_symbol(attr, symbol, web_search_entry == WEB_SEARCH_COLLECT ? "search" : "row", NULL);
}

void web_set_lighting(int oid, bool trap, bool card)
{
    static const struct {
        enum grid_light_level level;
        const char *label;
    } lights[] = {
        { LIGHTING_DARK, "dark" }, { LIGHTING_LIT, "lit" },
        { LIGHTING_TORCH, "torch" }, { LIGHTING_LOS, "LOS" }
    };
    const char *destination = card ? "card" : web_search_entry == WEB_SEARCH_COLLECT ? "search" : "row";
    int index = trap ? trap_info[oid].tidx : f_info[oid].fidx;
    for (size_t i = 0; i < N_ELEMENTS(lights); ++i) {
        enum grid_light_level level = lights[i].level;
        int attr = trap ? trap_x_attr[level][index] : feat_x_attr[level][index];
        wchar_t symbol = trap ? trap_x_char[level][index] : feat_x_char[level][index];
        publish_menu_symbol(attr, symbol, destination, lights[i].label);
    }
}

void web_set_menu_card(const struct menu *menu)
{
    const struct object_kind *kind = menu->web_card_kind;
    publish_details(menu->web_card, "card");
    if (kind) publish_menu_symbol(object_kind_attr(kind), object_kind_char(kind), "card", NULL);
}

EM_JS(void, set_menu_row_color, (const char *color, bool unaffordable), {
    const row = Module['inputMenu'].rows.at(-1);
    row.color = UTF8ToString(color);
    row.unaffordable = !!unaffordable;
});

void web_set_menu_row_color(int attr, bool unaffordable)
{
    char color[8];
    web_text_color(color, sizeof(color), attr);
    set_menu_row_color(color, unaffordable);
}

EM_JS(void, set_menu_spell, (const char *info, int index), {
    const row = Module['inputMenu'].rows.at(-1);
    row.spellInfo = info ? UTF8ToString(info).trim() : "";
    if (index >= 0) row.shortcut = Module['worldQuickActions']?.shortcuts.find(entry =>
        entry.id.startsWith("cast:" + index + ":"));
});

void web_set_menu_spell(const char *info, int attr, int index)
{
    web_set_menu_row_color(attr, false);
    set_menu_spell(info, index);
}

EM_JS(void, web_menu_action, (int key, const char *label), {
    Module['inputMenu'].actions.push({ key, label: UTF8ToString(label) });
});

EM_JS(bool, web_has_mouse, (void), {
    return !!Module['mouseAvailable'];
});

void web_add_option_toggle(const struct menu *menu, int row, const char *label, const char *detail,
        bool checked, bool enabled)
{
    web_add_menu_row(row, label, detail, checked ? "On" : "Off", enabled ? web_menu_key(menu, row) : 0, enabled);
    EM_ASM({
        Module['inputMenu'].rows.at(-1).checked = !!$0;
    }, checked);
}

EM_JS(void, set_birth_menu, (const char *title, const char *race, const char *class_name,
        bool method, int hit_die, int xp_modifier, int infra), {
    const menu = Module['inputMenu'];
    menu.birth = { title: UTF8ToString(title), race: UTF8ToString(race),
        className: class_name ? UTF8ToString(class_name) : "", hitDie: hit_die,
        xpModifier: xp_modifier, infravision: infra, stats: [], skills: [], abilities: [] };
    menu.choice = !!method;
});

EM_JS(void, add_birth_modifier, (bool stat, const char *label, int value), {
    const birth = Module['inputMenu'].birth;
    (stat ? birth.stats : birth.skills).push({ label: UTF8ToString(label), value });
});

EM_JS(void, add_birth_ability, (const char *name), {
    Module['inputMenu'].birth.abilities.push(UTF8ToString(name));
});

void web_set_birth_menu(const char *title, const struct player_race *race,
        const struct player_class *class, bool method)
{
    static const struct { int index; const char *label; } skills[] = {
        { SKILL_TO_HIT_MELEE, "Melee" }, { SKILL_TO_HIT_BOW, "Shooting" },
        { SKILL_TO_HIT_THROW, "Throwing" }, { SKILL_DISARM_PHYS, "Disarm – physical" },
        { SKILL_DISARM_MAGIC, "Disarm – magic" }, { SKILL_DEVICE, "Magic Devices" },
        { SKILL_SAVE, "Saving Throw" }, { SKILL_STEALTH, "Stealth" },
        { SKILL_DIGGING, "Digging" }, { SKILL_SEARCH, "Searching" }
    };
    set_birth_menu(title, race->name, class ? class->name : NULL, method,
        race->r_mhp + (class ? class->c_mhp : 0), race->r_exp + (class ? class->c_exp : 0),
        class ? -1 : race->infra * 10);
    for (int i = 0; i < STAT_MAX; i++) {
        char label[4];
        strnfmt(label, sizeof(label), "%.3s", stat_names[i]);
        add_birth_modifier(true, label, race->r_adj[i] + (class ? class->c_adj[i] : 0));
    }
    for (size_t i = 0; i < N_ELEMENTS(skills); i++) {
        int index = skills[i].index;
        add_birth_modifier(false, skills[i].label, race->r_skills[index] + (class ? class->c_skills[index] : 0));
    }
    if (class && class->magic.total_spells) {
        int count;
        struct magic_realm *realm = class_magic_realms(class, &count);
        while (realm) {
            add_birth_ability(format("Learns %s magic", realm->name));
            struct magic_realm *next = realm->next;
            mem_free(realm);
            realm = next;
        }
    }
    for (struct player_ability *ability = player_abilities; ability; ability = ability->next) {
        if (class ? class_has_ability(class, ability) : race_has_ability(race, ability))
            add_birth_ability(ability->name);
    }
}

EM_JS(void, web_set_birth_stats, (const char *race, const char *class_name, int remaining, int cursor), {
    Module['inputContext'] = { birthStats: { race: UTF8ToString(race), className: UTF8ToString(class_name),
        remaining, cursor, rows: [] } };
});

EM_JS(void, web_set_birth_roll, (bool previous, int hp, int mana), {
    Module['inputContext'].birthStats.roll = { previous: !!previous, hp, mana };
});

EM_JS(void, web_set_birth_name, (const char *name, size_t size), {
    Module['inputContext'].birthStats.name = UTF8ToString(name);
    Module['inputContext'].birthStats.nameMaxBytes = size - 1;
});

EM_JS(void, web_set_birth_history, (const char *history, size_t size), {
    Module['inputContext'].birthStats.history = history ? UTF8ToString(history) : "";
    Module['inputContext'].birthStats.historyMaxBytes = size - 1;
});

EM_JS(void, web_add_birth_stat, (const char *label, const char *name, int base,
        int race_bonus, int class_bonus, int equipment_bonus,
        const char *value, int cost, bool can_decrease, bool can_increase), {
    Module['inputContext'].birthStats.rows.push({ label: UTF8ToString(label), name: UTF8ToString(name), base,
        raceBonus: race_bonus, classBonus: class_bonus, equipmentBonus: equipment_bonus,
        best: UTF8ToString(value).trim(), cost, canDecrease: !!can_decrease, canIncrease: !!can_increase });
});

void web_set_tiles(uint8_t id)
{
    graphics_mode *mode = get_graphics_mode(id);
    if (!mode || id == use_graphics) return;
    current_graphics_mode = mode;
    use_graphics = id;
    bool tiles = id != GRAPHICS_NONE;
    angband_term[0]->higher_pict = tiles;
    angband_term[WEB_MAP_TERM]->higher_pict = tiles;
    reset_visuals(true);

    for (int i = 1; i < cave_monster_max(cave); i++) {
        struct monster *mon = cave_monster(cave, i);
        if (mon->attr & 0x80) mon->attr = 0;
    }

    prt_map();
    Term_redraw_all();
}

EM_JS(void, send_frame, (int map, int width, int height, const wchar_t *chars,
        const int *attrs, const wchar_t *terrain_chars, const int *terrain_attrs,
        const uint8_t *colors, int color_count, int background_stride, int shade, int cursor, int graphics_mode,
        int player_x, int player_y, int player_depth), {
    const cellCount = width * height;
    const codepoints = HEAPU32.slice(chars >>> 2, (chars >>> 2) + cellCount);
    const attributes = HEAP32.slice(attrs >>> 2, (attrs >>> 2) + cellCount);
    const palette = HEAPU8.slice(colors, colors + 4 * color_count);
    const frame = { surface: map ? "map" : "terminal",
        width, height, codepoints, attributes, palette,
        backgroundStride: background_stride, shade, cursor, graphicsMode: graphics_mode };
    if (player_depth >= 0) frame.player = { x: player_x, y: player_y, depth: player_depth };
    if (terrain_attrs) {
        frame.terrainCodepoints = HEAPU32.slice(terrain_chars >>> 2, (terrain_chars >>> 2) + cellCount);
        frame.terrainAttributes = HEAP32.slice(terrain_attrs >>> 2, (terrain_attrs >>> 2) + cellCount);
    }
    Module['sendFrame'](frame);
});

static bool has_action_item(item_tester eligible, int mode);

static unsigned item_serial(struct object *obj)
{
    static unsigned next_serial;
    if (!obj->web_serial) obj->web_serial = ++next_serial;
    return obj->web_serial;
}

static struct ammo_default {
    int tval;
    const char *name;
    unsigned serial;
} ammo_defaults[] = {
    { TV_ARROW, "arrows" }, { TV_BOLT, "bolts" }, { TV_SHOT, "shots" }
};

static struct ammo_default *ammo_default_for(int tval)
{
    for (size_t i = 0; i < N_ELEMENTS(ammo_defaults); i++) {
        if (ammo_defaults[i].tval == tval) return &ammo_defaults[i];
    }
    return NULL;
}

bool web_is_default_ammo(const struct object *obj)
{
    struct ammo_default *entry = ammo_default_for(obj->tval);
    return entry && obj->web_serial && entry->serial == obj->web_serial;
}

void web_set_default_ammo(struct object *obj, bool clear)
{
    struct ammo_default *entry = ammo_default_for(obj->tval);
    entry->serial = clear ? 0 : item_serial(obj);
    cmd_disable_repeat();
    web_mark_checkpoint_dirty();
}

void web_remove_ammo(const struct object *obj)
{
    if (web_is_default_ammo(obj)) ammo_default_for(obj->tval)->serial = UINT_MAX;
}

EM_JS(void, publish_shortcut_merge, (unsigned from, unsigned to), {
    if (!Module['shortcutMerges']) Module['shortcutMerges'] = [];
    Module['shortcutMerges'].push({ from, to });
});

void web_merge_shortcut(unsigned from, unsigned to)
{
    for (size_t i = 0; i < N_ELEMENTS(ammo_defaults); i++) {
        if (ammo_defaults[i].serial == from) ammo_defaults[i].serial = to;
    }
    publish_shortcut_merge(from, to);
}

EM_ASYNC_JS(void, read_ammo_defaults, (const char *slot, const char *path, int *positions, int count), {
    const values = await Module['readAmmoDefaults'](UTF8ToString(slot).split("/").pop(), UTF8ToString(path), count);
    HEAP32.set(values, positions >>> 2);
});

void web_load_ammo_defaults(const char *path)
{
    int positions[N_ELEMENTS(ammo_defaults)] = { 0 };
    if (path) read_ammo_defaults(savefile, path, positions, N_ELEMENTS(positions));
    for (size_t i = 0; i < N_ELEMENTS(ammo_defaults); i++) {
        struct ammo_default *entry = &ammo_defaults[i];
        entry->serial = positions[i] ? UINT_MAX : 0;
        if (positions[i] <= 0) continue;
        struct object *obj = player->gear;
        for (int j = 1; obj && j < positions[i]; j++) obj = obj->next;
        if (obj && obj->tval == entry->tval) entry->serial = item_serial(obj);
    }
}

static void ammo_save_positions(int *positions)
{
    for (size_t i = 0; i < N_ELEMENTS(ammo_defaults); i++) {
        unsigned serial = ammo_defaults[i].serial;
        positions[i] = serial ? -1 : 0;
        if (!serial || serial == UINT_MAX) continue;
        int position = 1;
        for (struct object *obj = player->gear; obj; obj = obj->next, position++) {
            if (obj->web_serial == serial && obj->tval == ammo_defaults[i].tval) {
                positions[i] = position;
                break;
            }
        }
    }
}

static struct object *default_quiver_stack(const struct ammo_default *entry)
{
    for (int i = 0; i < z_info->quiver_size; i++) {
        struct object *obj = player->upkeep->quiver[i];
        if (obj && obj->tval == entry->tval && (!entry->serial || obj->web_serial == entry->serial)) return obj;
    }
    return NULL;
}

bool web_missing_default_ammo(int tval)
{
    struct ammo_default *entry = ammo_default_for(tval);
    return entry && entry->serial && !default_quiver_stack(entry);
}

static bool allow_default_fire(struct object *obj, bool picked)
{
    int mode = OPT(player, rogue_like_commands) ? KEYMAP_MODE_ROGUE : KEYMAP_MODE_ORIG;
    int key = cmd_lookup_key(CMD_FIRE, mode);
    return (picked || get_item_allow(obj, key, CMD_FIRE, false)) &&
        get_item_allow(obj, mode == KEYMAP_MODE_ROGUE ? KC_TAB : 'h', CMD_FIRE, true);
}

bool web_repeat_default_fire(struct command *cmd)
{
    struct ammo_default *entry = ammo_default_for(player->state.ammo_tval);
    struct object *obj;
    return entry && entry->serial && cmd_get_arg_item(cmd, "item", &obj) == CMD_OK &&
        obj && default_quiver_stack(entry) == obj && allow_default_fire(obj, false);
}

bool web_choose_default_ammo(struct object **ammo)
{
    struct ammo_default *entry = ammo_default_for(player->state.ammo_tval);
    if (!entry) return true;
    *ammo = default_quiver_stack(entry);
    if (!entry->serial) return true;

    cmd_disable_repeat();
    if (*ammo) return allow_default_fire(*ammo, false);

    bool available = has_action_item(obj_can_fire, USE_QUIVER);
    struct menu *menu = menu_dynamic_new();
    char title[80];
    strnfmt(title, sizeof(title), "Default %s unavailable", entry->name);
    menu->title = title;
    menu->web_no_keyboard = true;
    menu->selections = available ? "sc" : "c";
    if (available) menu_dynamic_add(menu, "Set a new default and fire", 's');
    menu_dynamic_add(menu, "Clear default and use quiver order", 'c');
    menu_layout(menu, &SCREEN_REGION);
    int action = menu_dynamic_select(menu);
    menu_dynamic_free(menu);
    if (action == 'c') {
        entry->serial = 0;
        web_mark_checkpoint_dirty();
    } else if (action == 's') {
        struct object *choice = NULL;
        if (get_item(&choice, "Set as default and fire which ammunition?", "No suitable ammunition.",
                CMD_FIRE, obj_can_fire, USE_QUIVER | QUIVER_TAGS) &&
                choice && object_is_in_quiver(player, choice) && obj_can_fire(choice) &&
                allow_default_fire(choice, true)) {
            web_set_default_ammo(choice, false);
            *ammo = choice;
            return true;
        }
    }
    return false;
}

EM_JS(void, send_quick_actions, (bool commanding, int commanded_x, int commanded_y, bool magic, bool can_steal), {
    Module['worldQuickActions'] = {
        commanding: !!commanding, magic: !!magic, canSteal: !!can_steal,
        commandedMonster: commanded_x >= 0 && commanded_y >= 0 ? { x: commanded_x, y: commanded_y } : undefined,
        shortcuts: [],
    };
    if (!commanding && Module['shortcutMerges']) {
        Module['worldQuickActions'].merges = Module['shortcutMerges'];
        Module['shortcutMerges'] = undefined;
    }
});

struct web_shortcut {
    char *id;
    cmd_code command;
    struct object *item;
    const struct class_spell *spell;
    int count;
    bool multiple;
    const char *reason;
};

static cmd_code shortcut_command(struct object *obj)
{
    if (!obj->known || obj->known->kind != obj->kind) return CMD_NULL;
    if (obj_is_activatable(obj)) return CMD_ACTIVATE;
    if (tval_is_potion(obj)) return CMD_QUAFF;
    if (tval_is_scroll(obj)) return CMD_READ_SCROLL;
    if (tval_is_wand(obj)) return CMD_USE_WAND;
    if (tval_is_staff(obj)) return CMD_USE_STAFF;
    if (tval_is_rod(obj)) return CMD_USE_ROD;
    if (tval_is_edible(obj)) return CMD_EAT;
    return CMD_NULL;
}

static char *item_shortcut_id(const struct object *obj, cmd_code command, bool equipped)
{
    const struct object *known = obj->known;
    int kind = obj->kind->flavor && !object_flavor_is_aware(obj) ?
        -(int)obj->kind->flavor->fidx - 1 : obj->sval;
    char *id = string_make(format("%s:%d:%d:%d:%d:%d:", cmd_verb(command), obj->tval,
        kind, known->artifact ? known->artifact->aidx : 0,
        known->ego ? known->ego->eidx : 0, known->activation ? known->activation->index : 0));
    if (command == CMD_FIRE || command == CMD_THROW)
        id = string_append(id, format("%d:%d:%d:%d:%d:%d:", equipped,
            known->to_h, known->to_d, known->to_a, known->dd, known->ds));
    if (obj->note) id = string_append(id, quark_str(obj->note));
    return id;
}

static void add_item_shortcut(struct web_shortcut *list, int first, int *count,
        struct object *obj, cmd_code command)
{
    item_serial(obj);
    bool projectile = command == CMD_FIRE || command == CMD_THROW;
    char *id = item_shortcut_id(obj, command, object_is_equipped(player->body, obj));
    for (int j = first; j < *count; j++) {
        if (!streq(list[j].id, id)) continue;
        if (command == CMD_QUAFF || command == CMD_READ_SCROLL || command == CMD_EAT ||
                (projectile && !tval_can_have_charges(obj) && !tval_is_rod(obj) &&
                    object_stackable(list[j].item, obj, OSTACK_LIST)))
            list[j].count += obj->number;
        else list[j].multiple = true;
        string_free(id);
        return;
    }
    const char *reason = NULL;
    if (command == CMD_EAT && player_is_shapechanged(player))
        reason = "Cannot eat from your pack in this form";
    list[(*count)++] = (struct web_shortcut) {
        .id = id, .command = command, .item = obj, .count = obj->number, .reason = reason
    };
}

static void collect_item_shortcuts(struct web_shortcut *list, int first, int *count,
        struct object *obj, bool equipped)
{
    if (!obj || !obj->known || obj->known->kind != obj->kind) return;
    cmd_code command = shortcut_command(obj);
    if (command != CMD_NULL && equipped == (command == CMD_ACTIVATE))
        add_item_shortcut(list, first, count, obj, command);
    if (!equipped && tval_is_ammo(obj))
        add_item_shortcut(list, first, count, obj, CMD_FIRE);
    if (obj_can_throw(obj)) add_item_shortcut(list, first, count, obj, CMD_THROW);
}

EM_JS(void, offer_item_shortcut, (const char *id), {
    const key = UTF8ToString(id);
    const choice = Module['worldQuickActions']?.shortcuts.find(entry => entry.id === key);
    if (choice) {
        const context = Module['inputContext'];
        if (!context.shortcuts) context.shortcuts = [];
        context.shortcuts.push(choice);
    }
});

static void offer_item_shortcuts(struct object *obj)
{
    struct web_shortcut list[3];
    int count = 0;
    collect_item_shortcuts(list, 0, &count, obj, object_is_equipped(player->body, obj));
    for (int i = 0; i < count; ++i) {
        offer_item_shortcut(list[i].id);
        string_free(list[i].id);
    }
}

static int collect_shortcuts(struct web_shortcut **out)
{
    const struct class_magic *magic = &player->class->magic;
    int max = z_info->pack_size + z_info->quiver_size + player->body.count;
    struct web_shortcut *list = mem_zalloc((max * 3 + magic->total_spells) * sizeof(*list));
    int count = 0;
    *out = list;
    int capacity = z_info->pack_size + z_info->floor_size;
    struct object **books = magic->total_spells ? mem_alloc(capacity * sizeof(*books)) : NULL;
    int n = books ? scan_items(books, capacity, player, USE_INVEN | USE_FLOOR, obj_can_cast_from) : 0;
    for (int i = 0; i < magic->num_books; i++) {
        const struct class_book *book = &magic->books[i];
        bool multiple = false;
        struct object *obj = NULL;
        for (int j = 0; j < n; j++) {
            if (player_object_to_book(player, books[j]) != book) continue;
            if (obj && object_is_carried(player, obj) && !object_is_carried(player, books[j])) continue;
            if (obj && obj->note != books[j]->note) {
                multiple = true;
                break;
            }
            if (!obj) obj = books[j];
        }
        for (int j = 0; j < book->num_spells; j++) {
            const struct class_spell *spell = &book->spells[j];
            if (!spell_okay_to_cast(player, spell->sidx)) continue;
            list[count++] = (struct web_shortcut) {
                .id = string_make(format("cast:%d:%s", spell->sidx, spell->name)),
                .command = CMD_CAST, .spell = spell, .item = obj, .multiple = multiple,
                .reason = obj ? NULL : "No book"
            };
        }
    }

    mem_free(books);

    int first_item = count;
    for (int i = 0; i < max; i++) {
        int slot = i - z_info->pack_size;
        bool equipped = slot >= z_info->quiver_size;
        struct object *obj = slot < 0 ? player->upkeep->inven[i] :
            equipped ? slot_object(player, slot - z_info->quiver_size) : player->upkeep->quiver[slot];
        collect_item_shortcuts(list, first_item, &count, obj, equipped);
    }
    return count;
}

EM_JS(void, add_shortcut, (const char *id, const char *verb, const char *name, int mana,
        const char *cost, int max_damage, int fail,
        const char *noun, const char *reason, const char *missing, unsigned serial, int amount,
        int devices, int ready, const char *alternate_id, bool multiple), {
    const word = UTF8ToString(verb);
    const action = word[0].toUpperCase() + word.slice(1);
    const actions = Module['worldQuickActions'];
    if (noun && !actions.spellGroup) {
        const singular = UTF8ToString(noun);
        actions.spellGroup = singular[0].toUpperCase() + singular.slice(1) + "s";
    }
    let quantity = "";
    if (ready >= 0 && amount > 1) quantity = ready + "/" + amount + " ready";
    else if (ready >= 0) quantity = ready ? "Ready" : "Charging";
    else if (devices && amount >= 0) quantity = amount + (amount === 1 ? " charge" : " charges");
    else if (amount >= 0) quantity = "×" + amount;
    actions.shortcuts.push({
        id: UTF8ToString(id), action, label: action + " " + UTF8ToString(name), multiple: !!multiple,
        mana, maxDamage: max_damage > 0 ? max_damage : undefined, fail: fail === -2 ? undefined : fail,
        serial, alternateId: alternate_id ? UTF8ToString(alternate_id) : undefined,
        cost: cost ? UTF8ToString(cost) : undefined,
        amount: quantity, devices,
        reason: reason ? UTF8ToString(reason) : "", missing: UTF8ToString(missing),
    });
});

static void publish_shortcuts(void)
{
    struct web_shortcut *list;
    int count = collect_shortcuts(&list);
    for (int i = 0; i < count; i++) {
        struct web_shortcut *entry = &list[i];
        const struct object *obj = entry->item;
        char name[256];
        const char *missing = "Not in pack";
        char cost[80];
        int max_damage = 0;
        int amount = -1, ready = -1, fail = -2;
        int devices = 0;
        if (entry->spell) {
            const struct class_spell *spell = entry->spell;
            my_strcpy(name, spell->name, sizeof(name));
            strnfmt(cost, sizeof(cost), "Mana %d", spell->smana);
            max_damage = web_spell_cost(cost, sizeof(cost), spell);
            missing = "Not learned";
            if (obj) fail = spell_chance(spell->sidx);
        } else {
            object_desc(name, sizeof(name), obj, ODESC_SINGULAR | (entry->multiple ? 0 : ODESC_COMBAT), player);
            if (entry->command == CMD_ACTIVATE) {
                missing = "Not equipped";
                if (!entry->multiple) ready = obj->timeout ? 0 : 1;
            } else if (entry->command == CMD_FIRE || entry->command == CMD_THROW) {
                missing = "Not available";
                if (!entry->multiple) amount = entry->count;
                if (object_is_equipped(player->body, obj)) my_strcat(name, " (equipped)", sizeof(name));
            } else if (!entry->multiple && tval_can_have_charges(obj)) {
                devices = entry->count;
                if (object_flavor_is_aware(obj)) amount = obj->pval;
            } else if (!entry->multiple) {
                amount = entry->count;
                if (tval_is_rod(obj)) ready = amount - number_charging(obj);
            }
            if (!entry->multiple && !entry->reason && entry->command != CMD_FIRE && entry->command != CMD_THROW &&
                    ready != 0 && !(devices && amount == 0) && obj_can_fail(obj))
                fail = device_failure(obj);
            if (obj->note) my_strcat(name, format(" {%s}", quark_str(obj->note)), sizeof(name));
        }
        char *alternate_id = NULL;
        if (entry->command == CMD_THROW && !entry->reason && !entry->multiple && tval_is_melee_weapon(obj))
            alternate_id = item_shortcut_id(obj, CMD_THROW, !object_is_equipped(player->body, obj));
        add_shortcut(entry->id, cmd_verb(entry->command), name, entry->spell ? entry->spell->smana : -1,
            entry->spell ? cost : NULL, max_damage, fail,
            entry->spell ? entry->spell->realm->spell_noun : NULL, entry->reason, missing,
            entry->spell || entry->multiple ? 0 : obj->web_serial, amount, devices, ready, alternate_id,
            entry->multiple);
        string_free(alternate_id);
        string_free(entry->id);
    }
    mem_free(list);
}

EM_JS(void, add_shortcut_choice, (const char *id, const char *detail, const char *color,
        const char *book, const char *info), {
    Module['shortcutChoices'].push({
        id: UTF8ToString(id), detail: UTF8ToString(detail), color: UTF8ToString(color),
        book: book ? UTF8ToString(book) : undefined,
        spellInfo: info ? UTF8ToString(info).trim() : undefined,
    });
});

EMSCRIPTEN_KEEPALIVE void web_shortcut_choices(int first)
{
    bool saved_quick = Rand_quick;
    uint32_t saved_value = Rand_value;
    Rand_quick = true;
    struct web_shortcut *list;
    int count = collect_shortcuts(&list);
    cmd_code command = first >= 0 && first < count ? list[first].command : CMD_NULL;
    int book_index = -1;
    const char *book = NULL;
    for (int i = 0; i < count; i++) {
        const struct web_shortcut *entry = &list[i];
        if (entry->command != command) continue;
        const struct object *obj = entry->item;
        char detail[160] = "", color[8], info[30];
        const char *status = NULL;
        int attr = COLOUR_WHITE;
        textblock *description;
        if (entry->spell) {
            int index = entry->spell->sidx;
            if (book_index != entry->spell->bidx) {
                book_index = entry->spell->bidx;
                const struct class_book *source = &player->class->magic.books[book_index];
                const struct object_kind *kind = lookup_kind(source->tval, source->sval);
                book = kind ? kind->name : NULL;
            }
            status = web_spell_detail(index, detail, sizeof(detail), info, sizeof(info), &attr);
            description = web_spell_description(index);
        } else if (entry->multiple) {
            attr = obj->kind->base->attr;
            my_strcpy(detail, "Multiple items", sizeof(detail));
            description = textblock_new();
        } else {
            attr = obj->kind->base->attr;
            bool projectile = command == CMD_FIRE || command == CMD_THROW;
            if (projectile)
                strnfmt(detail, sizeof(detail), "%s · ×%d", object_is_equipped(player->body, obj) ?
                    "Equipped" : object_is_in_quiver(player, obj) ? "Quiver" : "Inventory", entry->count);
            else if (command == CMD_ACTIVATE)
                my_strcpy(detail, obj->timeout ? "Equipped · Charging" : "Equipped · Ready", sizeof(detail));
            else if (tval_can_have_charges(obj) && object_flavor_is_aware(obj)) {
                if (entry->count > 1) strnfmt(detail, sizeof(detail), "×%d · ", entry->count);
                my_strcat(detail, format("%d charge%s", obj->pval, PLURAL(obj->pval)), sizeof(detail));
            } else if (tval_is_rod(obj)) {
                int ready = entry->count - number_charging(obj);
                if (entry->count == 1) my_strcpy(detail, ready ? "Ready" : "Charging", sizeof(detail));
                else strnfmt(detail, sizeof(detail), "%d/%d ready", ready, entry->count);
            } else
                strnfmt(detail, sizeof(detail), "×%d", entry->count);
            if (!projectile) append_device_failure(detail, sizeof(detail), obj);
            description = projectile ? object_info(obj, OINFO_NONE) : web_item_effect(obj);
        }
        if (entry->reason) my_strcat(detail, format(" · %s", entry->reason), sizeof(detail));
        web_text_color(color, sizeof(color), attr);
        add_shortcut_choice(entry->id, detail, color, book, status);
        if (textblock_length(description)) publish_details(description, "shortcut");
        textblock_free(description);
    }
    for (int i = 0; i < count; i++) string_free(list[i].id);
    mem_free(list);
    Rand_value = saved_value;
    Rand_quick = saved_quick;
}

EM_JS(bool, selected_shortcut, (const char *id), {
    return Module['selectedShortcut'] === UTF8ToString(id);
});

bool web_requires_manual_aim(void)
{
    struct loc grid;
    return aim_command && (aim_command->web_shortcut ||
        cmd_get_arg_point(aim_command, "map target", &grid) == CMD_OK);
}

static bool resolve_shortcut(const char *id, struct web_shortcut *result)
{
    if (player->timed[TMD_COMMAND]) return false;
    struct web_shortcut *list;
    int count = collect_shortcuts(&list);
    bool found = false;
    for (int i = 0; i < count; i++) {
        if (!list[i].reason && list[i].item &&
                (id ? streq(id, list[i].id) : selected_shortcut(list[i].id))) {
            *result = list[i];
            found = true;
        } else {
            string_free(list[i].id);
        }
    }
    mem_free(list);
    return found;
}

enum { WEB_SHORTCUT = 128, WEB_RUN = 256 };

static bool queue_shortcut(void)
{
    struct web_shortcut entry;
    if (!resolve_shortcut(NULL, &entry)) return false;
    bool queued = !cmdq_push(entry.command);
    if (queued) cmdq_peek()->web_shortcut = quark_add(entry.id);
    string_free(entry.id);
    return queued;
}

static const struct web_shortcut *choosing_shortcut;

static bool matches_shortcut(const struct object *obj)
{
    const struct web_shortcut *entry = choosing_shortcut;
    if (!entry || obj->kind != entry->item->kind) return false;
    if (entry->spell) return obj_can_cast_from(obj);
    if (!obj->known || obj->known->kind != obj->kind) return false;
    if (entry->command == CMD_THROW && !obj_can_throw(obj)) return false;
    if (entry->command == CMD_ACTIVATE && !obj_is_activatable(obj)) return false;
    char *id = item_shortcut_id(obj, entry->command, object_is_equipped(player->body, obj));
    bool match = streq(id, entry->id);
    string_free(id);
    return match;
}

static bool choose_shortcut_item(struct web_shortcut *entry, struct command *cmd, bool confirm)
{
    const char *prompt;
    int mode = USE_INVEN | SHOW_FAIL;
    switch (entry->command) {
    case CMD_CAST:
        prompt = "Cast which book?";
        mode = object_is_carried(player, entry->item) ? USE_INVEN : USE_FLOOR;
        break;
    case CMD_ACTIVATE:
        prompt = "Activate which item?";
        mode = USE_EQUIP | SHOW_FAIL;
        break;
    case CMD_FIRE:
        prompt = "Fire which ammunition?";
        mode = USE_INVEN | USE_QUIVER | QUIVER_TAGS;
        break;
    case CMD_THROW:
        prompt = "Throw which item?";
        mode = USE_INVEN | USE_QUIVER | USE_EQUIP;
        break;
    case CMD_USE_WAND: prompt = "Aim which wand?"; break;
    case CMD_USE_STAFF: prompt = "Use which staff?"; break;
    case CMD_USE_ROD: prompt = "Zap which rod?"; break;
    default: return false;
    }
    struct object *choice = NULL;
    choosing_shortcut = entry;
    bool selected = confirm ?
        get_item(&choice, prompt, "No choices available.", entry->command, matches_shortcut, mode) :
        cmd_get_arg_item(cmd, entry->spell ? "book" : "item", &choice) == CMD_OK &&
            choice && item_is_available(choice) && matches_shortcut(choice);
    choosing_shortcut = NULL;
    if (!selected || !choice) return false;
    entry->item = choice;
    return true;
}

bool web_prepare_shortcut(struct command *cmd, bool confirm)
{
    struct web_shortcut entry;
    const char *id = quark_str(cmd->web_shortcut);
    if (!id || !resolve_shortcut(id, &entry)) {
        msg("You cannot repeat the previous command.");
        return false;
    }
    int mode = OPT(player, rogue_like_commands) ? KEYMAP_MODE_ROGUE : KEYMAP_MODE_ORIG;
    int key = cmd_lookup_key(cmd->code, mode);
    bool ready = cmd->code == entry.command && (!confirm || key_confirm_command(key));
    if (ready && entry.multiple) ready = choose_shortcut_item(&entry, cmd, confirm);
    string_free(entry.id);
    if (!ready) return false;
    if (confirm) {
        if (!entry.multiple && !get_item_allow(entry.item, key, cmd->code, false)) return false;
        if (cmd->code == CMD_THROW && object_is_equipped(player->body, entry.item) &&
                !verify_object("Throw", entry.item, player)) return false;
    }
    cmd_set_arg_item(cmd, entry.spell ? "book" : "item", entry.item);
    if (entry.spell) cmd_set_arg_choice(cmd, "spell", entry.spell->sidx);
    return true;
}

static bool has_action_item(item_tester eligible, int locations)
{
    if (locations & USE_INVEN) {
        for (int i = 0; i < z_info->pack_size; i++) {
            if (object_test(eligible, player->upkeep->inven[i])) return true;
        }
    }
    if (locations & USE_QUIVER) {
        for (int i = 0; i < z_info->quiver_size; i++) {
            if (object_test(eligible, player->upkeep->quiver[i])) return true;
        }
    }
    if (locations & USE_FLOOR) {
        for (struct object *obj = square_object(cave, player->grid); obj; obj = obj->next) {
            if (obj->known && obj->known->kind == obj->kind &&
                    !ignore_item_ok(player, obj) && object_test(eligible, obj)) return true;
        }
    }
    return false;
}

EM_JS(void, send_fire_ammo, (const char *name, const char *details, const char *pin_details, int count, const char *warning), {
    Module['worldQuickActions'].fireAmmo = warning ? { warning: UTF8ToString(warning) } :
        { name: UTF8ToString(name), details: UTF8ToString(details), count,
          pinDetails: pin_details ? UTF8ToString(pin_details) : undefined };
});

static void publish_fire_ammo(void)
{
    struct ammo_default *entry = ammo_default_for(player->state.ammo_tval);
    if (!entry || !equipped_item_by_slot_name(player, "shooting")) {
        send_fire_ammo(NULL, NULL, NULL, 0, "Nothing to fire with");
        return;
    }
    struct object *ammo = default_quiver_stack(entry);
    if (!ammo) {
        send_fire_ammo(NULL, NULL, NULL, 0, entry->serial ? "Default unavailable" : "No ammunition");
        return;
    }
    char name[256], full[512];
    object_desc(name, sizeof(name), ammo, ODESC_SINGULAR | ODESC_NO_SEEN, player);
    object_desc(full, sizeof(full), ammo, ODESC_SINGULAR | ODESC_FULL | ODESC_NO_SEEN, player);
    char pin[512];
    const char *pin_details = NULL;
    if (ammo->note) {
        struct object uninscribed = *ammo;
        uninscribed.note = 0;
        object_desc(pin, sizeof(pin), &uninscribed, ODESC_SINGULAR | ODESC_FULL | ODESC_NO_SEEN, player);
        pin_details = pin + strlen(name);
    }
    const char *details = full + strlen(name);
    for (int i = 0; i < z_info->quiver_size; i++) {
        const struct object *other = player->upkeep->quiver[i];
        if (other && other != ammo && other->known && other->known->kind == ammo->known->kind &&
                other->known->ego == ammo->known->ego) {
            send_fire_ammo(format("%c) %s", gear_to_label(player, ammo), name), details, pin_details, ammo->number, NULL);
            return;
        }
    }
    send_fire_ammo(name, details, pin_details, ammo->number, NULL);
}

static void publish_quick_actions(void)
{
    const struct monster *controlled = player->timed[TMD_COMMAND] ? get_commanded_monster() : NULL;
    struct loc commanded_cell = loc(-1, -1);
    if (controlled && monster_is_obvious(controlled) && !player->timed[TMD_IMAGE])
        commanded_cell = overhead_cell(controlled->grid);
    send_quick_actions(player->timed[TMD_COMMAND] != 0, commanded_cell.x, commanded_cell.y,
        player->class->magic.total_spells > 0, player_has(player, PF_STEAL));
    if (!player->timed[TMD_COMMAND]) {
        publish_shortcuts();
        publish_fire_ammo();
    }
}

EM_JS(void, send_world, (int depth, const char *depth_label, int hp, int max_hp, const char *hp_color,
        int sp, int max_sp, const char *sp_color, int ac, int level, bool low_hp, const char *map_danger,
        bool magic, const char *speed, const char *speed_color, int x, int y,
        const char *last_message, int repeat_count, const char *last_warning, bool roguelike, bool commands,
        int damage, unsigned damage_id), {
    Module['sendWorld']({ depth, depthLabel: UTF8ToString(depth_label), hp, maxHp: max_hp, sp, maxSp: max_sp, ac, level, lowHp: !!low_hp,
        damage, damageId: damage_id, mapDanger: UTF8ToString(map_danger),
        hpColor: UTF8ToString(hp_color), spColor: UTF8ToString(sp_color),
        magic: !!magic, speed: UTF8ToString(speed), speedColor: UTF8ToString(speed_color),
        x, y, roguelike: !!roguelike,
        lastMessage: last_message ? { text: UTF8ToString(last_message), count: repeat_count,
            warning: last_warning ? UTF8ToString(last_warning) : null } : null,
        conditions: Module['worldConditions'], stats: Module['worldStats'],
        mapStatus: Module['worldMapStatus'],
        monsterHealth: Module['worldMonsterHealth'],
        quickActions: commands ? Module['worldQuickActions'] : undefined,
    });
});

EM_JS(void, start_message_recall, (void), {
    Module['messageRecall'] = [];
});

EM_JS(void, add_recalled_message, (const char *text, int count, const char *color, int turn, bool summary, const char *warning), {
    Module['messageRecall'].push({ text: UTF8ToString(text), count, color: UTF8ToString(color), turn,
        summary: !!summary, warning: warning ? UTF8ToString(warning) : null });
});

EM_JS(void, finish_message_recall, (unsigned int request), {
    Module['sendMessageRecall'](request, Module['messageRecall']);
    Module['messageRecall'] = undefined;
});

static void collect_recalled_message(const char *text, uint16_t count, uint16_t type, int32_t turn, bool summary)
{
    char color[8];
    web_text_color(color, sizeof(color), message_type_color(type));
    add_recalled_message(text, count, color, turn, summary, message_warning(type));
}

EMSCRIPTEN_KEEPALIVE void web_message_recall(unsigned int request)
{
    start_message_recall();
    messages_foreach(MESSAGE_OLDEST_FIRST, collect_recalled_message);
    finish_message_recall(request);
}

EM_JS(void, set_world_map_status, (int light, const char *terrain, const char *terrain_color, const char *danger,
        const char *treasure, const char *danger_color, const char *treasure_color), {
    Module['worldMapStatus'] = {
        light, terrain: UTF8ToString(terrain), terrainColor: UTF8ToString(terrain_color),
        feeling: danger ? {
            danger: UTF8ToString(danger), treasure: UTF8ToString(treasure),
            dangerColor: UTF8ToString(danger_color), treasureColor: UTF8ToString(treasure_color),
        } : null,
    };
});

EM_JS(void, add_world_condition, (const char *label, const char *color, const char *group, int priority,
        bool critical, const char *full_label, bool terrain, bool timed), {
    Module['worldConditions'].push({ label: UTF8ToString(label), color: UTF8ToString(color),
        group: UTF8ToString(group), hudPriority: priority, critical: !!critical, terrain: !!terrain,
        timed: !!timed, fullLabel: full_label ? UTF8ToString(full_label) : undefined });
});

EM_JS(void, start_explore_discoveries, (int x, int y), {
    Module['worldMapStatus'].discoveries = { x, y, cells: new Set() };
});

EM_JS(void, add_explore_discovery, (int cell), {
    Module['worldMapStatus'].discoveries.cells.add(cell);
});

enum hud_priority { HUD_REMINDER, HUD_STUDY, HUD_TERRAIN, HUD_NORMAL, HUD_BENEFIT, HUD_URGENT, HUD_CRITICAL };

static void publish_status(const char *label, int attr, enum hud_priority priority, const char *full_label, bool timed)
{
    char color[8];
    web_text_color(color, sizeof(color), attr);
    const char *group = priority >= HUD_URGENT ? "warnings" : priority == HUD_BENEFIT ? "benefits" : "other";
    add_world_condition(label, color, group, priority, priority == HUD_CRITICAL, full_label,
        priority == HUD_TERRAIN, timed);
}

static void publish_condition(const char *label, int attr, enum hud_priority priority, const char *full_label)
{
    publish_status(label, attr, priority, full_label, false);
}

static void publish_map_status(void)
{
    struct loc grid = player->grid;
    const struct trap *trap = square_trap(cave, grid);
    const struct feature *feat = square_feat(cave, grid);
    bool show_trap = trap && !square_isinvis(cave, grid);
    char terrain[80], terrain_color[8];
    struct level_feeling_display feeling;
    bool show_feeling = get_level_feeling(&feeling);

    char danger_color[8], treasure_color[8];
    if (show_feeling) {
        web_text_color(danger_color, sizeof(danger_color), feeling.danger_attr);
        web_text_color(treasure_color, sizeof(treasure_color), feeling.treasure_attr);
    }
    my_strcpy(terrain, show_trap ? trap->kind->name : feat->name, sizeof(terrain));
    my_strcap(terrain);
    web_text_color(terrain_color, sizeof(terrain_color), show_trap ? trap->kind->d_attr : feat->d_attr);
    set_world_map_status(square_light(cave, grid), terrain, terrain_color,
        show_feeling ? feeling.danger : NULL, show_feeling ? feeling.treasure : NULL,
        danger_color, treasure_color);
}

static enum hud_priority effect_hud_priority(int effect)
{
    static const int ailments[] = {
        TMD_SLOW, TMD_BLIND, TMD_CONFUSED, TMD_AFRAID, TMD_IMAGE,
        TMD_POISONED, TMD_CUT, TMD_STUN, TMD_AMNESIA, TMD_TERROR, TMD_SCRAMBLE, TMD_BLACKBREATH
    };
    if (effect == TMD_PARALYZED ||
            (effect == TMD_STUN && player_timed_grade_eq(player, effect, "Knocked Out")) ||
            (effect == TMD_CUT && player_timed_grade_eq(player, effect, "Mortal Wound")))
        return HUD_CRITICAL;
    if (effect == TMD_FOOD) {
        int food = player->timed[effect];
        if (food <= PY_FOOD_STARVE) return HUD_CRITICAL;
        if (food <= PY_FOOD_HUNGRY) return HUD_URGENT;
        int excess = food - PY_FOOD_FULL;
        if (!player->timed[TMD_ATT_VAMP] && 10 * excess >= PY_FOOD_MAX - PY_FOOD_FULL)
            return HUD_URGENT;
        return HUD_NORMAL;
    }
    for (size_t i = 0; i < N_ELEMENTS(ailments); ++i) {
        if (effect == ailments[i]) return HUD_URGENT;
    }
    if (effect == TMD_TAUNT || effect == TMD_BLOODLUST || effect == TMD_COMMAND) return HUD_NORMAL;
    return HUD_BENEFIT;
}

static const char *effect_full_label(int effect)
{
    switch (effect) {
        case TMD_CUT:
        case TMD_STUN:
        case TMD_FOOD:
        case TMD_BLOODLUST:
        case TMD_BLIND:
        case TMD_PARALYZED:
        case TMD_CONFUSED:
        case TMD_AFRAID:
        case TMD_POISONED:
            return NULL;
        case TMD_BLESSED: return "Blessing";
        case TMD_HEAL: return "Rapid Regeneration";
        case TMD_COVERTRACKS: return "Cover Tracks";
        default: return timed_effects[effect].desc;
    }
}

enum map_danger { DANGER_NONE, DANGER_WARNING, DANGER_CRITICAL };

static enum map_danger effect_map_danger(int effect)
{
    switch (effect) {
        case TMD_PARALYZED:
            return DANGER_CRITICAL;
        case TMD_POISONED:
        case TMD_CONFUSED:
        case TMD_BLIND:
            return DANGER_WARNING;
        case TMD_CUT:
            if (player_has(player, PF_ROCK)) break;
            if (player_timed_grade_eq(player, effect, "Mortal Wound")) return DANGER_CRITICAL;
            if (player_timed_grade_eq(player, effect, "Severe Cut") ||
                    player_timed_grade_eq(player, effect, "Deep Gash")) return DANGER_WARNING;
            break;
        case TMD_STUN:
            if (player_timed_grade_eq(player, effect, "Knocked Out")) return DANGER_CRITICAL;
            if (player_timed_grade_eq(player, effect, "Heavy Stun")) return DANGER_WARNING;
            break;
        case TMD_FOOD:
            if (player_timed_grade_eq(player, effect, "Starving")) return DANGER_CRITICAL;
            if (player_timed_grade_eq(player, effect, "Faint")) return DANGER_WARNING;
            break;
    }
    return DANGER_NONE;
}

static enum map_danger publish_conditions(void)
{
    enum map_danger danger = DANGER_NONE;
    char title[80];
    if (fmt_title(title, sizeof(title), true)) publish_condition(title, COLOUR_L_BLUE, HUD_NORMAL, NULL);

    int moves = player->state.num_moves;
    if (moves)
        publish_condition(format("Moves %+d", moves), COLOUR_L_TEAL, HUD_NORMAL, NULL);
    if (player->unignoring) publish_condition("Unignoring", COLOUR_WHITE, HUD_NORMAL, NULL);
    if (player->word_recall) publish_condition("Recall", COLOUR_WHITE, HUD_NORMAL, "Word of Recall");
    if (player->deep_descent) publish_condition("Descent", COLOUR_WHITE, HUD_NORMAL, "Deep Descent");
    if (player->upkeep->new_spells) {
        bool has_book = player_book_has_unlearned_spells(player);
        publish_condition(format("Study (%d)", player->upkeep->new_spells),
            has_book ? COLOUR_WHITE : COLOUR_L_DARK, has_book ? HUD_STUDY : HUD_REMINDER, NULL);
    }
    for (int effect = 0; effect < TMD_MAX; ++effect) {
        uint8_t attr;
        const char *label = timed_effect_status(effect, &attr);
        if (!label) continue;
        publish_status(label, attr, effect_hud_priority(effect), effect_full_label(effect), true);
        enum map_danger level = effect_map_danger(effect);
        if (level > danger) danger = level;
    }
    if (square_isdtrap(cave, player->grid))
        publish_condition("DTrap", square_dtrap_edge(cave, player->grid) ? COLOUR_YELLOW : COLOUR_L_GREEN,
            HUD_TERRAIN, "Trap-detected area");
    return danger;
}

EM_JS(void, start_world_status, (void), {
    Module['worldConditions'] = [];
    Module['worldStats'] = [];
    Module['worldMonsterHealth'] = null;
});

EM_JS(void, add_world_stat, (const char *label, const char *value, bool reduced), {
    Module['worldStats'].push({
        label: UTF8ToString(label), value: UTF8ToString(value).trim(), reduced: !!reduced,
    });
});

EM_JS(void, set_world_monster_health, (const char *name, int segments, const char *color, int x, int y), {
    Module['worldMonsterHealth'] = {
        name: name ? UTF8ToString(name) : null, segments,
        color: color ? UTF8ToString(color) : null,
        cell: x >= 0 && y >= 0 ? { x, y } : undefined,
    };
});

static void publish_monster_health(void)
{
    const struct monster *mon = player->upkeep->health_who;
    if (!mon) return;
    if (!mon->race || !monster_is_visible(mon) || player->timed[TMD_IMAGE] ||
            mon->hp < 0 || mon->maxhp <= 0) {
        set_world_monster_health(NULL, 0, NULL, -1, -1);
        return;
    }
    int pct = 100L * mon->hp / mon->maxhp;
    int segments = (pct < 10) ? 1 : (pct < 90) ? pct / 10 + 1 : 10;
    char color[8];
    web_text_color(color, sizeof(color), monster_health_attr());
    struct loc cell = monster_is_obvious(mon) ? overhead_cell(mon->grid) : loc(-1, -1);
    set_world_monster_health(mon->race->name, segments, color, cell.x, cell.y);
    if (cell.x >= 0 && cell.y >= 0) {
        uint8_t attr;
        wchar_t symbol;
        monster_symbol(mon->race, &attr, &symbol);
        publish_menu_symbol(attr, symbol, "health", NULL);
    }
}

static void publish_stats(void)
{
    for (int stat = 0; stat < STAT_MAX; ++stat) {
        char label[5], value[8];
        bool reduced = player->stat_cur[stat] < player->stat_max[stat];
        strnfmt(label, sizeof(label), "%.4s", reduced ? stat_names_reduced[stat] : stat_names[stat]);
        if (player->stat_max[stat] == 18 + 100) label[3] = '!';
        cnv_stat(player->state.stat_use[stat], value, sizeof(value));
        add_world_stat(label, value, reduced);
        if (reduced) {
            char warning[16];
            strnfmt(warning, sizeof(warning), "%.3s ↓", stat_names[stat]);
            publish_condition(warning, COLOUR_YELLOW, HUD_URGENT,
                format("Reduced %s", lookup_obj_property(OBJ_PROPERTY_STAT, stat)->name));
        }
    }
}

static struct loc last_world_grid;

static void publish_world(bool commands)
{
    const term *map = angband_term[WEB_MAP_TERM];
    char depth[32], speed[32], speed_color[8];
    bool magic = player->class->magic.total_spells && player->lev >= player->class->magic.spell_first;

    start_world_status();
    publish_map_status();
    enum map_danger danger = publish_conditions();
    const struct player_upkeep *upkeep = player->upkeep;
    bool blocked = !loc_is_zero(upkeep->explore_obstacle);
    if (blocked || upkeep->explore_find_count) {
        start_explore_discoveries((player->grid.x - map->offset_x) * tile_width,
            (player->grid.y - map->offset_y) * tile_height);
        for (int i = 0; i < upkeep->explore_find_count + blocked; ++i) {
            struct loc grid = i < upkeep->explore_find_count ?
                upkeep->explore_finds[i].grid : upkeep->explore_obstacle;
            int x = (grid.x - map->offset_x) * tile_width;
            int y = (grid.y - map->offset_y) * tile_height;
            if (x < 0 || x >= map->wid || y < 0 || y >= map->hgt) continue;
            add_explore_discovery(y * map->wid + x);
        }
    }
    publish_stats();
    publish_monster_health();
    uint8_t speed_attr;
    fmt_depth(depth, sizeof(depth));
    prt_speed_aux(speed, sizeof(speed), &speed_attr);
    web_text_color(speed_color, sizeof(speed_color), speed_attr);

    if (player->total_energy != damage_energy) last_damage = 0;
    if (commands) {
        publish_quick_actions();
        if (pending_damage) last_damage = pending_damage;
        pending_damage = 0;
        damage_energy = player->total_energy;
    }
    char hp_color[8], sp_color[8];
    int hp_attr = player_hp_attr(player);
    bool low_hp = hp_attr == COLOUR_RED;
    if (low_hp) danger = DANGER_CRITICAL;
    static const char *const danger_names[] = { "none", "warning", "critical" };
    web_text_color(hp_color, sizeof(hp_color), hp_attr);
    web_text_color(sp_color, sizeof(sp_color), player_sp_attr(player));
    last_world_grid = player->grid;
    send_world(player->depth, depth, player->chp, player->mhp, hp_color, player->csp, player->msp, sp_color,
        player->known_state.ac + player->known_state.to_a, player->lev, low_hp, danger_names[danger],
        magic, speed, speed_color,
        player->grid.x - map->offset_x, player->grid.y - map->offset_y,
        messages_num() ? message_str(0) : NULL, message_count(0), message_warning(message_type(0)),
        OPT(player, rogue_like_commands), commands, pending_damage ? pending_damage : last_damage, damage_sequence);
}

static double last_interrupt_poll;

static struct loc web_map_grid(int x, int y)
{
    const term *map = angband_term[WEB_MAP_TERM];
    return loc(map->offset_x + x / tile_width, map->offset_y + y / tile_height);
}

EMSCRIPTEN_KEEPALIVE void web_monster_recall(int request, int x, int y)
{
    if (!monster_recall_request || request != monster_recall_request) return;
    const struct monster *mon = player->upkeep->health_who;
    if (!mon || !mon->race || !monster_is_obvious(mon) || player->timed[TMD_IMAGE] ||
            mon->hp < 0 || mon->maxhp <= 0 || !loc_eq(overhead_cell(mon->grid), loc(x, y))) return;

    textblock *tb = textblock_new();
    bool saved_quick = Rand_quick;
    uint32_t saved_value = Rand_value;
    Rand_quick = true;
    lore_description_body(tb, mon->race, get_lore(mon->race), false);
    Rand_value = saved_value;
    Rand_quick = saved_quick;

    publish_details(tb, "list");
    textblock_free(tb);
}

static bool web_has_overhead_map(void)
{
    return window_flag[WEB_MAP_TERM] == PW_OVERHEAD && textui_map_is_visible();
}

void web_resize_map(void)
{
    term *map = angband_term[WEB_MAP_TERM];
    term *previous = Term;
    Term_activate(map);
    Term_resize(cave->width * tile_width, cave->height * tile_height);
    Term_activate(previous);
}

struct loc web_target_grid(int x, int y)
{
    if (web_has_overhead_map()) return web_map_grid(x, y);
    return loc(Term->offset_x + (x - COL_MAP) / tile_width,
        Term->offset_y + (y - ROW_MAP) / tile_height);
}

void web_set_aim_options(struct loc grid, int target_count, bool fixed_grid, int aim_direction)
{
    const bool overhead = web_has_overhead_map();
    const term *map = overhead ? angband_term[WEB_MAP_TERM] : Term;
    const int origin_x = overhead ? 0 : COL_MAP;
    const int origin_y = overhead ? 0 : ROW_MAP;
    const bool current = aim_direction < 0 && grid.x >= 0;
    const bool directed = aim_direction > 0;
    if (directed) grid = loc_sum(target_origin(), ddgrid[aim_direction]);
    bool targets_player = false;

    int path_count = 0;
    int path_cells[z_info->max_range];
    if (current || directed) {
        struct loc path[z_info->max_range];
        struct object *item;
        int range = z_info->max_range;
        if (aiming_projectile() && cmd_get_arg_item(aim_command, "item", &item) == CMD_OK)
            range = projectile_range(player, item, aim_action == CMD_THROW);
        int flags = PROJECT_INFO | (directed || aim_beam_length ? PROJECT_THRU : 0);
        int count = project_path(cave, path, range, target_origin(), grid, flags);
        if (aim_beam_length > 0) count = MIN(count, aim_beam_length);
        if (aim_strike) {
            targets_player = directed || !count || !loc_eq(path[count - 1], grid) || square_isbelievedwall(cave, grid);
            count = 0;
        }
        for (int i = 0; i < count; i++) {
            int x = origin_x + (path[i].x - map->offset_x) * tile_width;
            int y = origin_y + (path[i].y - map->offset_y) * tile_height;
            if (x >= 0 && x < map->wid && y >= 0 && y < map->hgt)
                path_cells[path_count++] = y * map->wid + x;
        }
    }
    char description[192] = "";
    bool can_inspect = false;
    if (current) {
        struct monster *mon = square_monster(cave, grid);
        if (target_able(mon)) {
            monster_race_track(player->upkeep, mon->race);
            health_track(player->upkeep, mon);
            can_inspect = true;
        }
        if (fixed_grid || !can_inspect) coords_desc(description, sizeof(description), grid.y, grid.x);
        else monster_desc(description, sizeof(description), mon, MDESC_IND_VIS);
    }
    set_aim_options(current, target_count,
        origin_x + (grid.x - map->offset_x) * tile_width,
        origin_y + (grid.y - map->offset_y) * tile_height, path_cells, path_count, description, can_inspect,
        effect_spell != NULL, web_requires_monster(), directed || (current && web_can_aim_at(grid)),
        targets_player, aim_direction);
}

bool web_move_aim(int direction, struct loc *location)
{
    struct loc grid = location->x >= 0 ? *location : player->grid;
    grid = loc_sum(grid, ddgrid[direction]);
    const bool overhead = web_has_overhead_map();
    const term *map = overhead ? angband_term[WEB_MAP_TERM] : Term;
    int width = overhead ? map->wid / tile_width : SCREEN_WID;
    int height = overhead ? map->hgt / tile_height : SCREEN_HGT;
    if (grid.x < map->offset_x || grid.x >= map->offset_x + width ||
            grid.y < map->offset_y || grid.y >= map->offset_y + height ||
            !square_in_bounds_fully(cave, grid)) return false;
    *location = grid;
    return true;
}

enum web_map_action {
    MAP_EAT, MAP_REFILL, MAP_EQUIP_LIGHT, MAP_PICKUP,
    MAP_GO_UP, MAP_NAVIGATE_UP, MAP_GO_DOWN, MAP_NAVIGATE_DOWN,
    MAP_OPEN, MAP_CLOSE, MAP_DISARM, MAP_TUNNEL, MAP_OPEN_CHEST, MAP_DISARM_CHEST,
    MAP_STUDY, MAP_REST, MAP_JUMP, MAP_WALK, MAP_ATTACK, MAP_STEAL, MAP_FIRE, MAP_CAST,
    MAP_THROW, MAP_DETAILS, MAP_INSPECT, MAP_FLOOR, MAP_LOCK,
    MAP_RETURN_TO_NORMAL, MAP_ACTION_COUNT
};

static const char *const map_action_labels[MAP_ACTION_COUNT] = {
    [MAP_EAT] = "Eat", [MAP_REFILL] = "Refill", [MAP_EQUIP_LIGHT] = "Equip light source",
    [MAP_PICKUP] = "Pick up", [MAP_GO_UP] = "Go up staircase",
    [MAP_NAVIGATE_UP] = "Walk to nearest up staircase",
    [MAP_GO_DOWN] = "Go down staircase",
    [MAP_NAVIGATE_DOWN] = "Walk to nearest down staircase",
    [MAP_OPEN] = "Open", [MAP_CLOSE] = "Close", [MAP_DISARM] = "Disarm", [MAP_TUNNEL] = "Tunnel",
    [MAP_OPEN_CHEST] = "Open Chest", [MAP_DISARM_CHEST] = "Disarm Chest", [MAP_STUDY] = "Study",
    [MAP_REST] = "Rest", [MAP_JUMP] = "Walk into a trap", [MAP_WALK] = "Walk",
    [MAP_ATTACK] = "Attack", [MAP_STEAL] = "Steal",
    [MAP_FIRE] = "Fire", [MAP_CAST] = "Cast", [MAP_THROW] = "Throw",
    [MAP_DETAILS] = "Details", [MAP_INSPECT] = "Inspect", [MAP_FLOOR] = "Inspect",
    [MAP_LOCK] = "Lock",
    [MAP_RETURN_TO_NORMAL] = "Return to normal",
};

static const cmd_code map_action_commands[MAP_ACTION_COUNT] = {
    [MAP_EAT] = CMD_EAT, [MAP_REFILL] = CMD_REFILL, [MAP_EQUIP_LIGHT] = CMD_WIELD,
    [MAP_PICKUP] = CMD_PICKUP, [MAP_GO_UP] = CMD_GO_UP, [MAP_GO_DOWN] = CMD_GO_DOWN,
    [MAP_OPEN] = CMD_OPEN,
    [MAP_CLOSE] = CMD_CLOSE, [MAP_DISARM] = CMD_DISARM, [MAP_TUNNEL] = CMD_TUNNEL,
    [MAP_OPEN_CHEST] = CMD_OPEN, [MAP_DISARM_CHEST] = CMD_DISARM, [MAP_STUDY] = CMD_STUDY,
    [MAP_JUMP] = CMD_JUMP, [MAP_WALK] = CMD_WALK,
    [MAP_ATTACK] = CMD_ALTER, [MAP_STEAL] = CMD_STEAL, [MAP_FIRE] = CMD_FIRE, [MAP_CAST] = CMD_CAST,
    [MAP_THROW] = CMD_THROW,
    [MAP_LOCK] = CMD_DISARM,
    [MAP_NAVIGATE_UP] = CMD_NAVIGATE_UP, [MAP_NAVIGATE_DOWN] = CMD_NAVIGATE_DOWN,
};

static int map_action_key(int action)
{
    if (action == MAP_NAVIGATE_UP) return '<';
    if (action == MAP_NAVIGATE_DOWN) return '>';
    if (action == MAP_REST) return 'R';
    if (action == MAP_DETAILS) return '/';
    cmd_code command = map_action_commands[action];
    int keymap = OPT(player, rogue_like_commands) ? KEYMAP_MODE_ROGUE : KEYMAP_MODE_ORIG;
    return command != CMD_NULL ? cmd_lookup_key(command, keymap) : 0;
}

static bool map_cell_adjacent(struct loc grid)
{
    return !loc_eq(grid, player->grid) &&
        ABS(grid.x - player->grid.x) <= 1 && ABS(grid.y - player->grid.y) <= 1;
}

static struct monster *obvious_map_monster(struct loc grid)
{
    if (player->timed[TMD_IMAGE]) return NULL;
    struct monster *mon = square_monster(cave, grid);
    return mon && monster_is_obvious(mon) ? mon : NULL;
}

bool web_can_repeat_hit(struct command *cmd)
{
    int dir;
    if (cmd_get_arg_direction(cmd, "direction", &dir) != CMD_OK || dir != cmd->hit_dir ||
            player->timed[TMD_COMMAND] ||
            player->timed[TMD_CONFUSED] || player->timed[TMD_IMAGE]) return false;
    struct loc grid = loc_sum(player->grid, ddgrid[dir]);
    return square_in_bounds(cave, grid) && obvious_map_monster(grid);
}

bool web_can_equip_light(const struct object *obj)
{
    return tval_is_light(obj) && obj_can_wear(obj) &&
        (obj->timeout > 0 || of_has(obj->flags, OF_NO_FUEL));
}

static unsigned staircase_actions(struct chunk *known, struct loc grid)
{
    unsigned up = square_isupstairs(known, grid) ? 1U << MAP_GO_UP : 0;
    unsigned down = square_isdownstairs(known, grid) ? 1U << MAP_GO_DOWN : 0;

    for (int y = 0; y < known->height; y++) {
        for (int x = 0; x < known->width; x++) {
            struct loc cell = loc(x, y);
            if (!square_isstairs(known, cell)) continue;
            if (!up && square_isupstairs(known, cell)) up = 1U << MAP_NAVIGATE_UP;
            if (!down && square_isdownstairs(known, cell)) down = 1U << MAP_NAVIGATE_DOWN;
            if (up && down) return up | down;
        }
    }
    return up | down;
}

static bool can_offer_cast(void)
{
    return player->class->magic.total_spells && has_action_item(obj_can_cast_from, USE_INVEN | USE_FLOOR);
}

static unsigned player_map_actions(struct loc grid, int object_count)
{
    struct chunk *known = player->cave;
    struct object *light = equipped_item_by_slot_name(player, "light");
    const int supplies = USE_INVEN | USE_FLOOR | USE_QUIVER;
    unsigned actions = (1U << MAP_REST) | staircase_actions(known, grid);

    if (player_is_shapechanged(player)) {
        actions |= 1U << MAP_RETURN_TO_NORMAL;
        if (has_action_item(tval_is_edible, USE_FLOOR)) actions |= 1U << MAP_EAT;
    }
    if (player_can_refuel(player, false) && has_action_item(obj_can_refill, supplies))
        actions |= 1U << MAP_REFILL;
    if (!player_has(player, PF_UNLIGHT) && player->state.cur_light <= 0 &&
            (!light || (!of_has(light->flags, OF_NO_FUEL) && !light->timeout)) &&
            has_action_item(web_can_equip_light, supplies))
        actions |= 1U << MAP_EQUIP_LIGHT;
    if (object_count) {
        actions |= 1U << MAP_PICKUP;
        if (!player->timed[TMD_IMAGE])
            actions |= 1U << (object_count == 1 ? MAP_INSPECT : MAP_FLOOR);
    }
    if (count_feats(NULL, square_isdiggable, false))
        actions |= 1U << MAP_TUNNEL;
    if (player->timed[TMD_IMAGE] && player_has(player, PF_STEAL))
        actions |= 1U << MAP_STEAL;
    if (player->class->magic.total_spells && player->upkeep->new_spells &&
            has_action_item(obj_can_study, USE_INVEN | USE_FLOOR))
        actions |= 1U << MAP_STUDY;
    if (can_offer_cast()) actions |= 1U << MAP_CAST;
    return actions;
}

static int map_floor_items(struct object **objects, struct loc grid)
{
    if (player->timed[TMD_IMAGE] && !loc_eq(grid, player->grid)) return 0;
    return scan_distant_floor(objects, z_info->floor_size, player, grid);
}

static unsigned nearby_map_actions(struct loc grid, struct object *const *objects, int object_count)
{
    struct chunk *known = player->cave;
    unsigned actions = 0;
    for (int i = 0; i < object_count; i++) {
        const struct object *obj = objects[i];
        if (!tval_is_chest(obj)) continue;
        if (obj->pval) actions |= 1U << MAP_OPEN_CHEST;
        if (is_trapped_chest(obj) && obj->known && is_trapped_chest(obj->known))
            actions |= 1U << MAP_DISARM_CHEST;
    }
    if (loc_eq(grid, player->grid) || !square_isknown(known, grid)) return actions;

    if (square_iscloseddoor(known, grid) && !(actions & (1U << MAP_OPEN_CHEST))) {
        actions |= (1U << MAP_OPEN) | (1U << MAP_LOCK);
    }
    if (square_isopendoor(known, grid)) actions |= 1U << MAP_CLOSE;
    if (square_isdisarmabletrap(known, grid) && !(actions & (1U << MAP_DISARM_CHEST)))
        actions |= 1U << MAP_DISARM;
    return actions;
}

struct map_action_cell {
    int x, y;
    unsigned actions;
};

static unsigned player_nearby_actions(struct map_action_cell *cells, unsigned underfoot)
{
    const term *map = angband_term[WEB_MAP_TERM];
    struct object *objects[z_info->floor_size];
    const unsigned terrain = (1U << MAP_OPEN) | (1U << MAP_CLOSE) | (1U << MAP_DISARM);
    unsigned seen = 0, prompt = 0;
    for (int dir = DIR_SW; dir <= DIR_NE; dir++) {
        struct loc grid = next_grid(player->grid, dir);
        int x = (grid.x - map->offset_x) * tile_width;
        int y = (grid.y - map->offset_y) * tile_height;
        if (x < 0 || x >= map->wid || y < 0 || y >= map->hgt ||
                !square_in_bounds_fully(cave, grid)) continue;
        unsigned actions = underfoot;
        if (obvious_map_monster(grid)) {
            if (player_has(player, PF_STEAL)) prompt |= 1U << MAP_STEAL;
            continue;
        }
        if (dir != DIR_TARGET) {
            int count = map_floor_items(objects, grid);
            actions = nearby_map_actions(grid, objects, count);
        }
        cells[dir] = (struct map_action_cell){ x, y, actions };
        if (!player->timed[TMD_IMAGE]) prompt |= seen & actions & terrain;
        seen |= actions;
    }
    return underfoot | prompt;
}

static unsigned map_actions(struct loc grid, struct monster *mon, struct object *const *objects,
        int object_count, bool quick, struct map_action_cell *nearby)
{
    struct chunk *known = player->cave;
    unsigned actions = 0;
    if (player->timed[TMD_COMMAND])
        return mon && !player->timed[TMD_IMAGE] ? 1U << MAP_DETAILS : 0;
    if (loc_eq(grid, player->grid)) {
        actions = player_map_actions(grid, object_count);
        unsigned underfoot = player->timed[TMD_IMAGE] ? 0 : nearby_map_actions(grid, objects, object_count);
        actions |= player_nearby_actions(nearby, underfoot);
        return actions;
    }
    bool adjacent = map_cell_adjacent(grid);
    if (mon) {
        actions = 1U << MAP_DETAILS;
        if (adjacent) {
            actions |= 1U << MAP_ATTACK;
            if (player_has(player, PF_STEAL)) actions |= 1U << MAP_STEAL;
        }
    }
    if ((mon && target_able(mon)) || (!mon && !quick && square_in_bounds_fully(cave, grid))) {
        if (player_can_fire(player, false)) actions |= 1U << MAP_FIRE;
        if (can_offer_cast()) actions |= 1U << MAP_CAST;
        actions |= 1U << MAP_THROW;
    }
    if (mon) return actions;
    if (adjacent) {
        actions |= nearby_map_actions(grid, objects, object_count);
        if (quick) actions &= ~(1U << MAP_LOCK);
        if (square_isdiggable(known, grid) &&
                (!quick || square_isrubble(known, grid) || square_hasgoldvein(known, grid)))
            actions |= 1U << MAP_TUNNEL;
        if (square_isdisarmabletrap(known, grid)) actions |= 1U << MAP_JUMP;
        if (square_isknownpassable(known, grid) && !square_isvisibletrap(known, grid))
            actions |= 1U << MAP_WALK;
    }
    if (object_count == 1) actions |= 1U << MAP_INSPECT;
    return actions;
}

static int primary_player_action(unsigned actions, const struct map_action_cell *nearby,
        struct object *const *objects, int count)
{
    bool blind = player->timed[TMD_BLIND] != 0;
    bool dark = no_light(player);
    bool can_target = !blind && !dark && !player->timed[TMD_CONFUSED] && !player->timed[TMD_IMAGE];

    if (dark && !blind && !player_has(player, PF_UNLIGHT)) {
        if (actions & (1U << MAP_REFILL)) {
            const struct object *light = equipped_item_by_slot_name(player, "light");
            if (light && !light->timeout) return MAP_REFILL;
        }
        if (actions & (1U << MAP_EQUIP_LIGHT)) return MAP_EQUIP_LIGHT;
    }
    if (can_target && (actions & (1U << MAP_DISARM_CHEST))) return MAP_DISARM_CHEST;
    if (can_target && (actions & (1U << MAP_OPEN_CHEST))) return MAP_OPEN_CHEST;
    if (actions & (1U << MAP_EAT)) return MAP_EAT;
    if (actions & (1U << MAP_PICKUP)) {
        for (int i = 0; i < count; i++) {
            if (inven_carry_okay(objects[i])) return MAP_PICKUP;
        }
    }
    if (actions & (1U << MAP_GO_UP)) return MAP_GO_UP;
    if (actions & (1U << MAP_GO_DOWN)) return MAP_GO_DOWN;
    if (!can_target) return -1;

    const unsigned candidates = (1U << MAP_DISARM_CHEST) | (1U << MAP_OPEN_CHEST) |
        (1U << MAP_DISARM) | (1U << MAP_OPEN);
    unsigned target = 0;
    for (int dir = DIR_SW; dir <= DIR_NE; dir++) {
        unsigned options = nearby[dir].actions & candidates;
        if (!options) continue;
        if (target) return -1;
        target = options;
    }
    if (target & (1U << MAP_DISARM_CHEST)) return MAP_DISARM_CHEST;
    if (target & (1U << MAP_OPEN_CHEST)) return MAP_OPEN_CHEST;
    if (target & (1U << MAP_DISARM)) return MAP_DISARM;
    if (target & (1U << MAP_OPEN)) return MAP_OPEN;

    return -1;
}

EM_JS(void, set_map_cell, (int x, int y, const char *description, bool here, bool menu, int primary), {
    const mapCell = { x, y, here: !!here, description: UTF8ToString(description) };
    if (menu) mapCell.actions = [];
    if (primary >= 0) mapCell.primaryAction = primary;
    Module['inputContext'] = { mapCell };
});

EM_JS(void, enable_map_route, (void), {
    Module['inputContext'].mapCell.canRoute = true;
});

EM_JS(void, enable_walk_to, (void), {
    Module['inputContext'].mapCell.walkTo = true;
});

EM_JS(void, enable_fire_actions, (bool manual, bool nearest), {
    Module['inputContext'].mapCell.canFire = !!manual;
    Module['inputContext'].mapCell.canFireNearest = !!nearest;
});

EM_JS(void, add_map_action, (int x, int y, int direction, int code, const char *label, int key,
        const char *keySequence, const char *detail, bool stair_route, const char *center_label), {
    const actions = Module['inputContext'].mapCell.actions;
    let action = actions.find((entry) => entry.code === code);
    if (!action) {
        action = { code, label: UTF8ToString(label), key };
        if (stair_route) action.stairRoute = true;
        if (keySequence) action.keySequence = UTF8ToString(keySequence);
        if (detail) action.detail = UTF8ToString(detail);
        actions.push(action);
    }
    if (direction) {
        if (center_label) action.centerLabel = UTF8ToString(center_label);
        if (!action.targets) action.targets = [];
        action.targets.push({ x, y, direction });
    }
});

static void describe_map_actions(int x, int y, int direction, unsigned enabled)
{
    for (int code = 0; code < MAP_ACTION_COUNT; code++) {
        if (!(enabled & (1U << code))) continue;
        const char *key_sequence = code == MAP_INSPECT ? "I -" : NULL;
        const char *detail = (code == MAP_EQUIP_LIGHT || code == MAP_REFILL) && player_has(player, PF_UNLIGHT) ?
            "Unlight increases spell failure on lit squares." : NULL;
        const char *center_label = direction == DIR_TARGET ? direction_center_label(map_action_commands[code]) : NULL;
        add_map_action(x, y, direction, code, map_action_labels[code], map_action_key(code),
            key_sequence, detail, code == MAP_NAVIGATE_UP || code == MAP_NAVIGATE_DOWN, center_label);
    }
}

static void describe_map_cell(int x, int y, struct loc grid, bool menu, unsigned actions,
        struct monster *mon, struct object **objects, int count, const struct map_action_cell *nearby)
{
    bool here = loc_eq(player->grid, grid);
    const char *phrase = here ? "You are on " : square_isseen(cave, grid) ? "You see " :
        mon ? "You sense " : "You recall ";
    const char *article = "";
    char name[160];

    if (player->timed[TMD_IMAGE]) {
        my_strcpy(name, "something strange", sizeof(name));
    } else if (mon) {
        monster_desc(name, sizeof(name), mon, MDESC_IND_VIS);
    } else if (square_isvisibletrap(player->cave, grid)) {
        const char *trap_name = square(player->cave, grid)->trap->kind->desc;
        article = is_a_vowel(trap_name[0]) ? "an " : "a ";
        my_strcpy(name, trap_name, sizeof(name));
    } else {
        if (count > 1) {
            strnfmt(name, sizeof(name), "a pile of %d objects", count);
        } else if (count == 1) {
            object_desc(name, sizeof(name), objects[0], ODESC_PREFIX | ODESC_FULL, player);
        } else {
            if (here) phrase = "You are ";
            strnfmt(name, sizeof(name), "%s%s%s",
                here ? square_apparent_look_in_preposition(player->cave, grid) : "",
                square_apparent_look_prefix(player->cave, grid),
                square_apparent_name(player->cave, grid));
        }
    }

    char coordinates[32], description[224];
    coords_desc(coordinates, sizeof(coordinates), grid.y, grid.x);
    strnfmt(description, sizeof(description), "%s%s%s, %s.", phrase, article, name, coordinates);
    int primary = here && menu ? primary_player_action(actions, nearby, objects, count) : -1;
    set_map_cell(x, y, description, here, menu, primary);
    if (!menu) return;
    unsigned untargeted = actions & ~nearby[DIR_TARGET].actions;
    describe_map_actions(x, y, 0, untargeted);
    if (here) {
        if (!player->timed[TMD_COMMAND] && player_can_fire(player, false)) {
            bool quiver_ammo = has_action_item(obj_can_fire, USE_QUIVER);
            bool missing = web_missing_default_ammo(player->state.ammo_tval);
            enable_fire_actions(quiver_ammo || has_action_item(obj_can_fire, USE_INVEN | USE_FLOOR),
                missing || quiver_ammo);
        }
        for (int dir = DIR_SW; dir <= DIR_NE; dir++) {
            const struct map_action_cell *cell = &nearby[dir];
            unsigned targeted = cell->actions & ~untargeted;
            if (targeted) describe_map_actions(cell->x, cell->y, dir, targeted);
        }
    }
}

static bool queue_map_command(cmd_code command, struct loc grid)
{
    if (cmdq_push(command)) return false;
    if (!loc_eq(grid, player->grid) && (command == CMD_WALK || command == CMD_JUMP ||
            command == CMD_ALTER || command == CMD_OPEN || command == CMD_CLOSE ||
            command == CMD_DISARM || command == CMD_STEAL || command == CMD_TUNNEL)) {
        cmd_set_arg_direction(cmdq_peek(), "direction", motion_dir(player->grid, grid));
    } else if (command == CMD_PATHFIND) {
        cmd_set_arg_point(cmdq_peek(), "point", grid);
    } else if (!loc_eq(grid, player->grid) &&
            (command == CMD_FIRE || command == CMD_CAST || command == CMD_THROW)) {
        cmd_set_arg_point(cmdq_peek(), "map target", grid);
    }
    return true;
}

static bool queue_walk_to(struct loc grid)
{
    if (!square_in_bounds_fully(cave, grid) || !queue_map_command(CMD_PATHFIND, grid)) return false;
    cmd_set_arg_choice(cmdq_peek(), "walk to", 1);
    return true;
}

bool web_map_cell(int x, int y, int gesture)
{
    struct loc grid = web_map_grid(x, y);
    if (!square_in_bounds(cave, grid)) return false;
    if (gesture == WEB_MAP_WALK_TO) return queue_walk_to(grid);
    bool here = loc_eq(grid, player->grid);
    bool mouse = gesture == WEB_MAP_MOUSE_TAP || gesture == WEB_MAP_MOUSE_REPEAT;
    bool direct_move = mouse && OPT(player, mouse_movement);
    bool adjacent = map_cell_adjacent(grid);
    struct monster *mon = obvious_map_monster(grid);
    struct object *objects[z_info->floor_size];
    int count = map_floor_items(objects, grid);
    struct chunk *known = player->cave;
    if (player->timed[TMD_COMMAND]) {
        struct monster *controlled = get_commanded_monster();
        if (direct_move && !player->timed[TMD_IMAGE] && controlled && monster_is_obvious(controlled) &&
                ABS(grid.x - controlled->grid.x) <= 1 && ABS(grid.y - controlled->grid.y) <= 1) {
            int dir = loc_eq(grid, controlled->grid) ? DIR_TARGET : motion_dir(controlled->grid, grid);
            return web_quick_action('0' + dir);
        }
        direct_move = false;
    }
    if (direct_move && adjacent && square_in_bounds_fully(cave, grid) &&
            !player->timed[TMD_IMAGE] && !mon && !count && square_isfloor(known, grid) &&
            !square_isvisibletrap(known, grid)) {
        return queue_map_command(CMD_WALK, grid);
    }
    struct map_action_cell nearby[DIR_NE + 1] = { 0 };
    unsigned actions = map_actions(grid, mon, objects, count, mouse, nearby);
    bool walk_to = !mouse && !adjacent && !mon && walk_destination(grid);
    bool can_move = direct_move && !here && !(actions && (adjacent || mon)) && square_in_bounds_fully(cave, grid);
    if (can_move && gesture == WEB_MAP_MOUSE_REPEAT)
        return queue_map_command(adjacent ? CMD_WALK : CMD_PATHFIND, grid);
    describe_map_cell(x, y, grid, gesture == WEB_MAP_MENU, actions, mon, objects, count, nearby);
    if (walk_to) enable_walk_to();
    if (can_move) enable_map_route();
    return false;
}

EM_JS(void, set_map_detail, (int x, int y, const char *location, const char *monster_name), {
    Module['inputContext'] = { mapDetail: { cell: { x, y }, location: UTF8ToString(location),
        monsterName: monster_name ? UTF8ToString(monster_name).trim() : undefined } };
});

static void describe_map_detail(struct loc grid, const char *monster_name)
{
    struct loc cell = overhead_cell(grid);
    struct loc offset = loc_diff(grid, player->grid);
    char location[32];
    strnfmt(location, sizeof(location), "%d %c %d %c",
        ABS(offset.y), offset.y <= 0 ? 'N' : 'S', ABS(offset.x), offset.x <= 0 ? 'W' : 'E');
    set_map_detail(cell.x, cell.y, location, monster_name);
}

void web_show_object_details(struct loc grid, struct object *obj)
{
    describe_map_detail(grid, NULL);
    display_object_recall_interactive(obj);
}

void web_show_monster_details(const struct monster *mon, const struct monster_lore *lore)
{
    char name[200];
    get_mon_name(name, sizeof(name), mon->race, 1);
    if (mon->m_timed[MON_TMD_SLEEP] > 0) my_strcat(name, " (asleep)", sizeof(name));
    describe_map_detail(mon->grid, name);
    lore_show_interactive(mon->race, lore);
}

bool web_act_on_map_cell(int x, int y, int action)
{
    struct loc grid = web_map_grid(x, y);
    if (!square_in_bounds(cave, grid) || action < 0 || action >= MAP_ACTION_COUNT) return false;
    struct monster *mon = obvious_map_monster(grid);
    struct object *objects[z_info->floor_size];
    int count = map_floor_items(objects, grid);
    struct map_action_cell nearby[DIR_NE + 1] = { 0 };
    unsigned actions = map_actions(grid, mon, objects, count, false, nearby);
    if (!(actions & (1U << action))) return false;
    if (action == MAP_RETURN_TO_NORMAL) {
        player_resume_normal_shape(player);
        web_map_cell(x, y, WEB_MAP_MENU);
        return false;
    }
    if (action == MAP_REST) {
        if (!key_confirm_command('R')) return false;
        textui_cmd_rest();
        return true;
    }
    if (action == MAP_DETAILS || action == MAP_INSPECT || action == MAP_FLOOR) {
        if (action == MAP_DETAILS) web_show_monster_details(mon, get_lore(mon->race));
        else if (action == MAP_FLOOR) web_inspect_floor(player, grid, objects, count);
        else web_show_object_details(grid, objects[0]);
        web_map_cell(x, y, WEB_MAP_MENU);
        return false;
    }
    cmd_code command = map_action_commands[action];
    if (!key_confirm_command(map_action_key(action))) return false;
    if (command == CMD_CAST && !player_can_cast_prereq()) return true;
    if (command == CMD_STUDY && !player_can_study_prereq()) return true;
    if (!queue_map_command(command, grid)) return false;
    if (action == MAP_ATTACK) cmd_set_arg_choice(cmdq_peek(), "attack only", 1);
    if (action == MAP_EQUIP_LIGHT) cmd_set_arg_choice(cmdq_peek(), "light source", 1);
    if ((action == MAP_OPEN_CHEST || action == MAP_DISARM_CHEST) && loc_eq(grid, player->grid))
        cmd_set_arg_direction(cmdq_peek(), "direction", DIR_TARGET);
    return true;
}

bool web_quick_action(int key)
{
    if (key == WEB_SHORTCUT) return queue_shortcut();
    bool run = (key & WEB_RUN) != 0;
    int direction = (key & ~WEB_RUN) - '0';
    cmd_code command;
    if (direction >= DIR_SW && direction <= DIR_NE) {
        if (run && (direction == DIR_TARGET || player->timed[TMD_COMMAND])) return false;
        command = run ? CMD_RUN : direction == DIR_TARGET ? CMD_HOLD : CMD_WALK;
    } else if (player->timed[TMD_COMMAND]) {
        if (key == 'r') command = CMD_READ_SCROLL;
        else if (key == 'm') command = CMD_CAST;
        else if (key == 'd') command = CMD_DROP;
        else return false;
    } else return false;
    int keymap = OPT(player, rogue_like_commands) ? KEYMAP_MODE_ROGUE : KEYMAP_MODE_ORIG;
    if (!key_confirm_command(cmd_lookup_key(command, keymap)) || cmdq_push(command)) return false;
    if (command == CMD_WALK || command == CMD_RUN) cmd_set_arg_direction(cmdq_peek(), "direction", direction);
    return true;
}

EM_JS(bool, take_interrupt, (bool exploring), {
    return Module['takeInterrupt'](exploring);
});

EM_JS(void, publish_command_state, (const char *text, bool exploring, bool running, bool pathfinding), {
    const journal = Module['journalChanged'] ? {
        recentMessages: Module['recentMessages'], turnStart: Module['turnStart'] || 0
    } : undefined;
    Module['setCommandState'](UTF8ToString(text), !!exploring, !!running, !!pathfinding, journal);
    Module['journalChanged'] = false;
});

static const char *web_command_state(void)
{
    const struct player_upkeep *upkeep = player->upkeep;
    if (upkeep->exploring && upkeep->explore_short_delay && upkeep->steps && upkeep->step_count > 0) {
        int dir = upkeep->steps[upkeep->step_count - 1];
        struct loc grid = loc_sum(player->grid, ddgrid[dir]);
        int attempts = square(player->cave, grid)->explore_attempts;
        if (attempts && square_iscloseddoor(player->cave, grid))
            return format("Picking the lock (%d)", attempts);
        if (attempts && square_isrubble(player->cave, grid))
            return format("Digging through rubble (%d)", attempts);
    }
    return command_state_text();
}

void web_poll_interrupt(void)
{
    bool exploring = player->upkeep->exploring;
    bool running = player->upkeep->running != 0;
    bool resting = player_is_resting(player);
    bool explore_rest_finished = exploring && resting && player_is_fully_rested(player);
    if (!exploring && !running && !resting && cmd_get_nrepeats() <= 0) return;
    double now = emscripten_get_now();
    int delay = 0;
    if (exploring ? (!resting || explore_rest_finished) : running) {
        if (web_has_overhead_map()) {
            term *map = angband_term[WEB_MAP_TERM];
            handle_stuff(player);
            term *previous = Term;
            Term_activate(map);
            Term_fresh();
            Term_activate(previous);
        }
        bool short_delay = exploring && (!running || player->upkeep->explore_discovery ||
                player->upkeep->explore_short_delay);
        delay = short_delay ? EXPLORE_SHORT_DELAY_MS : TRAVEL_STEP_DELAY_MS;
    } else if (now - last_interrupt_poll >= 16) {
        delay = 1;
    }
    if (delay) {
        last_interrupt_poll = now;
        if (explore_rest_finished || (exploring && !loc_eq(player->grid, last_world_grid)))
            publish_world(false);
        publish_command_state(explore_rest_finished ? "" : web_command_state(), exploring, running,
                player->upkeep->steps != NULL);
        emscripten_sleep(delay);
    }
    if (take_interrupt(player->upkeep->exploring)) {
        if (player->upkeep->exploring) {
            if (player->upkeep->explore_discovery) clear_explore_marks(player);
            player->upkeep->explore_discovery = false;
            disturb_with_message(player, DISTURB_BEFORE_MESSAGE);
            msg("Cancelled.");
        } else {
            Term_keypress(ESCAPE, 0);
        }
    }
}

EM_JS(int, take_input, (int *code, int *x, int *y, int row, int preview, int section,
        int store_action, int aim_cell, int target_cell, int map_cell, int map_action,
        int buy_stat, int sell_stat, int tiles_event, int name_event,
        int text_event, int delete_event, int character_event, int new_game, int quick_action, int shortcut, int run_flag, int button,
        int transfer_event), {
    const event = Module['takeInput']();
    if (!event) return 0;
    if (event.mouseAvailable !== undefined) Module['mouseAvailable'] = event.mouseAvailable;
    HEAP32[code >>> 2] = event.code ?? 0;
    if (event.type === "key") {
        HEAP32[x >>> 2] = event.mods ?? 0;
    } else if (event.type === "store-action") {
        HEAP32[x >>> 2] = event.row ?? 0;
    } else if (event.x !== undefined) {
        HEAP32[x >>> 2] = event.x;
        HEAP32[y >>> 2] = event.y;
    }
    switch (event.type) {
        case "key": return event.command ? button : 1;
        case "shortcut":
            Module['selectedShortcut'] = event.id;
            HEAP32[code >>> 2] = shortcut;
            return quick_action;
        case "quick-action":
            if (event.run) HEAP32[code >>> 2] |= run_flag;
            return quick_action;
        case "open-character": return character_event;
        case "submit-name":
            Module['submittedText'] = event;
            HEAP32[code >>> 2] = 0;
            return name_event;
        case "submit-text":
            Module['submittedText'] = event;
            return text_event;
        case "random-name":
            HEAP32[code >>> 2] = 1;
            return name_event;
        case "menu-row": return row;
        case "menu-preview": return preview;
        case "delete-save": return delete_event;
        case "import-save":
        case "export-save":
            Module['saveTransfer'] = event;
            return transfer_event;
        case "new-game": return new_game;
        case "menu-section": return section;
        case "store-action": return store_action;
        case "aim-cell": return aim_cell;
        case "target-cell": return target_cell;
        case "map-cell": return map_cell;
        case "walk-to": return map_cell;
        case "map-action": return map_action;
        case "buy-stat": return buy_stat;
        case "sell-stat": return sell_stat;
        case "set-tiles": return tiles_event;
        default: return 0;
    }
});

EM_JS(int, request_input, (const char *mode, int x, int y, int width, int height, int playing,
        const char *prompt, const char *title, const char *warning, const char *verb, int player_x, int player_y, int gold, int world_view,
        bool new_messages, bool retry, bool postmortem), {
    const region = width ? { x, y, width, height } : undefined;
    const modeName = UTF8ToString(mode);
    const context = modeName === "target" ? { ...Module['targetOptions'] } :
        modeName === "more" ? {} : Module['inputContext'] ?? {};
    if (modeName === "save-slots" && context.resultsList) {
        context.scorePreview = context.resultsList;
        delete context.resultsList;
    }
    const stores = Module['storeMenus'];
    const store = modeName === "more" ? stores?.at(-1) : null;
    const menu = modeName === "menu" || modeName === "save-slots" ? Module['inputMenu'] :
        store ? { ...store, store: { ...store.store, gold } } : undefined;
    if (modeName !== "more") {
        if (Module['characterSheet']) context.character = Module['characterSheet'];
        Module['inputContext'] = Module['inputMenu'] = Module['characterSheet'] = undefined;
    }
    if (modeName === "menu" && menu?.store) {
        menu.store.gold = gold;
        if (stores?.length) stores[stores.length - 1] = menu;
    }
    if (prompt) context.prompt = UTF8ToString(prompt);
    if (title) context.textTitle = UTF8ToString(title);
    if (warning) context.castWarning = UTF8ToString(warning);
    if (["confirm", "aim", "target", "direction"].includes(modeName) && Module['aimCommand']) {
        context.prepared = Module['aimCommand'];
    }
    if (verb) context.verb = UTF8ToString(verb);
    if (playing && modeName !== "more") context.actionMessages = Module['actionMessages'];
    if (modeName === "command") {
        context.exploreStop = Module['exploreStop'];
        context.recentMessages = Module['recentMessages'];
        context.turnStart = Module['turnStart'] || 0;
        Module['journalChanged'] = false;
    }
    if (!playing) Module['exploreStop'] = undefined;
    if (new_messages) {
        if (modeName === "more") context.pausedMessages = Module['actionMessages'];
        else context.newMessages = true;
    }
    if (player_x >= 0 || modeName === "locate") context.player = { x: player_x, y: player_y };
    context.worldView = !!world_view;
    context.postmortem = !!postmortem;
    return Module['requestInput'](modeName, region, !!playing, context, menu, !!retry) || 0;
});

EM_ASYNC_JS(int, wait_for_event, (bool command, bool retry, int save_event), {
    const action = await Module['waitForInput'](!!retry);
    if (action === "retry-checkpoint") return -1;
    if (action === "background-save") return save_event;
    if (command) Module['exploreStop'] = undefined;
    return 0;
});

EM_JS(void, flush_input, (void), {
    Module['flushInput']();
});

EM_ASYNC_JS(int, persist_profile, (int saved, int outcome, int automatic, int lore_saved, int quitting,
        const char *path, const int *positions, int count), {
    Module['savePath'] = UTF8ToString(path);
    Module['ammoPositions'] = Array.from(HEAP32.subarray(positions >>> 2, (positions >>> 2) + count));
    Module['saveSlot'] = UTF8ToString(path).split("/").pop();
    return (await Module['persistProfile'](!!saved, !!outcome, !!automatic, !!lore_saved, !!quitting)) ? 1 : 0;
});

bool web_persist_profile(bool saved)
{
    bool automatic = player && !player->is_dead && (background_save || player->upkeep->autosave);
    bool quitting = player && !player->is_dead && !player->upkeep->playing;
    bool lore_saved = saved && lore_save("lore.txt");
    background_save = false;
    int positions[N_ELEMENTS(ammo_defaults)] = { 0 };
    if (saved && player && !player->is_dead) ammo_save_positions(positions);
    bool ok = persist_profile(saved, player && player->is_dead, automatic, lore_saved, quitting,
        savefile, positions, N_ELEMENTS(positions));
    if (ok && lore_saved && player) {
        checkpoint_energy = player->total_energy;
        checkpoint_shape = player->shape;
        store_changed = false;
        checkpoint_dirty = false;
        checkpoint_failed = false;
    } else if (automatic) {
        checkpoint_failed = true;
    }
    return ok;
}

void web_mark_checkpoint_dirty(void)
{
    checkpoint_dirty = true;
}

static void save_checkpoint(void)
{
    background_save = true;
    web_persist_profile(savefile_save(savefile));
}

static void stock_changed(game_event_type type, game_event_data *data, void *user)
{
    store_changed = true;
}

EM_ASYNC_JS(bool, web_sync_profile, (void), {
    return await Module['syncProfile']();
});

EM_ASYNC_JS(int, delete_save_file, (const char *path, const char *panic), {
    return await Module['deleteSaveFile'](UTF8ToString(path), panic ? UTF8ToString(panic) : null);
});

bool web_delete_save_file(const char *path, const char *panic)
{
    return delete_save_file(path, panic);
}

EM_ASYNC_JS(bool, web_transfer_save_file, (const char *path, const char *user_directory), {
    const transfer = Module['saveTransfer'];
    Module['saveTransfer'] = undefined;
    return await Module['transferSaveFile'](transfer, UTF8ToString(path), UTF8ToString(user_directory));
});

void web_note_forced_turn(void)
{
    if (!forced_turns) {
        forced_start_hp = player->chp;
        was_paralyzed = was_knocked_out = false;
    }
    forced_turns++;
    was_paralyzed |= player->timed[TMD_PARALYZED] != 0;
    was_knocked_out |= player_timed_grade_eq(player, TMD_STUN, "Knocked Out");
}

static void report_forced_turns(void)
{
    char message[128];
    const char *reason = was_paralyzed && was_knocked_out ? "Paralyzed / Knocked Out" :
        was_paralyzed ? "Paralyzed" : "Knocked Out";
    strnfmt(message, sizeof(message), "%s for %d turn%s. HP %d → %d.", reason,
        forced_turns, PLURAL(forced_turns), forced_start_hp, player->chp);
    forced_turns = 0;
    message_add(message, MSG_NOTICE);
    message_mark_summary();
    web_capture_action_message(message, MSG_NOTICE);
}

static const char *aim_verb(void)
{
    if (aim_action == CMD_FIRE) return "Fire";
    if (aim_action == CMD_THROW) return "Throw";
    if (aim_action == CMD_CAST || effect_spell || player->timed[TMD_COMMAND]) return "Cast";
    if (aim_action == CMD_USE_WAND) return "Aim";
    if (aim_action == CMD_USE_ROD) return "Zap";
    if (aim_action == CMD_ACTIVATE) return "Activate";
    return "Use";
}

static ui_event_type wait_for_input(void)
{
    bool map_visible = textui_map_is_visible();
    bool playing = player && character_generated && player->upkeep->playing && !player->is_dead;
    enum web_input_mode mode = input_mode;
    int x = 0, y = 0, width = 0, height = 0;
    int player_x = -1, player_y = -1;
    if (mode == WEB_INPUT_TERMINAL && playing && character_dungeon && inkey_flag && map_visible) {
        mode = WEB_INPUT_COMMAND;
    }
    if (mode == WEB_INPUT_TARGET && !map_visible) mode = WEB_INPUT_DETAILS;
    if (mode == WEB_INPUT_DIRECTION && direction_command == CMD_RUN) mode = WEB_INPUT_RUN_DIRECTION;

    if (!playing) forced_turns = 0;
    else if (mode == WEB_INPUT_COMMAND && forced_turns) report_forced_turns();

    bool checkpoint = playing && character_dungeon &&
        ((mode == WEB_INPUT_COMMAND &&
            (checkpoint_energy != player->total_energy || checkpoint_shape != player->shape ||
                store_changed || checkpoint_dirty || checkpoint_failed)) ||
            (mode == WEB_INPUT_MENU && store_changed));
    if (checkpoint) save_checkpoint();

    bool new_messages = (playing || mode == WEB_INPUT_MORE) && web_has_pending_messages();
    if (mode != WEB_INPUT_MORE) web_mark_messages_displayed();
    bool aiming = mode == WEB_INPUT_TARGET || mode == WEB_INPUT_AIM ||
        mode == WEB_INPUT_DIRECTION || mode == WEB_INPUT_RUN_DIRECTION;
    const char *warning = mode == WEB_INPUT_CONFIRM ? cast_warning : NULL;
    bool world_view = playing && web_has_overhead_map() &&
        (mode == WEB_INPUT_COMMAND || aiming || mode == WEB_INPUT_MORE || warning);
    if ((mode == WEB_INPUT_CHARACTER && character_dungeon) ||
            (playing && (mode == WEB_INPUT_COMMAND || mode == WEB_INPUT_MENU || world_view ||
                (aiming && map_visible) || new_messages)))
        publish_world(mode == WEB_INPUT_COMMAND);
    if (playing && ((aiming && map_visible) || warning || mode == WEB_INPUT_LOCATE)) web_character_sheet(false);
    if ((mode == WEB_INPUT_COMMAND || aiming) && world_view) {
        const term *map = angband_term[WEB_MAP_TERM];
        width = MIN(map->wid, (cave->width - map->offset_x) * tile_width);
        height = MIN(map->hgt, (cave->height - map->offset_y) * tile_height);
    } else if (mode == WEB_INPUT_LOCATE || mode == WEB_INPUT_TARGET || (map_visible && aiming)) {
        x = COL_MAP;
        y = ROW_MAP;
        width = SCREEN_WID * tile_width;
        height = SCREEN_HGT * tile_height;
        if (mode != WEB_INPUT_TARGET) {
            player_x = x + (player->grid.x - Term->offset_x) * tile_width;
            player_y = y + (player->grid.y - Term->offset_y) * tile_height;
        }
    } else if (mode == WEB_INPUT_MENU || mode == WEB_INPUT_SAVE_SLOTS) {
        width = Term->wid;
        height = Term->hgt;
    }
    const char *verb = NULL;
    if (mode == WEB_INPUT_DIRECTION)
        verb = direction_command == CMD_JUMP ? "Walk into a trap" : cmd_verb(direction_command);
    else if (mode == WEB_INPUT_AIM || mode == WEB_INPUT_TARGET)
        verb = aim_verb();
    int request = request_input(input_modes[mode], x, y, width, height, playing, input_prompt,
        mode == WEB_INPUT_TEXT && text_entry ? text_entry->title : NULL, warning,
        verb, player_x, player_y,
        player ? player->au : 0, world_view, new_messages, checkpoint && checkpoint_failed,
        player && character_generated && player->is_dead);
    int event;
    while (true) {
        monster_recall_request = mode == WEB_INPUT_COMMAND && world_view ? request : 0;
        event = wait_for_event(mode == WEB_INPUT_COMMAND, checkpoint && checkpoint_failed, EVT_WEB_SAVE);
        monster_recall_request = 0;
        if (event >= 0) break;
        save_checkpoint();
    }
    if (event == EVT_WEB_SAVE) background_save = true;
    return event;
}

static errr queue_input(void)
{
    int code = 0, x = 0, y = 0;
    ui_event_type type = take_input(&code, &x, &y, EVT_WEB_MENU_ROW, EVT_WEB_MENU_PREVIEW,
        EVT_WEB_MENU_SECTION, EVT_WEB_STORE_ACTION, EVT_WEB_AIM_CELL, EVT_WEB_TARGET_CELL,
        EVT_WEB_MAP_CELL, EVT_WEB_MAP_ACTION, EVT_WEB_BUY_STAT, EVT_WEB_SELL_STAT, EVT_WEB_TILES,
        EVT_WEB_NAME, EVT_WEB_TEXT, EVT_WEB_DELETE,
        EVT_WEB_CHARACTER, EVT_WEB_NEW_GAME, EVT_WEB_QUICK_ACTION, WEB_SHORTCUT, WEB_RUN, EVT_BUTTON, EVT_WEB_TRANSFER);

    if (type == EVT_NONE) return 1;
    bool opening_player_actions = type == EVT_WEB_MAP_CELL && player &&
        code == WEB_MAP_MENU && loc_eq(web_map_grid(x, y), player->grid);
    if (type != EVT_WEB_TILES && !opening_player_actions) {
        if (input_mode == WEB_INPUT_MORE) web_mark_messages_displayed();
        web_clear_displayed_messages();
    }

    switch (type) {
        case EVT_KBRD:
        case EVT_BUTTON: return Term_keypress_as(type, code, x);
        case EVT_WEB_AIM_CELL:
        case EVT_WEB_MAP_CELL:
        case EVT_WEB_MAP_ACTION:
        case EVT_WEB_TARGET_CELL: {
            if (type == EVT_WEB_MAP_CELL && code == WEB_MAP_WALK_TO &&
                    (input_mode == WEB_INPUT_DETAILS || input_mode == WEB_INPUT_TARGET)) {
                queue_walk_to(input_mode == WEB_INPUT_TARGET ? web_target_grid(x, y) : web_map_grid(x, y));
                return Term_keypress(ESCAPE, 0);
            }
            const ui_event action = { .mouse = { .type = type, .x = x, .y = y,
                .button = type == EVT_WEB_MAP_CELL || type == EVT_WEB_MAP_ACTION ? code : 1 } };
            return Term_event_push(&action);
        }
        case EVT_WEB_STORE_ACTION: {
            const ui_event action = { .store_action = { .type = type, .row = x, .key = code } };
            return Term_event_push(&action);
        }
        default: {
            const ui_event action = { .key = { .type = type, .code = code } };
            return Term_event_push(&action);
        }
    }
}

static errr web_xtra(int action, int value)
{
    switch (action) {
        case TERM_XTRA_EVENT: {
            if (!queue_input()) return 0;
            if (!value) return 1;
            ui_event_type type = wait_for_input();
            if (type != EVT_NONE) {
                const ui_event action = { .key = { .type = type } };
                return Term_event_push(&action);
            }
            return queue_input();
        }
        case TERM_XTRA_FLUSH:
            flush_input();
            return 0;
        case TERM_XTRA_FRESH: {
            const term_win *screen = Term->old;
            int cursor = screen->cv && !screen->cu ? screen->cy * Term->wid + screen->cx : -1;
            bool tiles = use_graphics != GRAPHICS_NONE;
            bool map = Term == angband_term[WEB_MAP_TERM];
            int x = 0, y = 0, depth = -1;
            if (map && player && character_dungeon && cave) {
                x = (player->grid.x - Term->offset_x) * tile_width;
                y = (player->grid.y - Term->offset_y) * tile_height;
                depth = cave->depth;
            }
            send_frame(map, Term->wid, Term->hgt, screen->vc, screen->va,
                tiles ? screen->vtc : NULL, tiles ? screen->vta : NULL,
                &angband_color_table[0][0], MAX_COLORS, MULT_BG, COLOUR_SHADE, cursor, use_graphics, x, y, depth);
            return 0;
        }
        case TERM_XTRA_DELAY:
            if (value > 0) {
                term *map = angband_term[WEB_MAP_TERM];
                if (Term != map && web_has_overhead_map()) {
                    term *previous = Term;
                    Term_activate(map);
                    Term_fresh();
                    Term_activate(previous);
                }
                emscripten_sleep(value);
            }
            return 0;
        case TERM_XTRA_CLEAR:
        case TERM_XTRA_REACT:
            return 0;
        default:
            return 1;
    }
}

static void init_terminal(term *terminal, int index, int width, int height)
{
    term_init(terminal, width, height, 256);
    terminal->fixed_shape = true;
    terminal->soft_cursor = true;
    terminal->never_bored = true;
    terminal->never_frosh = true;
    terminal->xtra_hook = web_xtra;
    angband_term[index] = terminal;
}

static bool web_confirm_debug(void)
{
    return get_check("Use debug commands?\n"
        "These commands are unsupported and may crash the game or corrupt your savefile.");
}

errr init_web(int argc, char **argv)
{
    static term terminal, map;
    (void)argc;
    (void)argv;
    if (!init_graphics_modes()) return 1;
    confirm_debug_hook = web_confirm_debug;
    event_add_handler(EVENT_STORECHANGED, stock_changed, NULL);
    init_terminal(&terminal, 0, 80, 24);
    init_terminal(&map, WEB_MAP_TERM, 1, 1);
    map.fixed_shape = false;
    Term_activate(&terminal);
    return 0;
}

const maxBytes = 4 * 1024 * 1024;
const invalid = "Invalid Monster memory. Choose an original Angband 4.2.6 lore.txt.";

function requireValid(ok) {
    if (!ok) throw new Error(invalid);
}

function count(text, max) {
    requireValid(/^(0|[1-9]\d{0,4})$/.test(text) && Number(text) <= max);
    return Number(text);
}

function parseMemory(bytes) {
    const records = new Map();
    if (!bytes?.length) return records;
    requireValid(bytes.length <= maxBytes);
    let text;
    try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes).replaceAll("\r\n", "\n");
    } catch {
        throw new Error(invalid);
    }
    requireValid(text.endsWith("\n\n") && !/[^\x20-\x7e\n\p{L}]/u.test(text));
    let entry;
    for (const line of text.split("\n")) {
        requireValid(line.length <= 240);
        if (!line) {
            if (entry) requireValid(entry.counts && (entry.counts[0] || entry.base));
            entry = undefined;
            continue;
        }
        const [key, ...fields] = line.split(":");
        const value = fields[0];
        if (key === "name") {
            requireValid(!entry && fields.length === 1 && value && !records.has(value) && records.size < 2048);
            entry = { name: value, blows: new Map(), flags: new Set(), spells: new Set() };
            records.set(value, entry);
            continue;
        }
        requireValid(entry);
        if (key === "base") {
            requireValid(!entry.base && !entry.counts && fields.length === 1 && value);
            entry.base = value;
        } else if (key === "counts") {
            requireValid(!entry.counts && fields.length === 7);
            entry.counts = fields.map((n, i) => count(n, i < 3 ? 65535 : 255));
        } else if (key === "blow") {
            const attack = fields.slice(0, 3).join(":");
            requireValid(entry.counts && fields.length === 5 &&
                /^[A-Z0-9_]+:[A-Z0-9_]+:\d{1,4}\+\d{1,4}d\d{1,4}M\d{1,4}$/.test(attack));
            const index = count(fields[4], 31);
            const seen = count(fields[3], 255);
            requireValid(!entry.blows.has(index) && (seen || entry.base));
            entry.blows.set(index, { attack, seen });
        } else {
            requireValid(entry.counts && fields.length === 1 && (key === "flags" || key === "spells"));
            for (const flag of value.replace(/ \| $/, "").split(" | ")) {
                requireValid(/^[A-Z0-9_]+$/.test(flag) && entry[key].size < 256 && !entry[key].has(flag));
                entry[key].add(flag);
            }
        }
    }
    requireValid(records.size);
    return records;
}

function combine(target, source) {
    let changed = false;
    if (source.base) {
        requireValid(!target.base || target.base === source.base);
        if (!target.base) changed = true;
        target.base = source.base;
    }
    source.counts.forEach((value, i) => {
        if (value > target.counts[i]) {
            target.counts[i] = value;
            changed = true;
        }
    });
    for (const [index, blow] of source.blows) {
        const known = target.blows.get(index);
        requireValid(!known || known.attack === blow.attack);
        if (!known || blow.seen > known.seen) {
            target.blows.set(index, blow);
            changed = true;
        }
    }
    for (const key of ["flags", "spells"]) {
        for (const flag of source[key]) {
            if (!target[key].has(flag)) changed = true;
            target[key].add(flag);
        }
    }
    return changed;
}

export function mergeMemory(previous, incoming) {
    const records = parseMemory(previous);
    let added = 0, updated = 0, full = 0;
    for (const [name, entry] of parseMemory(incoming)) {
        const known = records.get(name);
        if (entry.base && !known?.base) full++;
        if (!known) {
            records.set(name, entry);
            added++;
        } else if (combine(known, entry)) updated++;
    }
    const lines = [];
    for (const entry of records.values()) {
        lines.push("name:" + entry.name);
        if (entry.base) lines.push("base:" + entry.base);
        lines.push("counts:" + entry.counts.join(":"));
        for (const [index, { attack, seen }] of entry.blows) lines.push(`blow:${attack}:${seen}:${index}`);
        for (const key of ["flags", "spells"]) {
            for (const flag of entry[key]) lines.push(key + ":" + flag);
        }
        lines.push("");
    }
    const bytes = new TextEncoder().encode(lines.join("\n") + "\n");
    requireValid(bytes.length <= maxBytes);
    return {
        bytes, summary: { added, updated, full },
        verify(output) {
            const saved = parseMemory(output);
            requireValid(saved.size === records.size);
            for (const [name, entry] of records) {
                const actual = saved.get(name);
                requireValid(actual && !combine(actual, entry));
            }
        },
    };
}

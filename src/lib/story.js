import { CHAPTERS, PLACES } from "../data/story.js";
import { CHAPTER_LABEL, CHAPTER_META } from "./i18n.js";

export const chapters = CHAPTERS;

export const totalNodes = chapters.reduce((sum, chapter) => sum + chapter.nodes.length, 0);

export const nodeIndex = (() => {
  const index = new Map();
  chapters.forEach((chapter) => {
    chapter.nodes.forEach((node, position) => {
      index.set(node.id, { chapter, position });
    });
  });
  return index;
})();

export function placeCN(node) {
  return (node && node.place) || "";
}

export function placeTW(node) {
  const name = placeCN(node);
  return name && PLACES[name] ? PLACES[name] : name;
}

export function placeName(node, lang) {
  return lang === "TW" ? placeTW(node) : placeCN(node);
}

export function fillPlace(text, lang) {
  return String(text == null ? "" : text).replace(/\{([^}]+)\}/g, (match, key) =>
    lang === "TW" && PLACES[key] ? PLACES[key] : key
  );
}

export function rawText(node, field, lang) {
  let value = node ? node[field] : "";
  if (value && typeof value === "object") {
    value = value[lang === "TW" ? "tw" : "cn"] || value.cn || value.tw || "";
  }
  return fillPlace(value, lang);
}

export function hasSeason(node) {
  return !!(rawText(node, "season", "CN") || rawText(node, "season", "TW"));
}

export function hasReward(node) {
  return !!(rawText(node, "reward", "CN") || rawText(node, "reward", "TW"));
}

export function chapterLabel(chapter, lang) {
  const label = CHAPTER_LABEL[chapter.key];
  if (label) return label[lang] || label.CN;
  return chapter.label || chapter.key || "";
}

export function chapterMeta(chapter) {
  return CHAPTER_META[chapter.key] || { en: String(chapter.key || "").toUpperCase(), roman: "·" };
}

export function chapterStats(chapter) {
  let rewards = 0;
  let seasons = 0;
  chapter.nodes.forEach((node) => {
    if (hasReward(node)) rewards += 1;
    if (hasSeason(node)) seasons += 1;
  });
  return { rewards, seasons };
}

export function countDone(chapter, done) {
  return chapter.nodes.filter((node) => done.has(node.id)).length;
}

export function percentOf(value, total) {
  return total ? Math.round((value / total) * 100) : 0;
}

export function findNextNode(done) {
  for (const chapter of chapters) {
    for (let position = 0; position < chapter.nodes.length; position += 1) {
      const node = chapter.nodes[position];
      if (!done.has(node.id)) {
        return { node, chapter, index: position + 1, total: chapter.nodes.length };
      }
    }
  }
  return null;
}

export function getRewards(node, lang) {
  return String(rawText(node, "reward", lang) || "")
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function rewardKind(text) {
  if (/武器组|武器組/.test(text)) return "talent";
  if (/天赋|天賦/.test(text)) return "talent";
  if (/精魂/.test(text)) return "spirit";
  if (/宝石|寶石/.test(text)) return "gem";
  if (/升华|昇華|试炼|試煉/.test(text)) return "trial";
  if (/解锁|解鎖/.test(text)) return "unlock";
  if (/buff|增益|药水|藥水/i.test(text)) return "buff";
  if (/抗性|生命|hp/i.test(text)) return "life";
  if (/属性|屬性|门槛|門檻|恢复|恢復|晕眩|暈眩|魔力|法力/.test(text)) return "stat";
  return "item";
}

export function parseSteps(node, lang) {
  const raw = String(rawText(node, "steps", lang) || "");
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      let text = line.replace(/^\d+\s*[.、．]\s*/, "").replace(/^-+\s*/, "");
      let optional = false;

      const leading = text.match(/^[(（]\s*可选\s*[)）]\s*/);
      if (leading) {
        optional = true;
        text = text.slice(leading[0].length);
      }

      const word = text.match(/^可选\s*(?:[：:]\s*)?/);
      if (word) {
        optional = true;
        text = text.slice(word[0].length);
      }

      if (/[(（]\s*可选\s*[)）]/.test(text)) {
        optional = true;
        text = text.replace(/[(（]\s*可选\s*[)）]/g, "");
      }

      if (/可做可不做|可打可不打|可不打/.test(text)) optional = true;

      text = text.trim();
      let head = "";
      let body = text;
      const colon = text.search(/[：:]/);
      if (colon > 0 && colon <= 20) {
        head = text.slice(0, colon).trim();
        body = text.slice(colon + 1).trim();
      }
      return { head, body, optional };
    });
}

export function nodeMatches(node, { query, filter, done, lang }) {
  if (filter === "reward" && !hasReward(node)) return false;
  if (filter === "season" && !hasSeason(node)) return false;
  if (filter === "incomplete" && done.has(node.id)) return false;
  if (filter === "done" && !done.has(node.id)) return false;
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [placeCN(node), placeTW(node)]
    .concat(
      ["reward", "summary", "steps", "season"].reduce(
        (all, field) => all.concat([rawText(node, field, "CN"), rawText(node, field, "TW")]),
        []
      )
    )
    .join("\n")
    .toLowerCase();
  return haystack.includes(needle);
}

export function splitHighlight(text, query) {
  const source = String(text == null ? "" : text);
  const needle = query.trim();
  if (!needle) return [{ text: source, match: false }];
  const lower = source.toLowerCase();
  const target = needle.toLowerCase();
  const parts = [];
  let cursor = 0;
  while (cursor < source.length) {
    const at = lower.indexOf(target, cursor);
    if (at === -1) break;
    if (at > cursor) parts.push({ text: source.slice(cursor, at), match: false });
    parts.push({ text: source.slice(at, at + target.length), match: true });
    cursor = at + target.length;
  }
  if (cursor < source.length) parts.push({ text: source.slice(cursor), match: false });
  return parts;
}

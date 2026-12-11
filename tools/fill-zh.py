#!/usr/bin/env python3
"""把 PoB 简体中文词库回填进 src/tree/data/tree-data.json 的 nZh / sZh 字段。

用法:
  python3 tools/fill-zh.py [--names path] [--stats path] [--tree path]

词库来源: PathOfBuilding-PoE2-i18n zh_TW 的 passives.po / stats.po 解析结果。
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

NUM = re.compile(r"\d+(?:\.\d+)?")
MARKUP = re.compile(r"\[([^\]|]+)(?:\|([^\]]+))?\]")

# 繁中词库里的个别用词，转成简中常用写法
TERM_FIXES = [
    ("机率", "几率"),
]


def load_cc():
    try:
        import opencc
    except ImportError:
        return lambda text: text
    cc = opencc.OpenCC("t2s")
    return cc.convert


def build_template_table(stats: dict, conv) -> dict:
    table = {}
    for en, zh in stats.items():
        if not en or not zh:
            continue
        nums_en = NUM.findall(en)
        nums_zh = NUM.findall(zh)
        if not nums_en or len(nums_en) != len(nums_zh):
            continue
        key = NUM.sub("#", en).lower()
        if key in table:
            continue
        table[key] = conv(NUM.sub("#", zh))
    return table


def strip_markup(text: str) -> str:
    """把 [Key|显示文本] 收敛成显示文本，[Key] 收敛成 Key。"""
    if "[" not in text:
        return text
    return MARKUP.sub(lambda m: (m.group(2) or m.group(1)), text)


def polish(text: str) -> str:
    for src, dst in TERM_FIXES:
        text = text.replace(src, dst)
    return text


def translate_stat(text: str, stats: dict, templates: dict, conv) -> str:
    if not text:
        return ""
    exact = stats.get(text)
    if exact:
        return conv(exact)
    nums = NUM.findall(text)
    if not nums:
        return ""
    key = NUM.sub("#", text).lower()
    tpl = templates.get(key)
    if not tpl:
        return ""
    it = iter(nums)
    return re.sub(r"#", lambda _: next(it, "#"), tpl)


def fill_node(node, names, stats, templates, conv, extra_names, extra_stats) -> int:
    hits = 0
    if not (node.get("nZh") or "").strip():
        en = (node.get("nEn") or "").strip()
        zh = extra_names.get(en) or names.get(en) or names.get(en.lower())
        if zh:
            node["nZh"] = conv(zh)
            hits += 1
    s_en = node.get("sEn") or []
    s_zh = list(node.get("sZh") or [])
    if len(s_zh) < len(s_en):
        s_zh += [""] * (len(s_en) - len(s_zh))
    for i, en in enumerate(s_en):
        if (s_zh[i] or "").strip():
            continue
        zh = extra_stats.get(en) or translate_stat(en, stats, templates, conv)
        if zh:
            s_zh[i] = conv(zh)
            hits += 1
    node["sZh"] = [polish(strip_markup(text or "")) for text in s_zh]
    if node.get("nZh"):
        node["nZh"] = polish(strip_markup(node["nZh"]))
    return hits


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--tree", default="src/tree/data/tree-data.json")
    ap.add_argument("--names", default="/tmp/poe2zh/passives.json")
    ap.add_argument("--stats", default="/tmp/poe2zh/stats.json")
    ap.add_argument("--extra", default="tools/zh-extra.json")
    args = ap.parse_args()

    conv = load_cc()
    names = json.loads(Path(args.names).read_text(encoding="utf-8"))
    stats = json.loads(Path(args.stats).read_text(encoding="utf-8"))
    names = {k: v for k, v in names.items() if k and v}
    templates = build_template_table(stats, conv)

    extra_names: dict = {}
    extra_stats: dict = {}
    extra_path = Path(args.extra)
    if extra_path.exists():
        extra = json.loads(extra_path.read_text(encoding="utf-8"))
        extra_names = extra.get("names") or {}
        extra_stats = extra.get("stats") or {}

    tree_path = Path(args.tree)
    data = json.loads(tree_path.read_text(encoding="utf-8"))

    filled = 0
    for node in data["nodes"].values():
        filled += fill_node(node, names, stats, templates, conv, extra_names, extra_stats)
    for node in (data.get("overrides") or {}).values():
        filled += fill_node(node, names, stats, templates, conv, extra_names, extra_stats)

    nodes = data["nodes"].values()
    total = len(data["nodes"])
    name_ok = sum(1 for n in nodes if (n.get("nZh") or "").strip())
    stat_ok = sum(
        1
        for n in nodes
        if n.get("sEn") and all((s or "").strip() for s in (n.get("sZh") or []))
    )
    stat_total = sum(1 for n in nodes if n.get("sEn"))

    tree_path.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    print(f"filled fields: {filled}")
    print(f"names: {name_ok}/{total} ({name_ok / total * 100:.1f}%)")
    print(f"stats fully translated: {stat_ok}/{stat_total} ({stat_ok / max(stat_total, 1) * 100:.1f}%)")


if __name__ == "__main__":
    main()

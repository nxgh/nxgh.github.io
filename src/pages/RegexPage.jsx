import { useMemo, useState } from "react";

const DEFAULTS = {
  item: 30,
  monster: 30,
  pack: 30,
  effect: 30,
  drop: 100,
  tier: 15,
};

const FIELDS = [
  { key: "item", label: "物品稀有度", hint: "品稀" },
  { key: "monster", label: "怪物稀有度", hint: "物稀" },
  { key: "pack", label: "怪物群规模", hint: "群规" },
  { key: "effect", label: "怪物效能", hint: "物效" },
  { key: "drop", label: "引路石掉落率", hint: "落几率" },
  { key: "tier", label: "引路石阶级", hint: "阶" },
];

function atLeastRegex(raw) {
  const value = Math.max(0, Math.min(999, Math.floor(Number(raw) || 0)));
  if (value <= 0) return "\\d+";

  const parts = [];
  if (value < 10) {
    parts.push(`[${value}-9]`);
    parts.push("[1-9].");
  } else if (value < 100) {
    const tens = Math.floor(value / 10);
    const ones = value % 10;
    if (ones === 0) {
      parts.push(`[${tens}-9].`);
    } else {
      parts.push(`${tens}[${ones}-9]`);
      if (tens + 1 <= 9) parts.push(`[${tens + 1}-9].`);
    }
  } else if (value < 1000) {
    if (value === 100) {
      parts.push("[1-9]..");
    } else {
      const hundreds = Math.floor(value / 100);
      const rest = value % 100;
      if (rest === 0) {
        parts.push(`[${hundreds}-9]..`);
      } else {
        const tens = Math.floor(rest / 10);
        const ones = rest % 10;
        parts.push(`${hundreds}${tens}[${ones}-9]`);
        if (tens + 1 <= 9) parts.push(`${hundreds}[${tens + 1}-9].`);
        if (hundreds + 1 <= 9) parts.push(`[${hundreds + 1}-9]..`);
      }
    }
  } else {
    return "\\d+";
  }

  if (value < 100) parts.push("\\d..");
  return [...new Set(parts)].join("|");
}

function fragment(key, value) {
  if (value === 30) return "[3-9].|\\d..";
  if (key === "drop" && value === 100) return "[1-9]..";
  return atLeastRegex(value);
}

function quote(value) {
  return `"${value}"`;
}

function CopyButton({ text, label = "复制" }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <button className={"regex-copy" + (copied ? " is-copied" : "")} type="button" onClick={copy}>
      {copied ? "已复制" : label}
    </button>
  );
}

function RegexRow({ label, hint, regex, highlight = false }) {
  return (
    <div className={"regex-row" + (highlight ? " is-highlight" : "")}>
      <div className="regex-row-head">
        <div>
          <span className="regex-row-label">{label}</span>
          {hint ? <span className="regex-row-hint">{hint}</span> : null}
        </div>
        <CopyButton text={regex} />
      </div>
      <code>{regex}</code>
    </div>
  );
}

export default function RegexPage() {
  const [values, setValues] = useState(DEFAULTS);

  const generated = useMemo(() => {
    const item = fragment("item", values.item);
    const monster = fragment("monster", values.monster);
    const pack = fragment("pack", values.pack);
    const effect = fragment("effect", values.effect);
    const drop = fragment("drop", values.drop);

    return {
      item: quote(`品稀.*(${item})%`),
      monster: quote(`物稀.*(${monster})%`),
      pack: quote(`群规.*(${pack})%`),
      effect: quote(`物效.*(${effect})%`),
      drop: quote(`落几率.*${drop}%`),
      any: quote(
        `品稀.*(${item})%|落几率.*${drop}%|物效.*(${effect})%|物稀.*(${monster})%|群规.*(${pack})%`,
      ),
      tier: quote(`${values.tier} 阶）`),
      corrupted: quote("已腐"),
    };
  }, [values]);

  const setValue = (key, raw) => {
    const max = key === "tier" ? 16 : 999;
    const value = Math.max(0, Math.min(max, Math.floor(Number(raw) || 0)));
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const allRegex = [
    "开荒·繁: " + "\\+\\d+..(大生)|動速|附加|增加.*%物理|技",
    "开荒·简: " + "\\+\\d+.*大生|动速|附加|增加.*%物理|技,",
    "物品稀有度: " + generated.item,
    "怪物稀有度: " + generated.monster,
    "怪物群规模: " + generated.pack,
    "怪物效能: " + generated.effect,
    "引路石掉落率: " + generated.drop,
    "任一: " + generated.any,
    "阶级: " + generated.tier,
    "腐化: " + generated.corrupted,
  ].join("\n");

  return (
    <main className="regex-page">
      <header className="regex-hero">
        <div>
          <p className="regex-kicker">POE2 · REGEX REFERENCE</p>
          <h1>正则速查</h1>
          <p className="regex-lead">
            基于 <code>REG.md</code> 整理。调整阈值后，引路石相关正则和「任一」组合会实时重算。
          </p>
          <div className="regex-meta">
            <span>3 个分类</span>
            <span>10 条正则</span>
            <span>6 个可调阈值</span>
          </div>
        </div>
        <div className="regex-hero-actions">
          <CopyButton text={allRegex} label="复制全部" />
          <button type="button" className="regex-reset" onClick={() => setValues(DEFAULTS)}>
            恢复默认
          </button>
        </div>
      </header>

      <div className="regex-grid">
      <section className="regex-card">
        <div className="regex-card-head">
          <div>
            <span className="regex-card-index">02</span>
            <h2>引路石</h2>
          </div>
          <span className="regex-card-note">阈值可调</span>
        </div>

        <div className="regex-fields">
          {FIELDS.map((field) => (
            <label className="regex-field" key={field.key}>
              <span>{field.label}</span>
              <div>
                <em>≥</em>
                <input
                  type="number"
                  min={0}
                  max={field.key === "tier" ? 16 : 999}
                  value={values[field.key]}
                  onChange={(event) => setValue(field.key, event.target.value)}
                />
              </div>
            </label>
          ))}
        </div>

        <div className="regex-list">
          <RegexRow label="物品稀有度" hint={`≥ ${values.item}`} regex={generated.item} />
          <RegexRow label="怪物稀有度" hint={`≥ ${values.monster}`} regex={generated.monster} />
          <RegexRow label="怪物群规模" hint={`≥ ${values.pack}`} regex={generated.pack} />
          <RegexRow label="怪物效能" hint={`≥ ${values.effect}`} regex={generated.effect} />
          <RegexRow label="引路石掉落率" hint={`≥ ${values.drop}`} regex={generated.drop} />
          <RegexRow label="任一" hint="组合正则" regex={generated.any} highlight />
          <RegexRow label="阶级" hint={`${values.tier} 阶`} regex={generated.tier} />
          <RegexRow label="腐化" hint="固定" regex={generated.corrupted} />
        </div>
      </section>
        <div className="regex-side">
      <section className="regex-card">
        <div className="regex-card-head">
          <div>
            <span className="regex-card-index">01</span>
            <h2>开荒</h2>
          </div>
          <span className="regex-card-note">静态正则</span>
        </div>
        <div className="regex-static-grid">
          <RegexRow
            label="繁中"
            hint="開荒"
            regex={'"\\+\\d+..(大生)|動速|附加|增加.*%物理|技"'}
          />
          <RegexRow
            label="简中"
            hint="开荒"
            regex={'"\\+\\d+.*大生|动速|附加|增加.*%物理|技,"'}
          />
        </div>
      </section>
      <section className="regex-card is-empty">
        <div className="regex-card-head">
          <div>
            <span className="regex-card-index">03</span>
            <h2>石板</h2>
          </div>
          <span className="regex-card-note">暂无规则</span>
        </div>
        <p className="regex-empty">REG.md 中该分类为空。</p>
      </section>
      <section className="regex-card regex-help-card">
        <div className="regex-card-head">
          <div>
            <span className="regex-card-index">04</span>
            <h2>字段说明</h2>
          </div>
          <span className="regex-card-note">快速理解</span>
        </div>
        <ul className="regex-help-list">
          <li><b>≥</b> 生成匹配该数值及以上的正则。</li>
          <li><b>任一</b> 用 <code>|</code> 合并 5 个引路石条件。</li>
          <li><b>.</b> 匹配任意字符，兼容 OCR 文本。</li>
          <li><b>复制全部</b> 包含开荒、引路石、阶级与腐化。</li>
        </ul>
      </section>
        </div>
      </div>
    </main>
  );
}

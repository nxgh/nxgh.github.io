import { chapterLabel, chapterMeta } from "../lib/story.js";

export default function ChapterTabs({ t, lang, chapters, activeKey, matchCounts, filtering, done, onSelect }) {
  const handleKeyDown = (event, index) => {
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const count = chapters.length;
    let nextIndex = index;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % count;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + count) % count;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = count - 1;
    const target = event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[nextIndex];
    if (target) target.focus();
    onSelect(chapters[nextIndex].chapter.key);
  };

  return (
    <div className="chapter-tabs">
      <div className="chapter-tabs-inner" role="tablist" aria-label={t("tabsAria")}>
        {chapters.map((entry, index) => {
          const chapter = entry.chapter;
          const meta = chapterMeta(chapter);
          const active = chapter.key === activeKey;
          const matches = matchCounts.get(chapter.key) || 0;
          return (
            <button
              key={chapter.key}
              id={"tab-" + chapter.key}
              className={"tab" + (active ? " is-active" : "") + (filtering && !matches ? " is-dim" : "")}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={"panel-" + chapter.key}
              tabIndex={active ? 0 : -1}
              data-key={chapter.key}
              onClick={() => onSelect(chapter.key)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span className="tab-line">
                <span className="tab-name">
                  {chapterLabel(chapter, lang)}
                  <em>{meta.roman}</em>
                </span>
                <span className="tab-meta">
                  <span className="tab-count">
                    {entry.count}/{entry.total}
                  </span>
                  {filtering ? (
                    <span className={"tab-hits" + (matches ? "" : " is-zero")}>{matches}</span>
                  ) : null}
                </span>
              </span>
              <span className="tab-bar" aria-hidden="true">
                <i style={{ width: entry.percent + "%" }} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

import NodeCard from "./NodeCard.jsx";
import { chapterLabel, chapterMeta, chapterStats, countDone, percentOf, placeName } from "../lib/story.js";

export default function ChapterSection({
  chapter,
  lang,
  t,
  query,
  doneIds,
  showSteps,
  matched,
  flashId,
  active,
  onToggleDone,
}) {
  const label = chapterLabel(chapter, lang);
  const meta = chapterMeta(chapter);
  const count = countDone(chapter, doneIds);
  const total = chapter.nodes.length;
  const percent = percentOf(count, total);
  const stats = chapterStats(chapter);
  const first = chapter.nodes[0];
  const last = chapter.nodes[total - 1];

  const metaItems = [];
  if (first && last) {
    metaItems.push(
      <span key="range">
        {placeName(first, lang)} <span className="arrow">→</span> {placeName(last, lang)}
      </span>
    );
  }
  metaItems.push(<span key="count">{t("nodesCount", { n: total })}</span>);
  if (stats.rewards) metaItems.push(<span key="rewards">{t("chapterRewards", { n: stats.rewards })}</span>);
  if (stats.seasons) metaItems.push(<span key="seasons">{t("chapterSeasons", { n: stats.seasons })}</span>);

  const metaParts = [];
  metaItems.forEach((item, index) => {
    if (index) {
      metaParts.push(
        <span key={"sep-" + index} className="sep">
          ·
        </span>
      );
    }
    metaParts.push(item);
  });

  return (
    <section
      className="chapter"
      id={chapter.key}
      data-key={chapter.key}
      role="tabpanel"
      aria-labelledby={"tab-" + chapter.key}
      hidden={!active}
    >
      <header className="chapter-head">
        <div className="chapter-mark" aria-hidden="true">
          <span>{meta.roman}</span>
        </div>
        <div className="chapter-title">
          <h2>
            {label}
            <em>{meta.en}</em>
          </h2>
          <p className="chapter-sub">
            <span className="chapter-meta">{metaParts}</span>
          </p>
        </div>
        <div className="chapter-meter">
          <span className="meter-label">
            {count} / {total}
          </span>
          <div className="meter" role="img" aria-label={t("completedOf", { done: count, total })}>
            <i style={{ width: percent + "%" }} />
          </div>
        </div>
      </header>
      <ol className="timeline" id={"timeline-" + chapter.key}>
        {matched.map((entry) => (
          <NodeCard
            key={entry.node.id}
            node={entry.node}
            order={entry.order}
            lang={lang}
            t={t}
            query={query}
            done={doneIds.has(entry.node.id)}
            showSteps={showSteps}
            flash={flashId === entry.node.id}
            onToggle={onToggleDone}
          />
        ))}
      </ol>
    </section>
  );
}

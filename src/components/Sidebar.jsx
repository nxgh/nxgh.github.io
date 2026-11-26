import { chapterLabel, placeName } from "../lib/story.js";
import { FILTERS } from "../lib/i18n.js";
import { PrintIcon, ResetIcon } from "./Icons.jsx";
import MapList from "./MapList.jsx";

export default function Sidebar({
  t,
  lang,
  done,
  next,
  chapter,
  filter,
  showSteps,
  onFilter,
  onShowSteps,
  onPrint,
  onReset,
  onJumpNext,
  onJumpNode,
}) {
  return (
    <aside className="side" aria-label={t("navTitle")}>
      <div className="side-progress">
        <div
          className="ring ring-sm"
          style={{ "--angle": done.percent * 3.6 + "deg" }}
          role="img"
          aria-label={t("completedOf", { done: done.count, total: done.total })}
        >
          <div className="ring-inner">
            <strong>{done.percent}%</strong>
            <span>{t("filterDone")}</span>
          </div>
        </div>
        <div className="side-copy">
          <p className="side-title">{t("railTitle")}</p>
          <p className="side-count">{t("completedOf", { done: done.count, total: done.total })}</p>
        </div>
      </div>

      {next ? (
        <button className="side-next" type="button" onClick={onJumpNext} title={t("nextJump", { map: placeName(next.node, lang) })}>
          <span className="side-next-label">{t("stateNext")}</span>
          <span className="side-next-map">{placeName(next.node, lang)}</span>
          <span className="side-next-meta">
            {chapterLabel(next.chapter, lang)} · {next.index}/{next.total}
          </span>
        </button>
      ) : (
        <div className="side-next is-complete">
          <span className="side-next-label">{t("nextCompleted")}</span>
          <span className="side-next-meta">{t("nextDoneHint")}</span>
        </div>
      )}

      <section className="side-section">
        <h3 className="rail-heading">{t("filtersTitle")}</h3>
        <div className="filter-grid" role="group" aria-label={t("filtersTitle")}>
          {FILTERS.map((item) => (
            <button
              key={item.key}
              className="chip"
              type="button"
              aria-pressed={filter === item.key}
              onClick={() => onFilter(item.key)}
            >
              {t(item.label)}
            </button>
          ))}
        </div>
      </section>

      <section className="side-maps">
        <div className="side-heading">
          <h3 className="rail-heading">{t("mapNavTitle")}</h3>
          <span className="side-meta">{t("mapsCount", { n: chapter.nodes.length })}</span>
        </div>
        <MapList
          t={t}
          lang={lang}
          chapter={chapter}
          doneIds={done.ids}
          nextId={next ? next.node.id : null}
          onJump={onJumpNode}
        />
      </section>

      <section className="side-section side-options">
        <label className="switch">
          <span>{t("showSteps")}</span>
          <input type="checkbox" checked={showSteps} onChange={(event) => onShowSteps(event.target.checked)} />
        </label>
        <div className="rail-actions">
          <button className="rail-btn" type="button" onClick={onPrint}>
            <PrintIcon />
            <span>{t("print")}</span>
          </button>
          <button className="rail-btn danger" type="button" onClick={onReset}>
            <ResetIcon />
            <span>{t("reset")}</span>
          </button>
        </div>
      </section>
    </aside>
  );
}

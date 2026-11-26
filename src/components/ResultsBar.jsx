import { FILTER_LABEL } from "../lib/i18n.js";

export default function ResultsBar({ t, count, query, filter, onClear }) {
  const filtering = Boolean(query.trim()) || filter !== "all";
  if (!filtering) return null;

  const parts = [];
  if (query.trim()) parts.push(t("resultsQuery", { q: query.trim() }));
  if (filter !== "all") parts.push(t("resultsFilter", { f: t(FILTER_LABEL[filter]) }));

  return (
    <div className="results-bar" aria-live="polite">
      <span className="results-text">
        {t("resultsCount", { n: count })}
        {parts.length ? " · " + parts.join(" · ") : ""}
      </span>
      <button className="link-btn" type="button" onClick={onClear}>
        {t("clearFilters")}
      </button>
    </div>
  );
}

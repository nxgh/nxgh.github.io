export default function EmptyState({ t, onClear }) {
  return (
    <div className="empty">
      <div className="empty-mark" aria-hidden="true">
        <span>✦</span>
      </div>
      <h3>{t("emptyTitle")}</h3>
      <p>{t("emptyHint")}</p>
      <button className="rail-btn" type="button" onClick={onClear}>
        {t("clearFilters")}
      </button>
    </div>
  );
}

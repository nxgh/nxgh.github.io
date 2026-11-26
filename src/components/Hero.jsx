export default function Hero({ t, counts }) {
  return (
    <section className="hero" aria-labelledby="heroTitle">
      <p className="hero-kicker">{t("heroKicker")}</p>
      <h1 id="heroTitle">
        <span>{t("heroTitleA")}</span>
        <em>{t("heroTitleB")}</em>
      </h1>
      <p className="hero-lead">{t("heroLead")}</p>
      <ul className="hero-stats">
        <li>
          <strong>{counts.nodes}</strong>
          <span>{t("statNodes")}</span>
        </li>
        <li>
          <strong>{counts.chapters}</strong>
          <span>{t("statChapters")}</span>
        </li>
        <li>
          <strong>{counts.seasons}</strong>
          <span>{t("statSeasons")}</span>
        </li>
        <li>
          <strong>{counts.rewards}</strong>
          <span>{t("statRewards")}</span>
        </li>
      </ul>
    </section>
  );
}

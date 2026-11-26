export default function SiteFooter({ t, counts }) {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p>
          <span>{t("footerSource")}</span>：<code>src/data/story.js</code>
          <span className="sep">·</span>
          <span>{t("footerUnofficial")}</span>
          <span className="sep">·</span>
          <span>{t("footerLocal")}</span>
        </p>
        <p>{t("footerCount", { chapters: counts.chapters, nodes: counts.nodes })}</p>
      </div>
    </footer>
  );
}

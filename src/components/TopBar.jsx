import { MoonIcon, SearchIcon, SunIcon } from "./Icons.jsx";

export default function TopBar({
  t,
  lang,
  theme,
  query,
  scrolled,
  searchRef,
  onQueryChange,
  onClearQuery,
  onLangChange,
  onThemeToggle,
  route,
  onNavigate,
}) {
  const themeLabel = t(theme === "dark" ? "themeToLight" : "themeToDark");

  return (
    <header className={"topbar" + (scrolled ? " is-scrolled" : "")} id="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#top">
          <span className="sigil" aria-hidden="true">
            <span>Ⅱ</span>
          </span>
          <span className="brand-copy">
            <span className="brand-kicker">{t("brandKicker")}</span>
            <span className="brand-title">{t("brandTitle")}</span>
          </span>
        </a>

        <nav className="view-nav" aria-label={t("navAria")}>
          <button
            type="button"
            className={"view-btn" + (route === "list" ? " is-active" : "")}
            aria-current={route === "list" ? "page" : undefined}
            onClick={() => onNavigate("list")}
          >
            {t("navList")}
          </button>
          <button
            type="button"
            className={"view-btn" + (route === "flow" ? " is-active" : "")}
            aria-current={route === "flow" ? "page" : undefined}
            onClick={() => onNavigate("flow")}
          >
            {t("navFlow")}
          </button>
          <button
            type="button"
            className={"view-btn" + (route === "tree" ? " is-active" : "")}
            aria-current={route === "tree" ? "page" : undefined}
            onClick={() => onNavigate("tree")}
          >
            {t("navTree")}
          </button>
          <button
            type="button"
            className={"view-btn" + (route === "regex" ? " is-active" : "")}
            aria-current={route === "regex" ? "page" : undefined}
            onClick={() => onNavigate("regex")}
          >
            {t("navRegex")}
          </button>
        </nav>

        <div className={"search" + (query ? " has-value" : "")} role="search">
          <SearchIcon />
          <input
            id="search"
            ref={searchRef}
            type="text"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchAria")}
            autoComplete="off"
            spellCheck="false"
          />
          <button
            className="search-clear"
            type="button"
            onClick={onClearQuery}
            aria-label={t("searchClear")}
            title={t("searchClear")}
          >
            ×
          </button>
          <kbd aria-hidden="true">/</kbd>
        </div>

        <div className="seg" role="group" aria-label={t("langAria")}>
          <button type="button" aria-pressed={lang === "CN"} onClick={() => onLangChange("CN")}>
            简
          </button>
          <button type="button" aria-pressed={lang === "TW"} onClick={() => onLangChange("TW")}>
            繁
          </button>
        </div>

        <button
          className="icon-btn"
          id="themeToggle"
          type="button"
          aria-label={themeLabel}
          title={themeLabel}
          onClick={onThemeToggle}
        >
          <MoonIcon />
          <SunIcon />
        </button>
      </div>
    </header>
  );
}

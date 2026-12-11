import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ChapterSection from "./components/ChapterSection.jsx";
import ChapterTabs from "./components/ChapterTabs.jsx";
import EmptyState from "./components/EmptyState.jsx";
import Hero from "./components/Hero.jsx";
import ResultsBar from "./components/ResultsBar.jsx";
import Sidebar from "./components/Sidebar.jsx";
import SiteFooter from "./components/SiteFooter.jsx";
import TopBar from "./components/TopBar.jsx";
import ToTop from "./components/ToTop.jsx";
import FlowPage from "./pages/FlowPage.jsx";
import RegexPage from "./pages/RegexPage.jsx";
import TreePage from "./pages/TreePage.jsx";
import { translate } from "./lib/i18n.js";
import {
  chapters,
  countDone,
  findNextNode,
  hasReward,
  hasSeason,
  nodeIndex,
  nodeMatches,
  percentOf,
  totalNodes,
} from "./lib/story.js";
import { loadProgress, loadSettings, saveProgress, saveSettings } from "./lib/storage.js";

function initialTheme() {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

function readRoute() {
  const hash = String(window.location.hash || "");
  if (hash.indexOf("#/flow") === 0) return "flow";
  if (hash.indexOf("#/passive-skill-tree") === 0 || hash.indexOf("#/tree") === 0) return "tree";
  if (hash.indexOf("#/regex") === 0) return "regex";
  return "list";
}

export default function App() {
  const initial = useMemo(loadSettings, []);
  const [lang, setLang] = useState(initial.lang === "TW" ? "TW" : "CN");
  const [theme, setTheme] = useState(initialTheme);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [showSteps, setShowSteps] = useState(initial.showSteps !== false);
  const [doneIds, setDoneIds] = useState(() => new Set(loadProgress()));
  const [activeTab, setActiveTab] = useState(chapters[0] ? chapters[0].key : null);
  const [route, setRoute] = useState(readRoute);
  const [scrolled, setScrolled] = useState(false);
  const [toTopVisible, setToTopVisible] = useState(false);
  const [flashId, setFlashId] = useState(null);
  const [pendingFocus, setPendingFocus] = useState(null);

  const searchRef = useRef(null);
  const flashTimer = useRef(0);
  const rafRef = useRef(0);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  const counts = useMemo(() => {
    let seasons = 0;
    let rewards = 0;
    chapters.forEach((chapter) => {
      chapter.nodes.forEach((node) => {
        if (hasSeason(node)) seasons += 1;
        if (hasReward(node)) rewards += 1;
      });
    });
    return { nodes: totalNodes, chapters: chapters.length, seasons, rewards };
  }, []);

  const progress = useMemo(() => {
    const chapterProgress = chapters.map((chapter) => {
      const count = countDone(chapter, doneIds);
      return {
        chapter,
        count,
        total: chapter.nodes.length,
        percent: percentOf(count, chapter.nodes.length),
      };
    });
    const count = chapterProgress.reduce((sum, entry) => sum + entry.count, 0);
    return {
      ids: doneIds,
      count,
      total: totalNodes,
      percent: percentOf(count, totalNodes),
      chapters: chapterProgress,
    };
  }, [doneIds]);

  const next = useMemo(() => findNextNode(doneIds), [doneIds]);

  const filtering = Boolean(query.trim()) || filter !== "all";

  const matchedByChapter = useMemo(() => {
    const map = new Map();
    chapters.forEach((chapter) => {
      const matched = [];
      chapter.nodes.forEach((node, position) => {
        if (nodeMatches(node, { query, filter, done: doneIds, lang })) {
          matched.push({ node, order: position + 1 });
        }
      });
      map.set(chapter.key, matched);
    });
    return map;
  }, [query, filter, doneIds, lang]);

  const matchCounts = useMemo(() => {
    const map = new Map();
    matchedByChapter.forEach((list, key) => map.set(key, list.length));
    return map;
  }, [matchedByChapter]);

  const totalMatches = useMemo(
    () => Array.from(matchCounts.values()).reduce((sum, value) => sum + value, 0),
    [matchCounts]
  );

  const activeChapter = chapters.find((chapter) => chapter.key === activeTab) || chapters[0];
  const activeMatched = activeChapter ? matchedByChapter.get(activeChapter.key) || [] : [];

  useEffect(() => {
    const onHashChange = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [route]);

  const navigate = useCallback((target) => {
    window.location.hash = target === "flow"
      ? "#/flow"
      : target === "tree"
        ? "#/passive-skill-tree"
        : target === "regex"
          ? "#/regex"
          : "#/list";
  }, []);

  /* ---------- 持久化 ---------- */
  useEffect(() => {
    saveSettings({ lang, theme, showSteps });
  }, [lang, theme, showSteps]);

  useEffect(() => {
    saveProgress(doneIds);
  }, [doneIds]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#08090b" : "#f3ecdf");
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang === "TW" ? "zh-Hant" : "zh-CN";
    document.title = translate(lang, "brandTitle");
  }, [lang]);

  /* ---------- 定位 ---------- */
  const focusNode = useCallback((id) => {
    const element = document.getElementById(id);
    if (!element) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    setFlashId(id);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlashId(null), 1900);
    const check = element.querySelector(".check");
    if (check) {
      try {
        check.focus({ preventScroll: true });
      } catch (error) {
        check.focus();
      }
    }
  }, []);

  useEffect(() => {
    if (!pendingFocus) return;
    const id = pendingFocus;
    setPendingFocus(null);
    window.requestAnimationFrame(() => focusNode(id));
  }, [pendingFocus, focusNode]);

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const clearFilters = useCallback(() => {
    setQuery("");
    setFilter("all");
  }, []);

  const selectTab = useCallback((key) => {
    setActiveTab((prev) => (prev === key ? prev : key));
    window.requestAnimationFrame(() => {
      const main = document.getElementById("main");
      if (!main) return;
      const top = main.getBoundingClientRect().top + window.scrollY - 136;
      if (window.scrollY > top + 20) window.scrollTo({ top: Math.max(top, 0), behavior: "smooth" });
    });
  }, []);

  const jumpToNode = useCallback(
    (id) => {
      const info = nodeIndex.get(id);
      if (!info) return;
      const inCurrentList = (matchedByChapter.get(info.chapter.key) || []).some((entry) => entry.node.id === id);
      if (filtering && !inCurrentList) clearFilters();
      setActiveTab(info.chapter.key);
      setPendingFocus(id);
    },
    [filtering, matchedByChapter, clearFilters]
  );

  const jumpNext = useCallback(() => {
    if (!next) return;
    if (filtering) clearFilters();
    setActiveTab(next.chapter.key);
    setPendingFocus(next.node.id);
  }, [next, filtering, clearFilters]);

  const toggleDone = useCallback((id) => {
    setDoneIds((prev) => {
      const updated = new Set(prev);
      if (updated.has(id)) updated.delete(id);
      else updated.add(id);
      return updated;
    });
  }, []);

  const resetProgress = useCallback(() => {
    if (!doneIds.size) return;
    if (!window.confirm(t("resetConfirm"))) return;
    setDoneIds(new Set());
  }, [doneIds.size, t]);

  const clearQuery = useCallback(() => {
    setQuery("");
    const input = searchRef.current;
    if (input) input.focus();
  }, []);

  const changeQuery = useCallback(
    (value) => {
      setQuery(value);
      if (route === "flow" && value.trim()) navigate("list");
    },
    [route, navigate]
  );

  /* 筛选后当前章节没有结果时，自动切到第一个有结果的章节 */
  useEffect(() => {
    if (!filtering) return;
    if ((matchedByChapter.get(activeTab) || []).length) return;
    const target = chapters.find((chapter) => (matchedByChapter.get(chapter.key) || []).length);
    if (target) setActiveTab(target.key);
  }, [filtering, matchedByChapter, activeTab]);

  /* ---------- 滚动与快捷键 ---------- */
  useEffect(() => {
    const onScroll = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        const y = window.scrollY || document.documentElement.scrollTop || 0;
        setScrolled(y > 6);
        setToTopVisible(y > 700);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : "";
      const typing =
        tag === "input" || tag === "textarea" || tag === "select" || (event.target && event.target.isContentEditable);

      if (event.key === "/" && !typing) {
        event.preventDefault();
        if (searchRef.current) {
          searchRef.current.focus();
          searchRef.current.select();
        }
        return;
      }

      if (
        (event.key === "n" || event.key === "N") &&
        route === "list" &&
        !typing &&
        !event.repeat &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        event.preventDefault();
        jumpNext();
        return;
      }

      if (event.key === "Escape" && document.activeElement === searchRef.current) {
        if (query) setQuery("");
        else searchRef.current.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [jumpNext, query, route]);

  /* ---------- 分享链接定位 ---------- */
  useEffect(() => {
    const handleHash = () => {
      const raw = String(window.location.hash || "").slice(1);
      if (!raw) return;
      let id = raw;
      try {
        id = decodeURIComponent(raw);
      } catch (error) {
        id = raw;
      }
      const info = nodeIndex.get(id);
      if (!info) return;
      setRoute("list");
      setActiveTab(info.chapter.key);
      setPendingFocus(id);
    };
    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        {t("skipToContent")}
      </a>

      {route !== "tree" ? (
      <TopBar
        t={t}
        lang={lang}
        theme={theme}
        query={query}
        scrolled={scrolled}
        searchRef={searchRef}
        onQueryChange={changeQuery}
        onClearQuery={clearQuery}
        onLangChange={setLang}
        onThemeToggle={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
        route={route}
        onNavigate={navigate}
        />
      ) : null}

      {route === "tree" ? (
        <TreePage />
      ) : route === "regex" ? (
        <RegexPage />
      ) : route === "flow" ? (
        <FlowPage
          t={t}
          lang={lang}
          doneIds={doneIds}
          next={next}
          initialChapterKey={activeTab}
          onToggleDone={toggleDone}
          onOpenInList={(id) => {
            window.location.hash = "#" + id;
          }}
        />
      ) : (
        <>
          <Hero t={t} counts={counts} />

          <ChapterTabs
            t={t}
            lang={lang}
            chapters={progress.chapters}
            activeKey={activeTab}
            matchCounts={matchCounts}
            filtering={filtering}
            done={progress}
            onSelect={selectTab}
          />

          <div className="layout">
            <Sidebar
              t={t}
              lang={lang}
              done={progress}
              next={next}
              chapter={activeChapter}
              filter={filter}
              showSteps={showSteps}
              onFilter={setFilter}
              onShowSteps={setShowSteps}
              onPrint={() => window.print()}
              onReset={resetProgress}
              onJumpNext={jumpNext}
              onJumpNode={jumpToNode}
            />

            <main className="main" id="main">
              <ResultsBar t={t} count={activeMatched.length} query={query} filter={filter} onClear={clearFilters} />
              {filtering && activeMatched.length === 0 && totalMatches === 0 ? (
                <EmptyState t={t} onClear={clearFilters} />
              ) : null}
              <div id="chapters">
                {chapters.map((chapter) => (
                  <ChapterSection
                    key={chapter.key}
                    chapter={chapter}
                    lang={lang}
                    t={t}
                    query={query}
                    doneIds={doneIds}
                    showSteps={showSteps}
                    matched={matchedByChapter.get(chapter.key) || []}
                    flashId={flashId}
                    active={chapter.key === activeTab}
                    onToggleDone={toggleDone}
                  />
                ))}
              </div>
            </main>
          </div>

          <SiteFooter t={t} counts={counts} />
          <ToTop visible={toTopVisible} t={t} onTop={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
        </>
      )}
    </>
  );
}

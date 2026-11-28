import { useEffect, useMemo, useRef, useState } from "react";
import { CheckIcon } from "../components/Icons.jsx";
import VideoBlock from "../components/VideoBlock.jsx";
import { VIDEO_ENABLED } from "../lib/video.js";
import {
  chapters,
  chapterLabel,
  chapterMeta,
  countDone,
  getRewards,
  hasSeason,
  parseSteps,
  percentOf,
  placeCN,
  placeName,
  placeTW,
  rawText,
  rewardKind,
} from "../lib/story.js";

const NODE_W = 172;
const NODE_H = 50;
const GAP_X = 34;
const GAP_Y = 42;
const STAGE_PAD = 28;

function useElementWidth(ref) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const update = () => setWidth(element.clientWidth);
    update();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(update);
      observer.observe(element);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [ref]);

  return width;
}

function buildLayout(count, width) {
  const usable = Math.max(width - STAGE_PAD * 2, NODE_W);
  const cols = Math.max(1, Math.min(4, Math.floor((usable + GAP_X) / (NODE_W + GAP_X))));
  const rows = Math.max(1, Math.ceil(count / cols));
  const stageW = cols * NODE_W + (cols - 1) * GAP_X;
  const stageH = rows * NODE_H + (rows - 1) * GAP_Y;
  const positions = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / cols);
    const offset = index % cols;
    const col = row % 2 === 0 ? offset : cols - 1 - offset;
    return { x: col * (NODE_W + GAP_X), y: row * (NODE_H + GAP_Y) };
  });
  return { positions, stageW, stageH, cols, rows };
}

function edgePath(from, to) {
  const sameRow = Math.abs(from.y - to.y) < 1;
  if (sameRow) {
    if (to.x > from.x) return `M ${from.x + NODE_W} ${from.y + NODE_H / 2} H ${to.x - 7}`;
    return `M ${from.x} ${from.y + NODE_H / 2} H ${to.x + NODE_W + 7}`;
  }
  return `M ${from.x + NODE_W / 2} ${from.y + NODE_H} V ${to.y - 7}`;
}

function FlowDetail({ t, lang, entry, done, onToggle, onOpenList, onPrev, onNext, hasPrev, hasNext }) {
  if (!entry) {
    return (
      <aside className="flow-detail is-empty">
        <div className="flow-empty" aria-hidden="true">
          <span>✦</span>
        </div>
        <h2>{t("flowEmptyTitle")}</h2>
        <p>{t("flowEmptyHint")}</p>
      </aside>
    );
  }

  const { node, chapter, index } = entry;
  const name = placeName(node, lang);
  const alt = lang === "TW" ? placeCN(node) : placeTW(node);
  const summary = rawText(node, "summary", lang);
  const steps = parseSteps(node, lang);
  const rewards = getRewards(node, lang);
  const season = hasSeason(node) ? rawText(node, "season", lang) : "";

  return (
    <aside className="flow-detail" aria-live="polite">
      <header className="flow-detail-head">
        <p className="flow-detail-kicker">
          {chapterLabel(chapter, lang)} · {t("flowStation", { n: index })}
        </p>
        <h2>
          {name}
          {alt && alt !== name ? <span>{alt}</span> : null}
        </h2>
        <div className="flow-detail-badges">
          {rewards.map((reward) => (
            <span className={"badge kind-" + rewardKind(reward)} key={reward}>
              {reward}
            </span>
          ))}
          {season ? <span className="badge kind-season">{t("season")}</span> : null}
        </div>
      </header>

      <div className="flow-detail-body">
        <VideoBlock key={node.id} node={node} t={t} label={name} initialOpen />
        {summary ? <p className="flow-summary">{summary}</p> : null}
        {steps.length ? (
          <section className="flow-steps">
            <h3>{t("flowSteps")}</h3>
            <ol>
              {steps.map((step, position) => (
                <li key={position}>
                  <span className="flow-step-idx" aria-hidden="true">
                    {position + 1}
                  </span>
                  <p>
                    {step.optional ? <span className="tag-opt">{t("optional")}</span> : null}
                    {step.head ? <strong>{step.head}</strong> : null}
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
        {season ? (
          <section className="flow-season">
            <h3>{t("season")}</h3>
            <p>{season}</p>
          </section>
        ) : null}
      </div>

      <footer className="flow-detail-foot">
        <button
          className={"flow-done-btn" + (done ? " is-done" : "")}
          type="button"
          aria-pressed={done}
          onClick={() => onToggle(node.id)}
        >
          {done ? t("unmarkDone") : t("markDone")}
        </button>
        <button className="flow-link-btn" type="button" onClick={() => onOpenList(node.id)}>
          {t("flowOpenList")}
        </button>
        <div className="flow-detail-nav">
          <button type="button" onClick={onPrev} disabled={!hasPrev}>
            ← {t("flowPrev")}
          </button>
          <button type="button" onClick={onNext} disabled={!hasNext}>
            {t("stateNext")} →
          </button>
        </div>
      </footer>
    </aside>
  );
}

export default function FlowPage({ t, lang, doneIds, next, initialChapterKey, onToggleDone, onOpenInList }) {
  const fallbackKey = initialChapterKey || chapters[0].key;
  const initialChapter = chapters.find((chapter) => chapter.key === fallbackKey) || chapters[0];
  const [chapterKey, setChapterKey] = useState(initialChapter.key);
  const [selectedId, setSelectedId] = useState(() => {
    const target = initialChapter.nodes.find((node) => !doneIds.has(node.id)) || initialChapter.nodes[0];
    return target ? target.id : null;
  });
  const canvasRef = useRef(null);
  const width = useElementWidth(canvasRef);

  const chapter = chapters.find((item) => item.key === chapterKey) || chapters[0];
  const layout = useMemo(() => buildLayout(chapter.nodes.length, width), [chapter.nodes.length, width]);

  const flat = useMemo(
    () =>
      chapters.flatMap((item) =>
        item.nodes.map((node, index) => ({ node, chapter: item, index: index + 1 }))
      ),
    []
  );

  const selectedEntry = useMemo(
    () => flat.find((entry) => entry.node.id === selectedId) || null,
    [flat, selectedId]
  );
  const position = selectedId ? flat.findIndex((entry) => entry.node.id === selectedId) : -1;
  const prevEntry = position > 0 ? flat[position - 1] : null;
  const nextEntry = position >= 0 && position < flat.length - 1 ? flat[position + 1] : null;

  const edges = useMemo(() => {
    const list = [];
    const { positions } = layout;
    for (let index = 0; index < positions.length - 1; index += 1) {
      list.push({
        key: chapter.nodes[index].id,
        d: edgePath(positions[index], positions[index + 1]),
        done: doneIds.has(chapter.nodes[index].id),
      });
    }
    return list;
  }, [layout, chapter, doneIds]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.scrollTop = 0;
      canvas.scrollLeft = 0;
    }
  }, [chapterKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedId) return;
    const target = canvas.querySelector('[data-node-id="' + selectedId + '"]');
    if (!target) return;
    const canvasRect = canvas.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    if (targetRect.top < canvasRect.top + 12) canvas.scrollTop += targetRect.top - canvasRect.top - 60;
    else if (targetRect.bottom > canvasRect.bottom - 12) canvas.scrollTop += targetRect.bottom - canvasRect.bottom + 60;
    if (targetRect.left < canvasRect.left + 12) canvas.scrollLeft += targetRect.left - canvasRect.left - 40;
    else if (targetRect.right > canvasRect.right - 12) canvas.scrollLeft += targetRect.right - canvasRect.right + 40;
  }, [selectedId, chapterKey, layout.stageH, layout.stageW]);

  const selectChapter = (key) => {
    const targetChapter = chapters.find((item) => item.key === key);
    if (!targetChapter) return;
    setChapterKey(key);
    const target = targetChapter.nodes.find((node) => !doneIds.has(node.id)) || targetChapter.nodes[0];
    setSelectedId(target ? target.id : null);
  };

  const goToEntry = (entry) => {
    if (!entry) return;
    if (entry.chapter.key !== chapterKey) setChapterKey(entry.chapter.key);
    setSelectedId(entry.node.id);
  };

  return (
    <main className="flow-page" id="main">
      <header className="flow-head">
        <div className="flow-head-copy">
          <p className="flow-kicker">{t("flowKicker")}</p>
          <h1>{t("flowTitle")}</h1>
          <p className="flow-hint">{t(VIDEO_ENABLED ? "flowHint" : "flowHintNoVideo")}</p>
        </div>
        <div className="flow-chapters" role="tablist" aria-label={t("tabsAria")}>
          {chapters.map((item) => {
            const count = countDone(item, doneIds);
            const percent = percentOf(count, item.nodes.length);
            const active = item.key === chapterKey;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                data-key={item.key}
                className={"flow-chip" + (active ? " is-active" : "")}
                onClick={() => selectChapter(item.key)}
              >
                <span className="flow-chip-name">
                  {chapterLabel(item, lang)}
                  <em>{chapterMeta(item).roman}</em>
                </span>
                <span className="flow-chip-count">
                  {count}/{item.nodes.length}
                </span>
                <span className="flow-chip-bar" aria-hidden="true">
                  <i style={{ width: percent + "%" }} />
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="flow-body">
        <section className="flow-canvas-wrap" aria-label={chapterLabel(chapter, lang)}>
          <div className="flow-canvas" ref={canvasRef}>
            {width > 0 ? (
              <div className="flow-stage" style={{ width: layout.stageW, height: layout.stageH }}>
                <svg
                  className="flow-edges"
                  width={layout.stageW}
                  height={layout.stageH}
                  aria-hidden="true"
                  focusable="false"
                >
                  <defs>
                    <marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                      <path className="flow-marker" d="M 0 0 L 10 5 L 0 10 z" />
                    </marker>
                    <marker
                      id="flow-arrow-done"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto"
                    >
                      <path className="flow-marker is-done" d="M 0 0 L 10 5 L 0 10 z" />
                    </marker>
                  </defs>
                  {edges.map((edge) => (
                    <path
                      key={edge.key}
                      className={"flow-edge" + (edge.done ? " is-done" : "")}
                      d={edge.d}
                      markerEnd={"url(#" + (edge.done ? "flow-arrow-done" : "flow-arrow") + ")"}
                    />
                  ))}
                </svg>

                {chapter.nodes.map((node, index) => {
                  const point = layout.positions[index];
                  const done = doneIds.has(node.id);
                  const isNext = next ? next.node.id === node.id : false;
                  const selected = node.id === selectedId;
                  const name = placeName(node, lang);
                  return (
                    <button
                      key={node.id}
                      type="button"
                      data-node-id={node.id}
                      className={
                        "flow-node" +
                        (done ? " is-done" : "") +
                        (isNext ? " is-next" : "") +
                        (selected ? " is-selected" : "")
                      }
                      style={{ left: point.x, top: point.y, width: NODE_W, height: NODE_H }}
                      onClick={() => setSelectedId(node.id)}
                      aria-pressed={selected}
                      aria-label={index + 1 + ". " + name}
                      title={index + 1 + ". " + name}
                    >
                      <span className="flow-node-idx" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="flow-node-name">{name}</span>
                      {hasSeason(node) ? <i className="flow-node-season" aria-hidden="true" /> : null}
                      {done ? <CheckIcon /> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="flow-legend">
            <span>
              <i className="flow-dot is-done" aria-hidden="true" />
              {t("stateDone")}
            </span>
            <span>
              <i className="flow-dot is-next" aria-hidden="true" />
              {t("stateNext")}
            </span>
            <span>
              <i className="flow-dot" aria-hidden="true" />
              {t("stateTodo")}
            </span>
            <span>
              <i className="flow-diamond" aria-hidden="true" />
              {t("season")}
            </span>
            <span className="flow-legend-spacer" />
            <span className="flow-legend-count">
              {chapterLabel(chapter, lang)} · {countDone(chapter, doneIds)}/{chapter.nodes.length}
            </span>
          </div>
        </section>

        <FlowDetail
          t={t}
          lang={lang}
          entry={selectedEntry}
          done={selectedEntry ? doneIds.has(selectedEntry.node.id) : false}
          onToggle={onToggleDone}
          onOpenList={onOpenInList}
          onPrev={() => goToEntry(prevEntry)}
          onNext={() => goToEntry(nextEntry)}
          hasPrev={Boolean(prevEntry)}
          hasNext={Boolean(nextEntry)}
        />
      </div>
    </main>
  );
}

import Highlight from "./Highlight.jsx";
import VideoBlock from "./VideoBlock.jsx";
import { CheckIcon } from "./Icons.jsx";
import {
  getRewards,
  hasSeason,
  parseSteps,
  placeCN,
  placeName,
  placeTW,
  rawText,
  rewardKind,
} from "../lib/story.js";

export default function NodeCard({ node, order, lang, t, query, done, showSteps, flash, onToggle }) {
  const map = placeName(node, lang);
  const alt = lang === "TW" ? placeCN(node) : placeTW(node);
  const showAlt = alt && alt !== map;
  const summary = rawText(node, "summary", lang);
  const steps = showSteps ? parseSteps(node, lang) : [];
  const seasonNode = hasSeason(node);
  const season = seasonNode ? rawText(node, "season", lang) : "";
  const rewards = getRewards(node, lang);
  const index = String(order).padStart(2, "0");
  const action = t(done ? "unmarkDone" : "markDone");

  return (
    <li
      className={"node" + (done ? " is-done" : "") + (flash ? " is-flash" : "")}
      id={node.id}
      data-id={node.id}
      style={{ "--i": Math.min(order, 14) }}
    >
      <div className="node-marker">
        <button
          className="check"
          type="button"
          aria-pressed={done}
          aria-label={map + " · " + action}
          title={action}
          onClick={() => onToggle(node.id)}
        >
          <CheckIcon />
        </button>
      </div>
      <article className="card">
        <header className="card-head">
          <span className="num" aria-hidden="true">
            {index}
          </span>
          <h3 className="map">
            <Highlight text={map} query={query} />
          </h3>
          {showAlt ? (
            <span className="map-alt">
              <Highlight text={alt} query={query} />
            </span>
          ) : null}
          <div className="badges">
            {rewards.map((reward) => (
              <span className={"badge kind-" + rewardKind(reward)} key={reward}>
                <Highlight text={reward} query={query} />
              </span>
            ))}
            {seasonNode ? <span className="badge kind-season">{t("season")}</span> : null}
          </div>
        </header>
        {summary ? (
          <p className="summary">
            <Highlight text={summary} query={query} />
          </p>
        ) : null}
        <VideoBlock node={node} t={t} label={map} />
        {steps.length ? (
          <ol className="steps">
            {steps.map((step, position) => (
              <li key={position}>
                <span className="step-idx" aria-hidden="true">
                  {position + 1}
                </span>
                <p>
                  {step.optional ? <span className="tag-opt">{t("optional")}</span> : null}
                  {step.head ? (
                    <span className="step-key">
                      <Highlight text={step.head} query={query} />
                    </span>
                  ) : null}
                  <Highlight text={step.body} query={query} />
                </p>
              </li>
            ))}
          </ol>
        ) : null}
        {season ? (
          <div className="season">
            <span className="tag">{t("season")}</span>
            <p>
              <Highlight text={season} query={query} />
            </p>
          </div>
        ) : null}
      </article>
    </li>
  );
}

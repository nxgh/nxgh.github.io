import { CheckIcon } from "./Icons.jsx";
import { hasSeason, placeName } from "../lib/story.js";

export default function MapList({ t, lang, chapter, doneIds, nextId, onJump }) {
  return (
    <nav className="map-list" aria-label={t("mapNavTitle")}>
      <ol>
        {chapter.nodes.map((node, index) => {
          const name = placeName(node, lang);
          const done = doneIds.has(node.id);
          const isNext = node.id === nextId;
          const state = done ? " is-done" : isNext ? " is-next" : "";
          const stateLabel = done ? t("stateDone") : isNext ? t("stateNext") : t("stateTodo");
          return (
            <li key={node.id}>
              <button
                type="button"
                className={"map-row" + state}
                onClick={() => onJump(node.id)}
                title={name + " · " + stateLabel}
                aria-label={name + " · " + stateLabel}
              >
                <span className="map-idx" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="map-name">{name}</span>
                {hasSeason(node) ? <i className="map-season" aria-hidden="true" /> : null}
                {done ? <CheckIcon /> : null}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

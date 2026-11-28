import { useState } from "react";
import { videoInfo } from "../lib/video.js";

/* 节点对应的实机片段。默认收起，点开才挂 <video>，避免一次加载几十个播放器。 */
export default function VideoBlock({ node, t, label, initialOpen = false }) {
  const [open, setOpen] = useState(initialOpen);
  const [failed, setFailed] = useState(false);
  const info = videoInfo(node);
  if (!info) return null;

  const range = info.from && info.to ? t("videoRange", { from: info.from, to: info.to }) : "";

  return (
    <div className={"video-block" + (open ? " is-open" : "")}>
      <button
        type="button"
        className="video-toggle"
        aria-expanded={open}
        title={t("videoHint")}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="video-icon" aria-hidden="true">
          {open ? "−" : "▶"}
        </span>
        <span className="video-label">{open ? t("videoClose") : t("videoOpen")}</span>
        <span className="video-range">{range}</span>
      </button>
      {open && failed ? <p className="video-missing">{t("videoMissing")}</p> : null}
      {open && !failed ? (
        <div className="video-frame">
          <video
            src={info.src}
            controls
            playsInline
            preload="metadata"
            aria-label={(label || "") + " " + t("videoOpen")}
            onError={() => setFailed(true)}
          />
        </div>
      ) : null}
    </div>
  );
}

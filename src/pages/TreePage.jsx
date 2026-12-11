import { useEffect, useMemo, useRef, useState } from "react";
import template from "../tree/template.html?raw";
import plannerCss from "../tree/planner.css?raw";
import plannerRuntime from "../tree/planner.js?raw";
import exportPatch from "../tree/poe2db-export.js?raw";
import treeData from "../tree/data/tree-data.json";
import idMap from "../tree/data/poe2db-id-map.json";
import frameUrl from "../tree/assets/frame.webp?url";
import skillsUrl from "../tree/assets/skills.webp?url";
import skillsDisabledUrl from "../tree/assets/skills-disabled.webp?url";
import groupBgUrl from "../tree/assets/group-background.webp?url";

const SHARE_ROUTE = "#/passive-skill-tree/";
const safeScript = (value) => String(value).replace(/<\/script/gi, "<\\/script");

function readSharePayload() {
  const hash = String(window.location.hash || "");
  let payload = "";
  if (hash.startsWith(SHARE_ROUTE)) payload = hash.slice(SHARE_ROUTE.length);
  else if (hash.startsWith("#/tree/")) payload = hash.slice("#/tree/".length);
  return payload;
}

export default function TreePage() {
  const iframeRef = useRef(null);
  const [sharePayload, setSharePayload] = useState(readSharePayload);
  const [blobUrl, setBlobUrl] = useState("");

  useEffect(() => {
    const onHashChange = () => setSharePayload(readSharePayload());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data;
      if (!data || data.type !== "poe2-build-url" || !data.payload) return;
      const next = `${SHARE_ROUTE}${data.payload}`;
      if (window.location.hash !== next) {
        window.history.replaceState(null, "", next);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const html = useMemo(() => {
    const absolute = (url) => new URL(url, window.location.href).href;
    const inlineData = [
      `window.__TREE_DATA__=${safeScript(JSON.stringify(treeData))};`,
      `window.__SPRITE_DATA_URIS__=${safeScript(JSON.stringify({
        frame: absolute(frameUrl),
        skills: absolute(skillsUrl),
        skillsDisabled: absolute(skillsDisabledUrl),
        groupBg: absolute(groupBgUrl),
      }))};`,
      `window.__POE2DB_ID_MAP__=${safeScript(JSON.stringify(idMap))};`,
      `window.__INITIAL_BUILD_PAYLOAD__=${safeScript(JSON.stringify(sharePayload))};`,
    ].join("\n");

    return template
      .replace("/*__INLINE_CSS__*/", () => plannerCss)
      .replace("/*__INLINE_DATA__*/", () => inlineData)
      .replace("/*__INLINE_JS__*/", () => safeScript(plannerRuntime))
      .replace("</body>", () => `<script>${safeScript(exportPatch)}</script>\n</body>`);
  }, [sharePayload]);

  useEffect(() => {
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [html]);

  if (!blobUrl) return <div className="tree-loading">正在加载天赋树…</div>;

  return (
    <iframe
      key={blobUrl}
      ref={iframeRef}
      className="tree-iframe"
      src={blobUrl}
      title="PoE2 天赋树规划器"
    />
  );
}

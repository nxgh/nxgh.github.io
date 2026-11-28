/* 实机录像映射。
   节点上的 video 是 split/ 里的片段文件名，形如 03_韧木森林_00-26_00-36.mp4，
   末尾两段时间就是该片段在原视频里的起止位置。
   片段默认从站点根目录的 videos/ 提供；部署到别处时用 VITE_VIDEO_BASE 覆盖。
   不想带视频的构建（片段约 290 MB，不入库）设 VITE_VIDEO_ENABLED=0，整块界面会消失。 */

const ENV = (typeof import.meta !== "undefined" && import.meta.env) || {};
const RAW_BASE = ENV.VITE_VIDEO_BASE || "videos/";

export const VIDEO_BASE = RAW_BASE.endsWith("/") ? RAW_BASE : RAW_BASE + "/";

export const VIDEO_ENABLED = String(ENV.VITE_VIDEO_ENABLED == null ? "1" : ENV.VITE_VIDEO_ENABLED) !== "0";

const RANGE = /_(\d{2})-(\d{2})_(\d{2})-(\d{2})\.mp4$/;

export function videoInfo(node) {
  if (!VIDEO_ENABLED) return null;
  const file = node && node.video;
  if (!file) return null;
  const match = RANGE.exec(file);
  return {
    file,
    src: VIDEO_BASE + file,
    from: match ? match[1] + ":" + match[2] : "",
    to: match ? match[3] + ":" + match[4] : "",
  };
}

export function hasVideo(node) {
  return VIDEO_ENABLED && Boolean(node && node.video);
}

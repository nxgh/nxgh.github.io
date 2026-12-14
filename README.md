# 流放之路 2 · 剧情流程

按章节整理 POE2 主线流程，支持地图节点、奖励、赛季内容、详细步骤、简繁切换、搜索筛选与本地进度。

在线访问：<https://nxgh.github.io/poe2-story/>（原根路径 <https://nxgh.github.io/> 仍保留）

## 技术栈

- Vite 7 + React 19
- 纯静态构建，无后端
- 进度、语言、主题、章节折叠保存在 `localStorage`

## 数据

剧情数据位于 [`src/data/story.js`](src/data/story.js)。

```js
export const PLACES = {
  简体地名: "繁體地名",
};

export const CHAPTERS = [
  {
    key: "act1",
    label: "第一章",
    nodes: [
      { id, place, video, reward, summary, steps, season },
    ],
  },
];
```

- `PLACES`：地名简繁字典。键为简体名，只收录简繁不同的地名；同名地名直接回退到简体。
- `place`：节点所在地的简体名；简繁不同时通过 `PLACES` 查表。
- `id`：稳定节点标识，用于进度记录。
- `video`：该地图对应的实机片段文件名，取自 `split/`，如 `03_韧木森林_00-26_00-36.mp4`；文件名末尾两段时间即片段在原视频中的位置。没有录像的节点省略该字段。
- `reward`、`summary`、`steps`、`season`：奖励、简述、详细步骤与赛季内容。
- 正文中的 `{地名}` 会在渲染时按当前语言替换。
- 同一字段简繁一致时存字符串；不一致时存 `{ cn, tw }`。
- 章节标签保留在数据中，界面文案集中在 `src/lib/i18n.js`。

节点顺序按《花意POE2》全流程录像的实走顺序排列：第二章把 叛徒小径 → 丝克玛试炼 → 哈拉尼之门（护送）放在 莫丹矿场 之后，第四章走 君锋镇 → 亲眷岛 → 熔火院落 → … → 亡者之境 → 落锚湾 → 旅途终点。

当前数据：5 章、92 个节点、87 条地名映射，其中 66 个节点挂了实机片段。

### 实机片段

片段文件放在 `public/videos/`，页面里按 `videos/<文件名>` 访问，可用环境变量 `VITE_VIDEO_BASE` 指到 CDN 或其他目录：

```bash
VITE_VIDEO_BASE="https://cdn.example.com/poe2/" npm run build
```

`public/videos/` 与 `split/` 都不入库，部署时需要自行上传片段。

需要不带视频的版本时设 `VITE_VIDEO_ENABLED=0`，播放器入口与相关文案整块消失，节点数据里的 `video` 字段保留不动：

```bash
VITE_VIDEO_ENABLED=0 npm run build
```

GitHub Pages 就是用这个开关构建的（见 `.github/workflows/deploy.yml`），线上只有文字与流程图。

## 开发

```bash
npm install
npm run dev
npm run build
npm run preview
```

## 部署

推送到 `main` 后，GitHub Actions 会执行 `npm ci && npm run build`，并把 `dist` 发布到 `gh-pages` 分支。GitHub Pages 来源为 `gh-pages` 根目录。

```text
main     源码
gh-pages 构建产物（自动生成）
```

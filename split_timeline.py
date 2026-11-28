#!/usr/bin/env python3
"""按 时间轴.md 用 FFmpeg 把 花意POE2.mp4 拆成逐区域的片段。

时间轴.md 的结构是「区域名 → 时间戳」，一个区域块占据
[上一个时间戳, 本块时间戳]。首块从 0 开始；没有区域名的时间戳
（如 06:07，第二章结束的过场）并入上一段；最后一个时间戳之后
的内容单独成一段「番外」。

用法：
    python3 split_timeline.py             # 生成 split/ 下的片段与清单
    python3 split_timeline.py --dry-run   # 只打印分段，不编码
"""
import json
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

SRC = "花意POE2.mp4"
TIMELINE = "时间轴.md"
OUTDIR = "split"
TS_RE = re.compile(r"^(\d{1,2})\s*[:：]\s*(\d{2})$")

# 重编码以保证帧级精确切点（源视频关键帧间隔 5s，-c copy 会切偏）。
VENC = ["-c:v", "libx264", "-preset", "slow", "-crf", "22",
        "-maxrate", "2400k", "-bufsize", "4800k", "-pix_fmt", "yuv420p"]
AENC = ["-c:a", "aac", "-b:a", "160k", "-ar", "44100"]
WORKERS = 4


def parse_timeline(path):
    """返回 [(names, ts)]，ts 为名字块结束的秒数。"""
    blocks, names = [], []
    for raw in open(path, encoding="utf-8"):
        line = raw.strip()
        if not line:
            continue
        m = TS_RE.match(line)
        if m:
            blocks.append((names, int(m.group(1)) * 60 + int(m.group(2))))
            names = []
        else:
            names.append(line)
    if names:
        blocks.append((names, None))
    return blocks


def build_segments(path, total):
    segs, prev = [], 0.0
    for names, ts in parse_timeline(path):
        end = float(ts) if ts is not None else total
        segs.append({"names": names, "start": prev, "end": end})
        prev = end

    merged = []
    for s in segs:
        if not s["names"] and merged:
            merged[-1]["end"] = s["end"]
        else:
            merged.append(dict(s))
    segs = merged

    if prev < total - 1:
        segs.append({"names": ["番外_时间轴未收录"], "start": prev, "end": total})

    for i, s in enumerate(segs, 1):
        s["index"] = i
        s["label"] = "+".join(s["names"]) or "未命名"
        s["dur"] = s["end"] - s["start"]
        s["file"] = os.path.join(
            OUTDIR, f"{i:02d}_{s['label']}_{mmss(s['start'])}_{mmss(s['end'])}.mp4")
    return segs


def probe_duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", path],
        capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def mmss(sec):
    sec = int(round(sec))
    return f"{sec // 60:02d}-{sec % 60:02d}"


def hhmmss(sec):
    sec = int(round(sec))
    return f"{sec // 3600:02d}:{sec % 3600 // 60:02d}:{sec % 60:02d}"


def encode(s):
    cmd = ["ffmpeg", "-hide_banner", "-v", "error", "-nostdin",
           "-ss", f"{s['start']:.3f}", "-i", SRC,
           "-t", f"{s['dur']:.3f}", "-map", "0:v:0", "-map", "0:a:0",
           *VENC, *AENC, "-movflags", "+faststart",
           "-metadata", f"title={s['index']:02d} {s['label']} "
                        f"({hhmmss(s['start'])}-{hhmmss(s['end'])})",
           "-metadata", f"comment=split from {SRC} by {TIMELINE}",
           "-y", s["file"]]
    r = subprocess.run(cmd, capture_output=True, text=True)
    return s, ("" if r.returncode == 0 else f"FAILED: {r.stderr.strip()}")


def write_manifest(segs, total):
    with open(os.path.join(OUTDIR, "清单.md"), "w", encoding="utf-8") as f:
        f.write("| # | 区域 | 起始 | 结束 | 时长 | 文件 |\n")
        f.write("|---|------|------|------|------|------|\n")
        for s in segs:
            f.write(f"| {s['index']:02d} | {s['label']} | {hhmmss(s['start'])} | "
                    f"{hhmmss(s['end'])} | {s['dur']:.1f}s | "
                    f"{os.path.basename(s['file'])} |\n")
        f.write(f"\n合计 {len(segs)} 段，覆盖 {hhmmss(0)}–{hhmmss(total)}"
                f"（{total:.1f}s）。\n\n")
        f.write("""## 拆分说明

- 时间轴.md 里每条时间戳是**所在区域块的终点**：`区域名 → 时间戳`，
  该区域占 `[上一条时间戳, 本条时间戳]`。首块从 00:00 起算。
  按此规则，00:11 = 克里费尔营地开始、00:26 = 韧木森林开始，与视频里
  0:12.2「克里费尔营地」、0:27.2「阿莉格混的小屋」的进入提示一致。
- 时间轴.md 第 47 行写成全角冒号 `04：48`，按 04:48 处理。
- 06:07 那条只有时间、没有区域名（内容是第二章结束的过场），已并入上一段
  `无畏战车+无畏战车先锋`，因此该段到 06:07 结束。
- 11:44 之后是主线跑通后的番外（天赋点、试炼、传奇物品），时间轴未收录，
  单独切成一段。
- 源视频关键帧间隔 5 秒，`-c copy` 会把切点吸附到关键帧、最多偏 5 秒，
  所以这里统一重编码：`libx264 -preset slow -crf 22 -maxrate 2400k`，
  音频 `aac 160k`，切点与时间轴逐秒吻合。
- 每段开头保留了进入区域时的过场和区域名提示。
""")

    with open(os.path.join(OUTDIR, "清单.csv"), "w", encoding="utf-8-sig") as f:
        f.write("序号,区域,开始秒,结束秒,时长秒,文件\n")
        for s in segs:
            f.write(f"{s['index']},{s['label']},{s['start']:.2f},{s['end']:.2f},"
                    f"{s['dur']:.2f},{os.path.basename(s['file'])}\n")

    with open(os.path.join(OUTDIR, "清单.json"), "w", encoding="utf-8") as f:
        json.dump([{k: s[k] for k in ("index", "label", "start", "end", "dur", "file")}
                   for s in segs], f, ensure_ascii=False, indent=2)


def main():
    dry = "--dry-run" in sys.argv
    total = probe_duration(SRC)
    segs = build_segments(TIMELINE, total)

    if dry:
        for s in segs:
            print(f"{s['index']:02d} {hhmmss(s['start'])}-{hhmmss(s['end'])} "
                  f"{s['dur']:6.1f}s  {s['label']}")
        print(f"\n共 {len(segs)} 段，源时长 {total:.2f}s")
        return 0

    os.makedirs(OUTDIR, exist_ok=True)
    results = []
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for s, err in pool.map(encode, segs):
            results.append((s, err))
            print(f"[{s['index']:02d}/{len(segs)}] {os.path.basename(s['file'])}"
                  f"  {err or 'ok'}", flush=True)

    bad = []
    for s, err in results:
        if err:
            bad.append((s, err))
            continue
        d = probe_duration(s["file"])
        if abs(d - s["dur"]) > 0.2:
            bad.append((s, f"duration {d:.2f} != {s['dur']:.2f}"))

    write_manifest(segs, total)
    print(f"\n完成 {len(segs)} 段，异常 {len(bad)} 段")
    for s, err in bad:
        print("  !", os.path.basename(s["file"]), err)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())

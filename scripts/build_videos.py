#!/usr/bin/env python3
"""Build one animated teaching video (interactive simulation) per module.

    python3 scripts/build_videos.py

Inputs
  scripts/video_template.html   shared player (controls, captions, drawing helpers)
  scripts/video_scenes/vNN.js   the scene for module NN: defines `const SCENE = {...}`
  notes/content.py              the module's Big Idea (shown in the header)
Output
  docs/videos/Video_NN.html     linked from the README Video column
  docs/videos/Module_NN_video.html  redirect stubs for the old links
"""
import html, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "notes"))
from content import NOTES  # noqa: E402

OUT = os.path.join(ROOT, "docs", "videos")
SCENES = os.path.join(ROOT, "scripts", "video_scenes")
os.makedirs(OUT, exist_ok=True)
TEMPLATE = open(os.path.join(ROOT, "scripts", "video_template.html"), encoding="utf-8").read()


def plain(s):
    """Strip the small amount of LaTeX used in the notes."""
    s = re.sub(r"\\(textbf|emph|textit)\{([^}]*)\}", r"\2", s)
    s = s.replace("``", "\u201c").replace("''", "\u201d").replace("$", "").replace("\\", "")
    return s


def sample_data():
    """The course's own sample trajectory and checkpoints (figs/*.csv) as compact JSON for Video 21."""
    import csv, json
    tr = list(csv.DictReader(open(os.path.join(ROOT, "figs", "sample_trajectory.csv"))))
    cp = list(csv.DictReader(open(os.path.join(ROOT, "figs", "sample_checkpoints.csv"))))
    s_out = [float(r["station_m"]) for r in tr if r["gnss_status"] == "OUTAGE"]
    lo, hi = min(s_out) - 50, max(s_out) + 50  # checkpoints in and next to the underpass
    T = [[round(float(r["station_m"]), 1), round(float(r["easting_m"]), 3), round(float(r["northing_m"]), 3),
          float(r["sd_horiz_cm"]), float(r["sd_vert_cm"]), int(r["gnss_status"] == "OUTAGE")] for r in tr]
    C = [[r["id"], float(r["station_m"]), float(r["easting_m"]), float(r["northing_m"]), float(r["dZ_cm"]),
          float(r["dE_cm"]), float(r["dN_cm"]), int(lo <= float(r["station_m"]) <= hi)] for r in cp]
    return json.dumps(T, separators=(",", ":")), json.dumps(C, separators=(",", ":"))


built = 0
for n, note in enumerate(NOTES, start=1):
    path = os.path.join(SCENES, f"v{n:02d}.js")
    if not os.path.exists(path):
        print(f"missing scene for module {n}: {path}")
        continue
    scene = open(path, encoding="utf-8").read()
    if "__TRAJ__" in scene:
        scene = scene.replace("__TRAJ__", sample_data()[0]).replace("__CPS__", sample_data()[1])
    title = plain(note["title"])
    page = (TEMPLATE.replace("__SCENE__", scene)
            .replace("__TITLE__", html.escape(f"Video {n}: {title}"))
            .replace("__MTITLE__", html.escape(title))
            .replace("__BIG__", html.escape(plain(note["bigidea"])))
            .replace("__N__", str(n)))
    with open(os.path.join(OUT, f"Video_{n:02d}.html"), "w", encoding="utf-8") as f:
        f.write(page)
    with open(os.path.join(OUT, f"Module_{n:02d}_video.html"), "w", encoding="utf-8") as f:
        f.write(f'<!DOCTYPE html><meta charset="utf-8"><title>Moved</title>'
                f'<meta http-equiv="refresh" content="0; url=Video_{n:02d}.html">'
                f'<p>This video moved to <a href="Video_{n:02d}.html">Video {n}</a>.</p>')
    built += 1
print(f"built {built} videos in {OUT}")

# syntax-check each page's script with node, if available
import shutil, subprocess, tempfile
if shutil.which("node"):
    bad = 0
    for n in range(1, len(NOTES) + 1):
        f = os.path.join(OUT, f"Video_{n:02d}.html")
        if not os.path.exists(f):
            continue
        js = re.search(r"<script>(.*)</script>", open(f, encoding="utf-8").read(), re.S).group(1)
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tf:
            tf.write(js)
        r = subprocess.run(["node", "--check", tf.name], capture_output=True, text=True)
        os.unlink(tf.name)
        if r.returncode:
            bad += 1
            print(f"Video {n}: SYNTAX ERROR\n{r.stderr.strip()[:400]}")
    print("syntax check:", "all OK" if not bad else f"{bad} page(s) failed")

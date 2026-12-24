"""Cloud renderer for the "In this world..." stories (modal.com, free monthly credit).

Mission Control POSTs a written story to `start`. `make` records the sound, splits the picture between
several machines (`draw`), joins the pieces and sends the finished video back to Mission Control.

Deploy from this folder:   modal deploy modal_app.py
Needs a Modal secret called "brainclips" with RENDER_SECRET (the same value as on Render).
"""
import hmac
import json
import os
import pathlib
import subprocess
import tempfile

import modal

HERE = pathlib.Path(__file__).parent
PIECES = 20  # machines drawing at once
VERSION = 2  # Mission Control only sends NFL videos, explainers and the ready-made ones to version 2 or newer
MODELS = (
    "const tf=require('@huggingface/transformers');tf.env.cacheDir='/deps/models';"
    "require('kokoro-js').KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'cpu'})"
    ".then(()=>tf.pipeline('automatic-speech-recognition','onnx-community/whisper-base.en_timestamped',{dtype:'q8'}))"
    ".then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})"
)

image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("curl", "ca-certificates", "gnupg", "xz-utils", "fonts-liberation", "fonts-dejavu-core")
    .run_commands(
        "curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs",
        "curl -fsSL -o /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb"
        " && apt-get install -y /tmp/chrome.deb && rm /tmp/chrome.deb",
    )
    .env({"SKITS_DEPS": "/deps", "ONNXRUNTIME_NODE_INSTALL_CUDA": "skip", "CHROME_PATH": "/usr/bin/google-chrome"})
    .add_local_file(HERE / "package.json", "/deps/package.json", copy=True)
    .run_commands(
        "cd /deps && npm install --omit=dev --no-audit --no-fund",
        "mkdir -p /deps/fonts && curl -fsSL -o /deps/fonts/Anton-Regular.ttf https://github.com/google/fonts/raw/main/ofl/anton/Anton-Regular.ttf"
        " && curl -fsSL -o /deps/fonts/Montserrat.ttf 'https://github.com/google/fonts/raw/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf'",
        f'cd /deps && node -e "{MODELS}"',
    )
    .add_local_dir(HERE, "/src", ignore=["node_modules", "**/*.mp4", "stories/**", "*.py"])
)
app = modal.App("brainclips-stories", image=image)
secret = modal.Secret.from_name("brainclips")


def node(*args):
    r = subprocess.run(["node", "/src/cloud.js", *map(str, args)], capture_output=True, text=True)
    print(r.stdout[-3000:], r.stderr[-3000:])
    if r.returncode:
        raise RuntimeError((r.stderr or r.stdout).strip().splitlines()[0][:250] if (r.stderr or r.stdout).strip() else "step failed")
    return r.stdout


def tell(callback, what, body):
    import urllib.request

    req = urllib.request.Request(
        f"{callback}/{what}", json.dumps(body).encode(), {"Content-Type": "application/json", "x-render-secret": os.environ["RENDER_SECRET"]}
    )
    try:
        urllib.request.urlopen(req, timeout=90).read()
    except Exception as e:  # progress is a nicety; never let it stop the video
        print("could not report", what, e)


@app.function(cpu=4, memory=6144, timeout=2700, max_containers=PIECES, retries=1, secrets=[secret])
def draw(job):
    tl, a, b = job
    with tempfile.TemporaryDirectory() as d:
        pathlib.Path(d, "tl.json").write_text(tl)
        node("part", d, a, b, f"{d}/p.mp4")
        return pathlib.Path(d, "p.mp4").read_bytes()


@app.function(cpu=4, memory=6144, timeout=3000, max_containers=3, secrets=[secret])
def make(story, callback):
    try:
        with tempfile.TemporaryDirectory() as d:
            tell(callback, "progress", {"progress": 25, "msg": "Recording the voices…"})
            pathlib.Path(d, "story.json").write_text(json.dumps(story))
            out = node("sound", f"{d}/story.json", d).split()
            frames, duration = int(out[out.index("FRAMES") + 1]), out[out.index("DURATION") + 1]
            tl = pathlib.Path(d, "tl.json").read_text()
            size = -(-frames // PIECES)
            jobs = [(tl, i, min(frames, i + size)) for i in range(0, frames, size)]
            tell(callback, "progress", {"progress": 35, "msg": "Animating…"})
            files = []
            for i, data in enumerate(draw.map(jobs)):
                f = pathlib.Path(d, f"p{i:02d}.mp4")
                f.write_bytes(data)
                files.append(f)
                tell(callback, "progress", {"progress": 35 + round(60 * (i + 1) / len(jobs)), "msg": f"Animating… {round(100 * (i + 1) / len(jobs))}%"})
            node("finish", d, callback, duration, *files)
    except Exception as e:
        tell(callback, "fail", {"error": f"The animation failed: {e}"})
        raise


@app.function(image=modal.Image.debian_slim(python_version="3.12").pip_install("fastapi[standard]"), secrets=[secret], max_containers=1)
@modal.fastapi_endpoint(method="POST")
def start(item: dict):
    from fastapi import HTTPException

    if not hmac.compare_digest(str(item.get("secret", "")), os.environ["RENDER_SECRET"]):
        raise HTTPException(status_code=401, detail="bad secret")
    if item.get("ping"):
        return {"ok": True, "version": VERSION}
    callback = str(item.get("callback", ""))
    if not callback.startswith("https://") or not isinstance(item.get("story"), dict):
        raise HTTPException(status_code=400, detail="bad job")
    make.spawn(item["story"], callback)
    return {"ok": True}

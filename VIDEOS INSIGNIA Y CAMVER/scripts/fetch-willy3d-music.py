"""
Busca y descarga música instrumental alegre estilo película animada (marimba / cuerdas livianas / whimsical)
desde la biblioteca gratuita de Mixkit (Mixkit Stock Music Free License), analiza su duración/energía/espectro
y prepara el bed musical masterizado con ducking listo para el video 3D de Willy.
"""
import json
import re
import subprocess
import sys
import urllib.request
import wave
from pathlib import Path

import numpy as np

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(line_buffering=True)

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "assets" / "willy3d"
CAND_DIR = OUT_DIR / "music_candidates"
CAND_DIR.mkdir(parents=True, exist_ok=True)

FFMPEG = str(
    ROOT
    / "node_modules"
    / "@remotion"
    / "compositor-win32-x64-msvc"
    / "ffmpeg.exe"
)

PAGES = [
    "https://mixkit.co/free-stock-music/mallets/",
    "https://mixkit.co/free-stock-music/whimsical/",
    "https://mixkit.co/free-stock-music/playful/",
    "https://mixkit.co/free-stock-music/cheerful/",
]


def fetch_html(url: str) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def parse_tracks(html: str, source_url: str) -> list[dict]:
    tracks = []
    # Mixkit embeds data-audio-player-preview-url-value="https://assets.mixkit.co/music/..." near item titles
    cards = html.split("item-grid-card")
    for card in cards[1:]:
        mp3_match = re.search(r"https://assets\.mixkit\.co/music/[^\"'<>\\s]+\.mp3", card)
        if not mp3_match:
            continue
        url = mp3_match.group(0)
        title_m = re.search(r'class="item-grid-card__title[^"]*"[^>]*>\s*([^<]+?)\s*<', card)
        desc_m = re.search(r'class="item-grid-card__description[^"]*"[^>]*>\s*([^<]+?)\s*<', card)
        title = title_m.group(1).strip() if title_m else Path(url).stem
        desc = desc_m.group(1).strip() if desc_m else ""
        tags = re.findall(r'class="item-grid-card__tag[^"]*"[^>]*>\s*([^<]+?)\s*<', card)
        tracks.append(
            {
                "title": title,
                "desc": desc,
                "tags": [t.strip() for t in tags],
                "url": url,
                "page": source_url,
            }
        )
    if not tracks:
        for url in sorted(set(re.findall(r"https://assets\.mixkit\.co/music/[^\"'<>\\s]+\.mp3", html))):
            tracks.append({"title": Path(url).stem, "desc": "", "tags": [], "url": url, "page": source_url})
    return tracks


def score_track(t: dict) -> int:
    blob = (t["title"] + " " + t["desc"] + " " + " ".join(t["tags"]) + " " + t["page"]).lower()
    score = 0
    for kw, w in [
        ("marimba", 8),
        ("mallets", 7),
        ("strings", 6),
        ("pizzicato", 8),
        ("whimsical", 6),
        ("playful", 5),
        ("cheerful", 5),
        ("happy", 4),
        ("ukulele", 4),
        ("acoustic", 3),
        ("warm", 4),
        ("sunny", 4),
        ("magic", 4),
        ("story", 4),
        ("kids", 3),
        ("cartoon", 4),
        ("cinematic", 3),
    ]:
        if kw in blob:
            score += w
    for neg in ["rock", "metal", "hip hop", "trap", "edm", "dubstep", "dark", "sad", "horror", "epic war", "techno"]:
        if neg in blob:
            score -= 10
    return score


def analyze_mp3(path: Path) -> dict:
    wav_tmp = path.with_suffix(".tmp.wav")
    subprocess.run(
        [FFMPEG, "-y", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "44100", "-c:a", "pcm_s16le", str(wav_tmp)],
        check=True,
    )
    with wave.open(str(wav_tmp), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    wav_tmp.unlink(missing_ok=True)
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    dur = len(x) / 44100.0
    # Analyze first 22s
    seg = x[: min(len(x), 44100 * 22)]
    rms_db = 20.0 * np.log10(float(np.sqrt(np.mean(seg * seg))) + 1e-6)
    spec = np.abs(np.fft.rfft(seg[: min(len(seg), 44100 * 10)]))
    freqs = np.fft.rfftfreq(min(len(seg), 44100 * 10), 1.0 / 44100.0)
    warm_ratio = float(np.sum(spec[(freqs >= 200) & (freqs <= 2500)]) / (np.sum(spec) + 1e-6))
    return {"duration": round(dur, 2), "rms_db": round(rms_db, 1), "warm_ratio": round(warm_ratio, 3)}


def main() -> None:
    seen = set()
    all_tracks = []
    for url in PAGES:
        try:
            html = fetch_html(url)
            found = parse_tracks(html, url)
            print(f"[PAGE] {url} -> {len(found)} tracks", flush=True)
            for t in found:
                if t["url"] not in seen:
                    seen.add(t["url"])
                    t["score"] = score_track(t)
                    all_tracks.append(t)
        except Exception as exc:
            print(f"[PAGE ERR] {url}: {exc}", flush=True)

    all_tracks.sort(key=lambda x: x["score"], reverse=True)
    print(f"\nTop 10 candidate tracks ({len(all_tracks)} total):", flush=True)
    for i, t in enumerate(all_tracks[:10], 1):
        print(f"  {i}. [score={t['score']}] {t['title']} | {t['desc']} | {t['url']}", flush=True)

    # Download top 3 candidates and inspect
    downloaded = []
    for i, t in enumerate(all_tracks[:3], 1):
        slug = re.sub(r"[^a-z0-9]+", "-", t["title"].lower()).strip("-")[:40] or f"track-{i}"
        dst = CAND_DIR / f"{i:02d}-{slug}.mp3"
        try:
            req = urllib.request.Request(t["url"], headers={"User-Agent": "Mozilla/5.0"})
            data = urllib.request.urlopen(req, timeout=25).read()
            dst.write_bytes(data)
            stats = analyze_mp3(dst)
            t["file"] = str(dst)
            t["stats"] = stats
            downloaded.append(t)
            print(f"  [DL] {dst.name}: {len(data)//1024} KB | {stats}", flush=True)
        except Exception as exc:
            print(f"  [DL ERR] {t['url']}: {exc}", flush=True)

    (CAND_DIR / "manifest.json").write_text(json.dumps(downloaded, indent=2, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()

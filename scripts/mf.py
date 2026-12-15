#!/usr/bin/env python3
"""motion-forge CLI: one entry point for every deterministic step. Python 3.9+, standard library only.

  mf.py doctor [--fix]                         check the toolchain, print install commands (or run them)
  mf.py new <dir> --topic "..." [--style id] [--goal leads] [--duration 30] [--borrow style:effect,...]
  mf.py styles list | show <id> | pick <dir|--topic ...> | validate [id] | new <id> [--from id] | promote <id>
  mf.py effects list [--kind k] | show <id>
  mf.py vary <dir> [--seed N]                  variation plan for this film (effects, knobs, beat options)
  mf.py voice <dir> [--provider auto|elevenlabs-mcp|elevenlabs-api|piper|edge|file] [--in take.mp3]
  mf.py words <dir>                            word timings aligned to script.txt (faster-whisper)
  mf.py assets search <query> [--kind image|video|model|hdri|sfx|gif] [--source ...]
  mf.py assets fetch <dir> <url> --name slot [--license ... --credit ...]
  mf.py cutout <in.png> <out.png>             background removal (rembg)
  mf.py frames <clip.mp4> <outdir> [--fps 30] video -> jpg sequence for MF.sequence()
  mf.py sfx <dir>                              synthesize the house SFX kit (ffmpeg, no downloads)
  mf.py mix <dir> [--cues plan/cues.json]      voice + SFX -> audio/mix.wav at -14 LUFS
  mf.py render <dir> [--preview] [--from s --to s] [--frames 0,45]
  mf.py check <dir> [film.mp4]                 specs, loudness, freezes, contact sheet -> out/<film>.check.json
  mf.py record <dir>                           log the delivered film in the history (variety memory)
"""
import time
import argparse, datetime, shlex, hashlib, json, os, platform, random, re, shutil, subprocess, sys, urllib.parse, urllib.request
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
HOME = Path(os.environ.get("MOTION_FORGE_HOME", Path.home() / ".motion-forge"))
ENGINE = SKILL / "engine"
UA = "motion-forge/1.0 (open-source video skill; https://github.com/)"  # Poly Haven and Wikimedia require a descriptive User-Agent

# ---------------------------------------------------------------- helpers
def die(msg, code=1):
    print(f"ERROR: {msg}", file=sys.stderr); sys.exit(code)

def load(p, default=None):
    p = Path(p)
    if not p.exists():
        if default is not None: return default
        die(f"missing {p}")
    return json.loads(p.read_text(encoding="utf-8"))

def save(p, data):
    p = Path(p); p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"); return p

def run(cmd, **kw):
    r = subprocess.run(cmd, text=True, capture_output=True, **kw)
    if r.returncode: die(f"{Path(cmd[0]).name} failed:\n{(r.stderr or r.stdout).strip()[-1500:]}")
    return r.stdout

def have(exe): return shutil.which(exe) is not None

def config():
    """user config ~/.motion-forge/config.json over the skill defaults"""
    cfg = load(SKILL / "config.default.json")
    user = load(HOME / "config.json", {})
    for k, v in user.items():
        cfg[k] = {**cfg.get(k, {}), **v} if isinstance(v, dict) and isinstance(cfg.get(k), dict) else v
    return cfg

def words_of(text):
    return re.findall(r"[\wё]+", text.lower().replace("ё", "е"))

def stem(w): return w[:5]

# ---------------------------------------------------------------- styles & effects registry
def style_dirs(project=None):
    dirs = [SKILL / "styles", HOME / "styles"] + [Path(d).expanduser() for d in config().get("styles_dirs", [])]
    if project: dirs.append(Path(project) / "styles")
    return [d for d in dirs if d.is_dir()]

def styles(project=None):
    reg = {}
    for d in style_dirs(project):
        for f in sorted(p for p in d.glob("*/style.json") if not p.parent.name.startswith("_")):
            s = load(f); s["_dir"] = str(f.parent); s["_origin"] = "builtin" if d == SKILL / "styles" else str(d)
            reg[s["id"]] = s  # later dirs override earlier ones
    return reg

def _nk(x): return re.sub(r"[^\w]+", " ", str(x).lower().replace("ё", "е")).strip()

def resolve_style(name, project=None):
    """style id from an id, Russian/English name or alias ("Чертёж", "blueprint", "чертеж"); None if unknown"""
    reg, k = styles(project), _nk(name)
    for sid, s in reg.items():
        if k in {_nk(sid), _nk(s.get("name", "")), _nk(s.get("en", ""))} | {_nk(x) for x in s.get("aliases", [])}: return sid
    return None

def style_in_text(text, project=None):
    """style named in free text: "... в стиле Чертёж", "style: Glass Lab" -> id"""
    t = _nk(text)
    for m in re.finditer(r"(?:в стиле|стиль|style)\s+(.+)", t):
        words = m.group(1).split()
        for n in range(min(4, len(words)), 0, -1):
            sid = resolve_style(" ".join(words[:n]), project)
            if sid: return sid
    return None

def get_style(sid, project=None):
    reg = styles(project); sid = resolve_style(sid, project) or sid
    if sid not in reg: die(f"unknown style '{sid}'. Known: " + ", ".join(f"{k} ({v.get('en', '')} / {v.get('name', '')})" for k, v in sorted(reg.items())))
    return reg[sid]

def parse_front(md):
    m = re.match(r"---\n(.*?)\n---\n?(.*)", md, re.S)
    if not m: return {}, md
    meta = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1); v = v.strip()
            try: meta[k.strip()] = json.loads(v)
            except ValueError: meta[k.strip()] = v
    return meta, m.group(2)

def effects():
    reg = {}
    for d in [SKILL / "effects", HOME / "effects"]:
        for f in sorted(d.glob("*.md")) if d.is_dir() else []:
            meta, body = parse_front(f.read_text(encoding="utf-8"))
            if "id" in meta:
                meta["_file"] = str(f); meta["_module"] = meta.get("module")
                reg[meta["id"]] = meta
    return reg

REQUIRED = ["id", "name", "version", "summary", "best_for", "energy", "needs", "format", "look", "structure", "effects", "variation", "sound"]

def validate_style(s, fx):
    errs = [f"missing field '{k}'" for k in REQUIRED if k not in s]
    if errs: return errs
    d = Path(s["_dir"])
    if not (d / "style.md").exists(): errs.append("style.md (the guide) is missing")
    if not re.fullmatch(r"[a-z0-9-]+", s["id"]): errs.append("id: lowercase latin, digits, dashes")
    if d.name != s["id"]: errs.append(f"folder name '{d.name}' must equal id")
    if not s.get("en"): errs.append("en: give the style a short English name people can call it by")
    taken = {}
    for sid, o in styles().items():
        if sid != s["id"]: taken.update({_nk(x): sid for x in [sid, o.get("name", ""), o.get("en", "")] + o.get("aliases", [])})
    for x in [s.get("name", ""), s.get("en", "")] + s.get("aliases", []):
        if _nk(x) in taken: errs.append(f"name/alias '{x}' is already used by style '{taken[_nk(x)]}'")
    e = s["effects"]
    for k in ("signature", "pool"):
        for x in e.get(k, []):
            if x not in fx: errs.append(f"effects.{k}: unknown effect '{x}' (add effects/{x}.md or fix the id)")
    if len(e.get("signature", [])) < e.get("min_signature", 3): errs.append("effects.signature shorter than min_signature")
    if not s["structure"] or any("role" not in b for b in s["structure"]): errs.append("structure: list of beats with 'role'")
    for b in s["structure"]:
        if len(b.get("options", [])) < 2: errs.append(f"structure '{b.get('role')}': give >= 2 options (variety)")
    if not s.get("variation", {}).get("knobs"): errs.append("variation.knobs: give at least 3 ranges (variety)")
    if not (0 <= s["energy"] <= 1): errs.append("energy must be 0..1")
    return errs

def cmd_styles(a):
    if a.action == "list":
        for sid, s in sorted(styles(a.project).items()):
            print(f"{sid:18} {s.get('en', ''):18} {s['name']:24} {s.get('status','stable'):7} energy {s['energy']:.1f}  [{s['_origin']}]\n"
                  f"{'':18} aliases: {', '.join(s.get('aliases', [])) or '-'}\n{'':18} {s['summary']}")
    elif a.action == "show":
        s = get_style(a.id, a.project); print(json.dumps({k: v for k, v in s.items() if not k.startswith('_')}, ensure_ascii=False, indent=1))
        print(f"\nGuide: {Path(s['_dir']) / 'style.md'}")
    elif a.action == "validate":
        fx, bad = effects(), 0
        if a.id: a.id = resolve_style(a.id, a.project) or die(f"unknown style '{a.id}'")
        for sid, s in sorted(styles(a.project).items()):
            if a.id and sid != a.id: continue
            errs = validate_style(s, fx); bad += bool(errs)
            print(f"{'OK ' if not errs else 'BAD'} {sid}" + "".join(f"\n    - {e}" for e in errs))
        sys.exit(1 if bad else 0)
    elif a.action == "new":
        dst = HOME / "styles" / a.id
        if dst.exists(): die(f"{dst} exists")
        src = Path(get_style(a.src)["_dir"]) if a.src else SKILL / "styles" / "_template"
        shutil.copytree(src, dst, ignore=shutil.ignore_patterns("demo*", "*.mp4"))
        s = load(dst / "style.json"); s.update(id=a.id, name=a.id, en=a.id.replace("-", " ").title(), aliases=[], version=1, status="draft", author=os.environ.get("USER", "")); save(dst / "style.json", s)
        print(f"created {dst}\nEdit style.json + style.md, then: mf.py styles validate {a.id}")
    elif a.action == "promote":  # admin: user style -> builtin library
        s = get_style(a.id); src = Path(s["_dir"]); dst = SKILL / "styles" / a.id
        if src == dst: die("already builtin")
        errs = validate_style(s, effects())
        if errs: die("fix first:\n  " + "\n  ".join(errs))
        if dst.exists(): shutil.rmtree(dst)
        shutil.copytree(src, dst); print(f"promoted to {dst} — commit it to share")
    elif a.action == "pick":
        brief = load(Path(a.id) / "brief.json") if a.id and Path(a.id, "brief.json").exists() else {"topic": a.topic or "", "goal": a.goal or ""}
        for r in pick(brief, a.project)[:5]:
            print(f"{r['score']:5.2f}  {r['id']:22} {'; '.join(r['why'])}")

def history():
    return load(HOME / "history.json", {"films": []})["films"]

def pick(brief, project=None):
    """rank styles for a brief: goal, topic words, mood, energy, what the machine can do, recent use"""
    cfg, recent = config(), [f["style"] for f in history()[-4:]][::-1]
    topic = set(stem(w) for w in words_of(brief.get("topic", "") + " " + brief.get("notes", "")))
    jitter = random.Random(brief.get("topic", "") + datetime.date.today().isoformat())
    reg, out = styles(project), []
    df = {}  # how many styles list a topic: common words ("ии") weigh less than specific ones
    for st in reg.values():
        for t in set(st["best_for"].get("topics", [])): df[t] = df.get(t, 0) + 1
    for sid, s in reg.items():
        if s.get("status") == "draft" and not brief.get("allow_draft"): continue
        bf, why, sc = s["best_for"], [], 0.0
        if brief.get("goal") in bf.get("goals", []): sc += 3; why.append(f"goal {brief['goal']}")
        hits = [t for t in bf.get("topics", []) if all(stem(w) in topic for w in words_of(t))] if topic else []  # a phrase needs all its words
        if hits: sc += min(3, sum(1.2 / df[t] for t in hits)); why.append("topic: " + ", ".join(hits[:3]))
        moods = set(brief.get("moods", []))
        if moods & set(bf.get("moods", [])): sc += 1; why.append("mood")
        if "energy" in brief: sc += 1 - abs(brief["energy"] - s["energy"])
        n = s["needs"]
        if n.get("ai_images") and cfg["images"]["provider"] == "none": sc -= 2; why.append("needs AI images (none configured)")
        if n.get("stock") and cfg.get("offline"): sc -= 2; why.append("needs stock (offline)")
        if sid in recent: pen = 1.5 - 0.4 * recent.index(sid); sc -= pen; why.append(f"used recently (-{pen:.1f})")
        sc += jitter.random() * 0.3
        out.append({"id": sid, "score": round(sc, 2), "why": why or ["general fit"]})
    return sorted(out, key=lambda r: -r["score"])

def cmd_effects(a):
    fx = effects()
    if a.action == "list":
        for eid, m in sorted(fx.items(), key=lambda kv: (kv[1].get("kind", ""), kv[0])):
            if a.kind and m.get("kind") != a.kind: continue
            print(f"{m.get('kind',''):10} {eid:26} {'js ' if m['_module'] else '   '}{m.get('name','')} — {m.get('summary','')}")
    else:
        if a.id not in fx: die(f"unknown effect {a.id}")
        print(Path(fx[a.id]["_file"]).read_text(encoding="utf-8"))
        if fx[a.id]["_module"]: print(f"\nCode: {fx[a.id]['_module']}   (in a film page: import * as X from '/engine/fx/<file>.js'; 'runtime#fn' = MF.fn)")

# ---------------------------------------------------------------- project
def cmd_new(a):
    p = Path(a.dir)
    if (p / "brief.json").exists(): die(f"{p}/brief.json exists — this folder is already a project")
    for d in ["scenes", "audio", "assets", "out", "plan"]: (p / d).mkdir(parents=True, exist_ok=True)
    cfg = config()
    style = (get_style(a.style)["id"] if a.style and a.style != "auto" else None) or style_in_text(a.topic) or "auto"
    borrow = []
    for b in (a.borrow or "").split(","):
        if b: sid, _, fx = b.partition(":"); borrow.append(f"{get_style(sid)['id']}:{fx}" if fx else get_style(sid)["id"])
    brief = {"topic": a.topic, "goal": a.goal, "language": cfg.get("language", "ru"), "duration": a.duration,
             "style": style, "borrow": borrow,
             "cta": a.cta or "", "audience": "", "moods": [], "constraints": cfg.get("content_rules", {}), "notes": ""}
    save(p / "brief.json", brief)
    (p / "script.txt").write_text("", encoding="utf-8")
    shutil.copy(SKILL / "engine" / "templates" / "film.html", p / "scenes" / "film.html")
    print(f"project {p}\nNext: write script.txt, then mf.py styles pick {p} (if style=auto) and mf.py vary {p}")

def cmd_vary(a):
    """seeded variation plan: which effects, knob values, beat options. Avoids repeating the last film of this style."""
    p = Path(a.dir); brief = load(p / "brief.json")
    sid = brief["style"]
    if sid in ("", "auto"):
        sid = pick(brief, p)[0]["id"]; brief["style"] = sid; brief["style_auto"] = True; save(p / "brief.json", brief)
    s, fx = get_style(sid, p), effects()
    seed = a.seed if a.seed is not None else int(hashlib.sha1((brief["topic"] + str(p.resolve())).encode()).hexdigest()[:8], 16)
    past = [f for f in history() if f["style"] == sid][-3:]
    last = past[-1] if past else None
    used = set(last["effects"]) if last else set()

    def draw(sd):
        r = random.Random(sd)
        sig = list(s.get("effects", {}).get("signature", [])); r.shuffle(sig)
        keep = sig[: max(s["effects"].get("min_signature", 3), len(sig) - r.randint(0, 2))]
        pool = [e for e in s["effects"].get("pool", []) if e not in used] or list(s["effects"].get("pool", []))
        r.shuffle(pool); extra = pool[: s["effects"].get("pool_pick", 3)]
        knobs = {}
        for k, v in s.get("variation", {}).get("knobs", {}).items():
            if isinstance(v, list) and len(v) == 2 and all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in v):
                knobs[k] = r.randint(*v) if all(isinstance(x, int) for x in v) else round(r.uniform(*v), 3)
            elif isinstance(v, list): knobs[k] = r.choice(v)
            else: knobs[k] = v
        beats = []
        for b in s["structure"]:
            opts = b.get("options", []); prev = (last or {}).get("beats", {}).get(b["role"])
            beats.append({"role": b["role"], "seconds": b.get("seconds"), "use": r.choice([o for o in opts if o != prev] or opts) if opts else None})
        return keep, extra, knobs, beats

    def overlap(extra, knobs, beats, f):
        """share of the free choices (extras, beat options, list knobs) equal to a past film; signature is invariant, not counted"""
        kn = s.get("variation", {}).get("knobs", {})
        mine = {("fx", e) for e in extra} | {("beat", b["role"], b["use"]) for b in beats} | \
               {("knob", k, v) for k, v in knobs.items() if isinstance(kn[k], list) and not all(isinstance(x, (int, float)) for x in kn[k])}
        theirs = {("fx", e) for e in f["effects"]} | {("beat", k, v) for k, v in f.get("beats", {}).items()} | {("knob", k, v) for k, v in f.get("knobs", {}).items()}
        return len(mine & theirs) / max(1, len(mine))

    best = None
    for i in range(12):  # reseed until it differs enough from the last 3 films of this style
        keep, extra, knobs, beats = draw(seed + i)
        ov = max((overlap(extra, knobs, beats, f) for f in past), default=0)
        if best is None or ov < best[0]: best = (ov, seed + i, keep, extra, knobs, beats)
        if ov < 0.6: break
    ov, seed, keep, extra, knobs, beats = best
    borrowed = []
    for b in brief.get("borrow", []):  # "style-id:effect-id" or "effect-id"
        eid = b.split(":")[-1]
        if eid not in fx: die(f"borrow: unknown effect {eid}")
        borrowed.append(eid)
    plan = {"style": sid, "seed": seed, "effects": {"signature": keep, "extra": extra, "borrowed": borrowed},
            "knobs": knobs, "beats": beats, "avoid_from_last_film": sorted(used), "overlap_with_recent": round(ov, 2),
            "rules": s.get("variation", {}).get("notes", [])}
    save(p / "plan" / "variation.json", plan); print(json.dumps(plan, ensure_ascii=False, indent=1))

def cmd_record(a):
    p = Path(a.dir); v = load(p / "plan" / "variation.json"); brief = load(p / "brief.json")
    h = load(HOME / "history.json", {"films": []})
    h["films"].append({"date": datetime.date.today().isoformat(), "project": str(p.resolve()), "topic": brief["topic"], "style": v["style"],
                       "effects": v["effects"]["signature"] + v["effects"]["extra"] + v["effects"]["borrowed"],
                       "beats": {b["role"]: b["use"] for b in v["beats"]}, "knobs": v["knobs"]})
    save(HOME / "history.json", h); print(f"recorded ({len(h['films'])} films in history)")

# ---------------------------------------------------------------- audio
SFX_RECIPES = {  # ffmpeg lavfi recipes: free, deterministic, no downloads
    "whoosh": "anoisesrc=d=0.45:c=pink:a=0.9:seed=3,bandpass=f=1400:width_type=o:w=2.5,afade=t=in:d=0.2:curve=exp,afade=t=out:st=0.2:d=0.25",
    "whoosh-low": "anoisesrc=d=0.6:c=brown:a=1:seed=5,lowpass=f=900,afade=t=in:d=0.3:curve=exp,afade=t=out:st=0.3:d=0.3",
    "tick": "sine=f=2400:d=0.04,afade=t=out:st=0.005:d=0.035",
    "click": "anoisesrc=d=0.03:c=white:a=0.8:seed=9,highpass=f=2500,afade=t=out:d=0.03",
    "pop": "sine=f=520:d=0.12,asetrate=48000*1.6,aresample=48000,afade=t=out:st=0.02:d=0.1",
    "impact": "sine=f=55:d=0.9,afade=t=out:st=0.05:d=0.85,volume=2.2",
    "riser": "anoisesrc=d=1.4:c=white:a=0.6:seed=11,highpass=f=600,afade=t=in:d=1.3:curve=exp,afade=t=out:st=1.32:d=0.08",
    "glitch": "anoisesrc=d=0.35:c=white:a=0.7:seed=13,acrusher=bits=4:mode=log:aa=0,tremolo=f=28:d=1,afade=t=out:st=0.25:d=0.1",
    "type": "anoisesrc=d=0.025:c=pink:a=0.8:seed=17,bandpass=f=3200,afade=t=out:d=0.025",
    "shutter": "anoisesrc=d=0.09:c=white:a=0.9:seed=19,highpass=f=1500,afade=t=out:st=0.02:d=0.07",
    "ding": "aevalsrc='0.6*sin(2*PI*880*t)+0.25*sin(2*PI*1760*t)+0.1*sin(2*PI*2640*t)':d=0.7,lowpass=f=5000,afade=t=in:d=0.008,afade=t=out:st=0.03:d=0.67",
}

def cmd_sfx(a):
    out = Path(a.dir) / "audio" / "sfx"; out.mkdir(parents=True, exist_ok=True)
    for name, rec in SFX_RECIPES.items():  # equal average level, so one cue gain means the same for every sound
        tmp = out / f"{name}.raw.wav"; run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", rec, "-ar", "48000", "-ac", "2", str(tmp)])
        err = subprocess.run(["ffmpeg", "-i", str(tmp), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
        db = lambda k: float(re.search(k + r"_volume: (-?[\d.]+) dB", err).group(1))
        gain = min(-18 - db("mean"), -1 - db("max"))  # same average level (-18 dB), never above -1 dBFS peak
        run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", f"volume={gain:.2f}dB", str(out / f"{name}.wav")]); tmp.unlink()
    print(f"{len(SFX_RECIPES)} SFX in {out}: {', '.join(SFX_RECIPES)}")

def loudness(path):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    tail = err[err.rfind("Summary:"):]
    num = lambda k: float(re.search(k + r":\s+(-?[\d.]+|-inf)", tail).group(1).replace("-inf", "-99"))
    return {"lufs": num("I"), "true_peak": num("Peak"), "lra": num("LRA")}

def cmd_mix(a):
    """cues.json: [{"t": 1.25, "sfx": "whoosh", "gain_db": -6}] ; voice from audio/voice.wav ; optional music bed"""
    p = Path(a.dir); voice = p / "audio" / "voice.wav"; cues = load(a.cues or p / "plan" / "cues.json", [])
    brief = load(p / "brief.json"); dur = float(brief.get("duration") or 30)
    if voice.exists():  # the voice sets the length: voice + 2.5 s (the render trims the mix to the film length)
        dur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(voice)])) + 2.5
    ins, fl = ["-i", str(voice)] if voice.exists() else [], []
    labels = []
    if voice.exists(): fl.append("[0:a]aresample=48000,aformat=channel_layouts=stereo,apad[v]"); labels.append("[v]")
    for i, c in enumerate(cues):
        f = p / "audio" / "sfx" / f"{c['sfx']}.wav"
        if not f.exists(): f = Path(c["sfx"]) if Path(c["sfx"]).exists() else die(f"sfx not found: {c['sfx']} (run mf.py sfx)")
        ins += ["-i", str(f)]; k = len(ins) // 2 - 1; ms = int(c["t"] * 1000)
        fl.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo,volume={c.get('gain_db', -8)}dB,adelay={ms}|{ms}[s{i}]"); labels.append(f"[s{i}]")
    if a.music:
        ins += ["-i", a.music]; k = len(ins) // 2 - 1
        fl.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo,volume={a.music_db}dB,afade=t=out:st={dur-1.5}:d=1.5[m]"); labels.append("[m]")
    if not labels: die("nothing to mix: no audio/voice.wav and no cues")
    fl.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:duration=longest,atrim=0:{dur},"
              f"loudnorm=I=-14:TP=-1.5:LRA=11[out]")
    out = p / "audio" / "mix.wav"
    run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fl), "-map", "[out]", "-ar", "48000", str(out)])
    print(json.dumps({"mix": str(out), **loudness(out)}, ensure_ascii=False))

# ---------------------------------------------------------------- voice & words
def cmd_voice(a):
    p = Path(a.dir); cfg = config()["voice"]; prov = a.provider or cfg["provider"]
    text = (p / "script.txt").read_text(encoding="utf-8").strip()
    if not text and prov != "file": die("script.txt is empty")
    out = p / "audio" / "voice.wav"; raw = p / "audio" / "voice-take.x"
    if prov == "auto":
        prov = "elevenlabs-api" if os.environ.get("ELEVENLABS_API_KEY") else "piper" if have("piper") or _venv_has("piper") else "edge" if have("edge-tts") or _venv_has("edge-tts") else None
        if not prov: die("no voice provider: run `mf.py doctor --fix` (installs Piper), or set up ElevenLabs (README), or pass --provider file --in take.mp3")
    if prov == "elevenlabs-mcp":
        die("ElevenLabs via MCP is done by the agent: call the ElevenLabs MCP text-to-speech tool with script.txt, "
            f"voice_id={cfg.get('elevenlabs_voice_id') or '<your voice>'}, model={cfg.get('elevenlabs_model')}, one take; download it, then: mf.py voice {p} --provider file --in take.mp3", 3)
    if prov == "file":
        if not a.input: die("--in take.mp3|wav required")
        src = Path(a.input)
    elif prov == "elevenlabs-api":
        key = os.environ.get("ELEVENLABS_API_KEY") or die("ELEVENLABS_API_KEY is not set")
        vid = cfg.get("elevenlabs_voice_id") or die("set voice.elevenlabs_voice_id in ~/.motion-forge/config.json")
        body = json.dumps({"text": text, "model_id": cfg.get("elevenlabs_model", "eleven_multilingual_v2")}).encode()
        req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format=mp3_44100_128", body,
                                     {"xi-api-key": key, "content-type": "application/json"})
        src = raw.with_suffix(".mp3"); src.write_bytes(urllib.request.urlopen(req, timeout=180).read())
    elif prov == "piper":
        model = _piper_model(cfg.get("piper_voice", "ru_RU-denis-medium"))
        src = raw.with_suffix(".wav")
        run([_tool("piper"), "-m", str(model), "-f", str(src), "--length-scale", str(cfg.get("piper_speed", 0.95)), "--sentence-silence", "0.15"], input=text)
    elif prov == "edge":
        src = raw.with_suffix(".mp3")
        run([_tool("edge-tts"), "--voice", cfg.get("edge_voice", "ru-RU-DmitryNeural"), "--rate", cfg.get("edge_rate", "+8%"), "--text", text, "--write-media", str(src)])
    else: die(f"unknown provider {prov}")
    run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", "silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-16:TP=-2",
         "-ar", "48000", "-ac", "1", str(out)])
    dur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)]))
    print(json.dumps({"voice": str(out), "provider": prov, "seconds": round(dur, 2), "film_duration": round(dur + 2, 1)}))

VBIN = HOME / "venv" / ("Scripts" if os.name == "nt" else "bin")
def _vexe(name): return VBIN / (name + ".exe" if os.name == "nt" else name)
def _venv_has(name): return _vexe(name).exists()
def _tool(name):
    v = _vexe(name)
    return str(v) if v.exists() else (shutil.which(name) or die(f"{name} not installed: mf.py doctor --fix"))
def _py(): return str(_vexe("python"))
def _q(x): return f'"{x}"' if os.name == "nt" else shlex.quote(str(x))  # paths with spaces in shell commands

def _piper_model(name):
    d = HOME / "voices"; onnx = d / f"{name}.onnx"
    if onnx.exists(): return onnx
    d.mkdir(parents=True, exist_ok=True); lang, voice, q = name.split("-")
    base = f"https://huggingface.co/rhasspy/piper-voices/resolve/main/{lang.split('_')[0]}/{lang}/{voice}/{q}/{name}"
    for ext in (".onnx", ".onnx.json"):
        print(f"downloading {name}{ext} ...", file=sys.stderr); urllib.request.urlretrieve(base + ext, d / f"{name}{ext}")
    return onnx

def cmd_words(a):
    """faster-whisper word times, then aligned to script.txt so the words are the script's words (no ASR typos/hallucinations)"""
    p = Path(a.dir); voice = p / "audio" / "voice.wav"; script = (p / "script.txt").read_text(encoding="utf-8")
    code = (
        "import json,subprocess,numpy as np\nfrom faster_whisper import WhisperModel\n"
        f"pcm=subprocess.run(['ffmpeg','-v','error','-i',{str(voice)!r},'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True,check=True).stdout\n"
        "audio=np.frombuffer(pcm,np.float32)  # decoded by ffmpeg: avoids PyAV version breakage\n"
        f"m=WhisperModel({a.model!r},device='auto',compute_type='int8')\n"
        f"seg,_=m.transcribe(audio,language={a.lang!r},word_timestamps=True,vad_filter=True,initial_prompt={script[:400]!r})\n"
        "print(json.dumps([{'text':w.word.strip(),'start':round(w.start,3),'end':round(w.end,3)} for s in seg for w in s.words]))")
    asr = json.loads(run([_py(), "-c", code]))
    import difflib
    sw = re.findall(r"\S+", script); key = lambda w: re.sub(r"[^\wё]", "", w.lower().replace("ё", "е"))
    sm = difflib.SequenceMatcher(a=[key(w) for w in sw], b=[key(w["text"]) for w in asr], autojunk=False)
    times = [None] * len(sw)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            for k in range(i2 - i1): times[i1 + k] = (asr[j1 + k]["start"], asr[j1 + k]["end"])
        elif op == "replace" and j2 > j1:  # spread the heard span over the script words
            s0, e0 = asr[j1]["start"], asr[j2 - 1]["end"]; n = i2 - i1
            for k in range(n): times[i1 + k] = (s0 + (e0 - s0) * k / n, s0 + (e0 - s0) * (k + 1) / n)
    i = 0
    while i < len(times):  # fill runs of unheard words by splitting their gap evenly
        if times[i] is not None: i += 1; continue
        j = i
        while j < len(times) and times[j] is None: j += 1
        prev = times[i - 1][1] if i else 0.0
        nxt = times[j][0] if j < len(times) else prev + 0.3 * (j - i)
        step = max(0.05, nxt - prev) / (j - i)
        for k in range(i, j): times[k] = (prev + step * (k - i), prev + step * (k - i + 1))
        i = j
    out = {"words": [{"text": w, "start": round(t[0], 3), "end": round(t[1], 3)} for w, t in zip(sw, times)],
           "matched": round(sm.ratio(), 3), "asr_words": len(asr)}
    save(p / "audio" / "voice.words.json", out)
    print(f"{len(sw)} words, match {out['matched']:.0%}" + ("  (low: check the voice says the script)" if out["matched"] < 0.8 else ""))
    print(" ".join(f"{w['text']}@{w['start']:.2f}" for w in out["words"]))

# ---------------------------------------------------------------- assets
def _get(url, headers=None, tries=3):
    req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    for i in range(tries):
        try:
            d = json.loads(urllib.request.urlopen(req, timeout=30).read())
            if isinstance(d, dict) and "error" in d: raise RuntimeError(d["error"].get("info") or d["error"])  # MediaWiki-style API errors
            return d
        except (OSError, RuntimeError):
            if i == tries - 1: raise
            time.sleep(2 * (i + 1))

def search_openverse(q, kind, n):
    k = "audio" if kind == "sfx" else "images"
    d = _get(f"https://api.openverse.org/v1/{k}/?q={urllib.parse.quote(q)}&page_size={n}&license_type=commercial")
    return [{"source": "openverse", "title": r.get("title"), "url": r["url"], "preview": r.get("thumbnail"), "w": r.get("width"), "h": r.get("height"),
             "license": f"{r.get('license')} {r.get('license_version') or ''}".strip(), "credit": r.get("attribution") or r.get("creator"), "page": r.get("foreign_landing_url")} for r in d["results"]]

def search_wikimedia(q, kind, n):
    d = _get("https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=%d&gsrsearch=%s"
             "&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=640" % (n, urllib.parse.quote(q + (" filetype:bitmap" if kind == "image" else ""))))
    out = []
    for pg in (d.get("query", {}).get("pages", {}) or {}).values():
        ii = pg["imageinfo"][0]; md = ii.get("extmetadata", {})
        out.append({"source": "wikimedia", "title": pg["title"], "url": ii["url"], "preview": ii.get("thumburl"), "w": ii.get("width"), "h": ii.get("height"),
                    "license": md.get("LicenseShortName", {}).get("value"), "credit": re.sub("<[^>]+>", "", md.get("Artist", {}).get("value", "")), "page": ii.get("descriptionurl")})
    return out

def search_pexels(q, kind, n):
    key = os.environ.get("PEXELS_API_KEY") or die("PEXELS_API_KEY not set (free key: pexels.com/api)")
    if kind == "video":
        d = _get(f"https://api.pexels.com/videos/search?query={urllib.parse.quote(q)}&per_page={n}&orientation=portrait", {"Authorization": key})
        return [{"source": "pexels", "title": v.get("url"), "url": max(v["video_files"], key=lambda f: (f.get("height") or 0) <= 1920 and (f.get("height") or 0))["link"],
                 "preview": v.get("image"), "w": v["width"], "h": v["height"], "license": "Pexels License", "credit": v["user"]["name"], "page": v["url"]} for v in d["videos"]]
    d = _get(f"https://api.pexels.com/v1/search?query={urllib.parse.quote(q)}&per_page={n}", {"Authorization": key})
    return [{"source": "pexels", "title": ph.get("alt"), "url": ph["src"]["original"], "preview": ph["src"]["medium"], "w": ph["width"], "h": ph["height"],
             "license": "Pexels License", "credit": ph["photographer"], "page": ph["url"]} for ph in d["photos"]]

def search_pixabay(q, kind, n):
    key = os.environ.get("PIXABAY_API_KEY") or die("PIXABAY_API_KEY not set (free key: pixabay.com/api/docs)")
    if kind == "video":
        d = _get(f"https://pixabay.com/api/videos/?key={key}&q={urllib.parse.quote(q)}&per_page={max(3,n)}")
        return [{"source": "pixabay", "title": h.get("tags"), "url": (h["videos"].get("large") or h["videos"]["medium"])["url"], "preview": h["videos"]["tiny"].get("thumbnail"),
                 "license": "Pixabay Content License", "credit": h["user"], "page": h["pageURL"]} for h in d["hits"]]
    d = _get(f"https://pixabay.com/api/?key={key}&q={urllib.parse.quote(q)}&per_page={max(3,n)}&image_type=photo")
    return [{"source": "pixabay", "title": h.get("tags"), "url": h.get("largeImageURL"), "preview": h.get("webformatURL"), "w": h.get("imageWidth"), "h": h.get("imageHeight"),
             "license": "Pixabay Content License", "credit": h["user"], "page": h["pageURL"]} for h in d["hits"]]

def search_polyhaven(q, kind, n):
    t = {"model": "models", "hdri": "hdris", "texture": "textures"}.get(kind, "models")
    d = _get(f"https://api.polyhaven.com/assets?t={t}")
    words = words_of(q)
    hits = [(k, v) for k, v in d.items() if any(w in (k + " " + " ".join(v.get("tags", [])) + " " + " ".join(v.get("categories", []))).lower() for w in words)][:n]
    return [{"source": "polyhaven", "title": v.get("name"), "id": k, "url": f"https://api.polyhaven.com/files/{k}", "preview": f"https://cdn.polyhaven.com/asset_img/thumbs/{k}.png?width=256",
             "license": "CC0", "credit": ", ".join(v.get("authors", {}).keys()), "page": f"https://polyhaven.com/a/{k}"} for k, v in hits]

SOURCES = {"openverse": search_openverse, "wikimedia": search_wikimedia, "pexels": search_pexels, "pixabay": search_pixabay, "polyhaven": search_polyhaven}
DEFAULT_SOURCES = {"image": ["openverse", "wikimedia"], "video": ["pexels", "pixabay"], "model": ["polyhaven"], "hdri": ["polyhaven"], "texture": ["polyhaven"], "sfx": ["openverse"], "gif": ["openverse"]}

def cmd_assets(a):
    if a.action == "search":
        srcs = a.source.split(",") if a.source else DEFAULT_SOURCES[a.kind]
        res = []
        for s in srcs:
            if s in ("pexels", "pixabay") and not os.environ.get(f"{s.upper()}_API_KEY") and not a.source: continue
            try: res += SOURCES[s](a.query, a.kind, a.n)
            except SystemExit: raise
            except Exception as e: print(f"  {s}: {e}", file=sys.stderr)
        out = Path(a.out) if a.out else None
        if out: save(out, res)
        for i, r in enumerate(res): print(f"{i:2} [{r['source']}] {r.get('w') or ''}x{r.get('h') or ''} {r['license']} | {str(r.get('title'))[:60]} | {r['url']}")
        if not res: print("nothing found: try other words (English works best), another --source, or set PEXELS_API_KEY / PIXABAY_API_KEY for video")
    elif a.action == "fetch":
        p = Path(a.dir); dst = p / "assets" / "stock"; dst.mkdir(parents=True, exist_ok=True)
        def grab(url, f):
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=120).read()); return f
        if "api.polyhaven.com/files/" in a.url:  # resolve the file list: HDRI 2k .hdr | glTF 1k + its textures | texture maps 1k
            d = _get(a.url)
            if "hdri" in d: f = grab(d["hdri"]["2k"]["hdr"]["url"], dst / f"{a.name}.hdr")
            elif "gltf" in d:
                g = d["gltf"]["1k"]["gltf"]; f = grab(g["url"], dst / a.name / Path(urllib.parse.urlparse(g["url"]).path).name)
                for rel, inc in g.get("include", {}).items(): grab(inc["url"], dst / a.name / rel)
            else:
                for m, v in d.items():
                    if isinstance(v, dict) and "1k" in v and "jpg" in v["1k"]: f = grab(v["1k"]["jpg"]["url"], dst / a.name / f"{m}.jpg")
                f = dst / a.name
            a.license, a.credit = a.license or "CC0", a.credit or "Powered by Poly Haven"
        else:
            f = grab(a.url, dst / f"{a.name}{Path(urllib.parse.urlparse(a.url).path).suffix or '.bin'}")
        credits = load(p / "assets" / "credits.json", [])
        credits.append({"file": str(f.relative_to(p)), "url": a.url, "license": a.license or "?", "credit": a.credit or "", "page": a.page or ""})
        save(p / "assets" / "credits.json", credits); print(f"saved {f} (credit recorded in assets/credits.json)")

def cmd_cutout(a):
    rembg = _tool("rembg"); run([rembg, "i", "-m", a.model, a.inp, a.out]); print(a.out)

def cmd_frames(a):
    Path(a.outdir).mkdir(parents=True, exist_ok=True)
    for old in Path(a.outdir).glob("*.jpg"): old.unlink()
    run(["ffmpeg", "-v", "error", "-y", "-i", a.clip, "-vf", f"fps={a.fps},scale='min(1080,iw)':-2", "-q:v", "3", str(Path(a.outdir) / "%05d.jpg")])
    print(f"{len(list(Path(a.outdir).glob('*.jpg')))} frames in {a.outdir}  -> MF.sequence('/project/...', count)")

# ---------------------------------------------------------------- render & check
def next_film(p):
    n = 1
    while (p / "out" / f"film-v{n}.mp4").exists(): n += 1
    return p / "out" / f"film-v{n}.mp4"

def cmd_render(a):
    p = Path(a.dir).resolve(); html = p / "scenes" / "film.html"
    args = ["node", str(ENGINE / "render.mjs"), str(html)]
    if a.frames: args += ["--frames", a.frames, "--png-dir", str(p / "out" / "frames")]
    else:
        out = p / "out" / ("preview.mp4" if a.preview else next_film(p).name)
        args += ["--out", str(out)] + (["--preview"] if a.preview else [])
        mix = p / "audio" / "mix.wav"
        if mix.exists(): args += ["--audio", str(mix)]
    if a.from_ is not None: args += ["--from", str(a.from_)]
    if a.to is not None: args += ["--to", str(a.to)]
    if a.workers: args += ["--workers", str(a.workers)]
    q = p / ".mf-queue"
    if (q / ".alive").exists() and time.time() - (q / ".alive").stat().st_mtime < 10:  # a render service runs outside the sandbox
        job = q / f"job-{int(time.time() * 1000)}.json"; tmp = job.with_suffix(".tmp"); save(tmp, {"args": args[2:]}); os.replace(tmp, job)
        print(f"queued {job.name} for the render service; waiting…")
        while not job.with_suffix(".done").exists() and not job.with_suffix(".error").exists():
            time.sleep(1)
            if job.exists() and time.time() - (q / ".alive").stat().st_mtime > 120:  # not picked up and the service went quiet
                job.unlink(missing_ok=True); die("the render service stopped; start it again: node <skill>/engine/render.mjs serve <project>")
        if job.with_suffix(".error").exists(): die(job.with_suffix(".error").read_text())
        print(job.with_suffix(".done").read_text()); return
    r = subprocess.run(args)
    if r.returncode and sys.platform.startswith("linux"):
        print(f"render failed. In a sandboxed agent run once outside it: node {ENGINE / 'render.mjs'} serve {p.resolve()}", file=sys.stderr)
    sys.exit(r.returncode)

def cmd_check(a):
    p = Path(a.dir); films = sorted((p / "out").glob("film-v*.mp4"), key=lambda f: int(re.search(r"v(\d+)", f.name).group(1)))
    if not a.film and not films: die("no out/film-vN.mp4 yet: run mf.py render (preview.mp4 is not checked)")
    film = Path(a.film) if a.film else films[-1]
    pr = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate,nb_frames,duration:format=duration", "-of", "json", str(film)]))
    v = next(s for s in pr["streams"] if s["codec_type"] == "video"); aud = [s for s in pr["streams"] if s["codec_type"] == "audio"]
    rep = {"film": str(film), "width": v["width"], "height": v["height"], "fps": v["r_frame_rate"], "frames": int(v.get("nb_frames", 0)),
           "seconds": round(float(pr["format"]["duration"]), 3), "audio": bool(aud)}
    problems = []
    if v["r_frame_rate"] not in ("30/1", "30000/1001", "25/1", "24/1", "60/1"): problems.append(f"unusual fps {v['r_frame_rate']}")
    if (v["width"], v["height"]) not in [(1080, 1920), (1920, 1080), (1080, 1080), (1080, 1350)]: problems.append("unusual size")
    if not aud: problems.append("no audio track")
    else:
        rep.update(loudness(film))
        if not -15.0 <= rep["lufs"] <= -13.0: problems.append(f"loudness {rep['lufs']} LUFS (want -14 ±1)")
        if rep["true_peak"] > -1.0: problems.append(f"true peak {rep['true_peak']} (want <= -1)")
    fr = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(film), "-vf", "freezedetect=n=0.001:d=1.2", "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
    rep["freezes"] = [(float(s), float(d)) for s, d in re.findall(r"freeze_start: ([\d.]+).*?freeze_duration: ([\d.]+)", fr, re.S)]
    if rep["freezes"]: problems.append(f"{len(rep['freezes'])} still stretches > 1.2 s (ok only if intended)")
    words = p / "audio" / "voice.words.json"
    if words.exists():
        ws = load(words).get("words") or [{"end": 0}]; last = ws[-1]["end"]
        if rep["seconds"] < last + 0.3: problems.append(f"film ends {rep['seconds']} s, voice ends {last:.2f} s")
        if rep["seconds"] > last + 2.0: problems.append(f"dead tail: film runs {rep['seconds'] - last:.1f} s after the voice (keep ≤ 2 s, aim 1–1.5 s)")
    sheet = p / "out" / f"{film.stem}-sheet.jpg"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(film), "-vf", f"fps=2,scale=180:-1,tile=10x{max(1, int(rep['seconds'] * 2 / 10) + 1)}", "-frames:v", "1", str(sheet)])
    rep["sheet"] = str(sheet); rep["problems"] = problems
    save(p / "out" / f"{film.stem}.check.json", rep); print(json.dumps(rep, ensure_ascii=False, indent=1))
    print("\nNow LOOK at the sheet and at frames around every cut; numbers are not taste." if not problems else "\nFix the problems above.")

# ---------------------------------------------------------------- doctor
CORE = [  # (name, check, why, install per OS)
    ("python3.9+", lambda: sys.version_info >= (3, 9), "scripts", {"all": "https://www.python.org/downloads/"}),
    ("ffmpeg", lambda: have("ffmpeg") and have("ffprobe"), "encode, audio, checks", {"linux": "sudo apt install ffmpeg", "darwin": "brew install ffmpeg", "windows": "winget install Gyan.FFmpeg"}),
    ("node 18+", lambda: have("node") and int(run(["node", "-v"])[1:].split(".")[0]) >= 18, "renderer", {"linux": "https://nodejs.org (or: sudo apt install nodejs npm)", "darwin": "brew install node", "windows": "winget install OpenJS.NodeJS.LTS"}),
    ("engine npm packages", lambda: (ENGINE / "node_modules" / "three").exists() and (ENGINE / "node_modules" / "playwright-core").exists(), "three.js + playwright", {"all": f"cd {_q(ENGINE)} && npm install"}),
    ("chromium (headless)", lambda: subprocess.run(["node", "-e", f"import('{(ENGINE / 'render.mjs').as_uri()}').then(m=>m.findChromium())"], capture_output=True).returncode == 0, "renderer", {"all": f"cd {_q(ENGINE)} && npx playwright-core install chromium-headless-shell"}),
]
OPTIONAL = [
    ("venv ~/.motion-forge/venv", lambda: Path(_py()).exists(), "home of the optional Python tools (Python 3.10-3.12)", {"all": f"uv venv --python 3.12 {_q(HOME / 'venv')}" if shutil.which("uv") else f"{_q(shutil.which('python3.12') or sys.executable)} -m venv {_q(HOME / 'venv')}"}),
    ("faster-whisper", lambda: _venv_has("python") and subprocess.run([_py(), "-c", "import faster_whisper"], capture_output=True).returncode == 0, "word timings (mf.py words)", {"all": f"{_q(_vexe('pip'))} install faster-whisper"}),
    ("piper (free offline voice)", lambda: _venv_has("piper") or have("piper"), "voice without ElevenLabs", {"all": f"{_q(_vexe('pip'))} install piper-tts"}),
    ("edge-tts (free online voice)", lambda: _venv_has("edge-tts") or have("edge-tts"), "second free voice", {"all": f"{_q(_vexe('pip'))} install edge-tts"}),
    ("rembg (cut-outs)", lambda: _venv_has("rembg") or have("rembg"), "background removal", {"all": f"{_q(_vexe('pip'))} install 'rembg[cpu,cli]'"}),
]
KEYS = [("ELEVENLABS_API_KEY", "ElevenLabs voice via API (or use the ElevenLabs MCP server)"), ("PEXELS_API_KEY", "stock video/photos (free)"),
        ("PIXABAY_API_KEY", "stock video/photos (free)"), ("GEMINI_API_KEY", "AI images via Gemini (optional)")]

def cmd_doctor(a):
    osname = {"Linux": "linux", "Darwin": "darwin", "Windows": "windows"}.get(platform.system(), "linux")
    missing = []
    for group, items in (("core", CORE), ("optional", OPTIONAL)):
        print(f"== {group}")
        for name, ok, why, how in items:
            try: good = bool(ok())
            except Exception: good = False
            fix = how.get(osname) or how.get("all")
            print(f"  {'ok  ' if good else 'MISS'} {name:28} {why}" + ("" if good else f"\n       fix: {fix}"))
            if not good: missing.append((group, name, fix))
    print("== keys (optional)")
    for k, why in KEYS: print(f"  {'set ' if os.environ.get(k) else '--  '} {k:20} {why}")
    if not (HOME / "config.json").exists():
        HOME.mkdir(parents=True, exist_ok=True); shutil.copy(SKILL / "config.default.json", HOME / "config.json")
    cfg = config(); print(f"== config ({HOME / 'config.json'})\n  voice: {cfg['voice']['provider']}   images: {cfg['images']['provider']}   language: {cfg['language']}")
    if a.fix:
        for group, name, fix in missing:
            if fix.startswith("http") or "sudo" in fix or "winget" in fix or "brew" in fix:
                print(f"  manual step: {name}: {fix}"); continue
            if input(f"  install {name}? [{fix}] y/N ").strip().lower() == "y":
                subprocess.run(fix, shell=True, check=False)
    core_missing = [m for m in missing if m[0] == "core"]
    sys.exit(1 if core_missing else 0)

# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sp = ap.add_subparsers(dest="cmd", required=True)
    x = sp.add_parser("doctor"); x.add_argument("--fix", action="store_true"); x.set_defaults(f=cmd_doctor)
    x = sp.add_parser("new"); x.add_argument("dir"); x.add_argument("--topic", required=True); x.add_argument("--style"); x.add_argument("--goal", default="explain")
    x.add_argument("--duration", type=float, default=30); x.add_argument("--borrow"); x.add_argument("--cta"); x.set_defaults(f=cmd_new)
    x = sp.add_parser("styles"); x.add_argument("action", choices=["list", "show", "pick", "validate", "new", "promote"]); x.add_argument("id", nargs="?")
    x.add_argument("--from", dest="src"); x.add_argument("--topic"); x.add_argument("--goal"); x.add_argument("--project"); x.set_defaults(f=cmd_styles)
    x = sp.add_parser("effects"); x.add_argument("action", choices=["list", "show"]); x.add_argument("id", nargs="?"); x.add_argument("--kind"); x.set_defaults(f=cmd_effects)
    x = sp.add_parser("vary"); x.add_argument("dir"); x.add_argument("--seed", type=int); x.set_defaults(f=cmd_vary)
    x = sp.add_parser("record"); x.add_argument("dir"); x.set_defaults(f=cmd_record)
    x = sp.add_parser("voice"); x.add_argument("dir"); x.add_argument("--provider"); x.add_argument("--in", dest="input"); x.set_defaults(f=cmd_voice)
    x = sp.add_parser("words"); x.add_argument("dir"); x.add_argument("--model", default="medium"); x.add_argument("--lang", default="ru"); x.set_defaults(f=cmd_words)
    x = sp.add_parser("assets"); x.add_argument("action", choices=["search", "fetch"]); x.add_argument("query_or_dir"); x.add_argument("url", nargs="?")
    x.add_argument("--kind", default="image", choices=list(DEFAULT_SOURCES)); x.add_argument("--source"); x.add_argument("-n", type=int, default=8); x.add_argument("--out")
    x.add_argument("--name"); x.add_argument("--license"); x.add_argument("--credit"); x.add_argument("--page"); x.set_defaults(f=lambda a: cmd_assets(_assets_args(a)))
    x = sp.add_parser("cutout"); x.add_argument("inp"); x.add_argument("out"); x.add_argument("--model", default="birefnet-general"); x.set_defaults(f=cmd_cutout)  # MIT; rembg default bria-rmbg is non-commercial
    x = sp.add_parser("frames"); x.add_argument("clip"); x.add_argument("outdir"); x.add_argument("--fps", type=int, default=30); x.set_defaults(f=cmd_frames)
    x = sp.add_parser("sfx"); x.add_argument("dir"); x.set_defaults(f=cmd_sfx)
    x = sp.add_parser("mix"); x.add_argument("dir"); x.add_argument("--cues"); x.add_argument("--music"); x.add_argument("--music-db", type=float, default=-20); x.set_defaults(f=cmd_mix)
    x = sp.add_parser("render"); x.add_argument("dir"); x.add_argument("--preview", action="store_true"); x.add_argument("--from", dest="from_", type=float)
    x.add_argument("--to", type=float); x.add_argument("--frames"); x.add_argument("--workers", type=int); x.set_defaults(f=cmd_render)
    x = sp.add_parser("check"); x.add_argument("dir"); x.add_argument("film", nargs="?"); x.set_defaults(f=cmd_check)
    a = ap.parse_args(); a.f(a)

def _assets_args(a):
    if a.action == "search": a.query = a.query_or_dir
    else:
        a.dir = a.query_or_dir
        if not a.url or not a.name: die("assets fetch <dir> <url> --name slot")
    return a

if __name__ == "__main__":
    main()

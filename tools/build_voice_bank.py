#!/usr/bin/env python3
"""Genera las grabaciones de voz del comentarista para TOLO CALLEJERO 3D.

Usa Edge TTS (voces neuronales es-CO) una sola vez, offline, y produce
`src/voicebank-data.js` con clips Opus en base64 + manifiesto de frases fijas,
plantillas con placeholders y clips de nombres/items/equipos/numeros.

En runtime el juego NO llama a ningun TTS para las frases de la banca: solo
decodifica y reproduce los clips grabados (con empalme por partes para las
frases con nombres). Si falta una frase (p. ej. nombre personalizado), recien
ahi cae al TTS de siempre.

Uso:
    python3 -m venv .venv-voice && .venv-voice/bin/pip install edge-tts
    .venv-voice/bin/python tools/build_voice_bank.py

Requiere `node` (para leer las listas de frases de src/) y `ffmpeg` con
libopus. Cachea los MP3/WordBoundary en /tmp/opencode/voicebank_cache para
poder reintentar sin volver a pedir todo.
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import hashlib
import json
import re
import subprocess
import sys
import unicodedata
from array import array
from pathlib import Path

try:
    import edge_tts
except Exception as exc:  # pragma: no cover
    print("Falta edge-tts. Instalar en un venv: pip install edge-tts", file=sys.stderr)
    raise SystemExit(1) from exc

ROOT = Path(__file__).resolve().parent.parent
ARRAY_RATE = 24000
TARGET_RATE = 24000
OPUS_BITRATE = "24k"
TOKEN_FOR = {"p": "Fulano", "k": "Fulano", "i": "Cacharro", "t": "Equipo", "n": "Número"}
TABLE_FOR = {"p": "p", "k": "p", "i": "i", "t": "t", "n": "n"}
PLACEHOLDER_RE = re.compile(r"\{([a-z]+)\}")

STYLES = {
    "main": {"voice": "es-CO-GonzaloNeural", "rate": "+12%", "pitch": "-2Hz"},
    "nurse": {"voice": "es-CO-SalomeNeural", "rate": "+10%", "pitch": "+0Hz"},
    "value": {"voice": "es-CO-GonzaloNeural", "rate": "+8%", "pitch": "-2Hz"},
}

NUMBER_WORDS = [
    "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve",
    "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete",
    "dieciocho", "diecinueve", "veinte",
]

GENERIC_NAMES = [
    "Alguien", "La calle", "nadie", "El barrio", "El arquero", "La defensa",
    "Tu equipo", "Rival", "LA CALLE",
]

EXTRA_FIXED = [
    "¡A jugar!",
    "¡Olee Meloyito!",
    "¡Olee Meloyo!",
    "Probando la voz del comentarista en español.",
    "Voz en español seleccionada.",
    "¡EL CASCO AGUANTÓ!",
    "¡CÁSCARA DE PLÁTANO!",
    "¡BOMBA DE HUMO!",
    "¡Últimos diez segundos!",
    "¡Tanda de penales! Se define desde el punto penal.",
    "¡Se terminó el tiempo y nos vamos a la tanda de penales!",
    "¡Gol en la tanda de penales!",
    "¡Atajada del arquero en los penales!",
    "¡Afuera! Se le fue el penal.",
    "¡Tutorial completado! Ahora a jugar callejero.",
]

EXTRA_TEMPLATES = [
    "A {p} le gusta jugar en el Palo Grande.",
    "¡Asistencia de {p} para {p}!",
    "¡Doblete de {p}!",
    "¡Hat-trick de {p}!",
    "¡Desde la tribuna, {i}!",
    "{p} se resbaló con la cáscara de plátano!",
    "¡Gooool de {p}!",
    "¡Gol en propia de {p}!",
    "¡Enfermera asustada! No curó a {p}.",
    "¡Jeringa y botiquín para {p}!",
    "¡{p} revivió con jeringa y botiquín!",
    "¡{t} gana en penales {n} a {n}!",
    "¡GLOBAZO DE {p}!",
]


def norm_text(text: str) -> str:
    text = unicodedata.normalize("NFC", str(text or ""))
    text = re.sub(r"\s+", " ", text).strip()
    return text.lower()


def norm_key(value: str) -> str:
    s = unicodedata.normalize("NFD", str(value or ""))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.lower()
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return s.strip()


def clean_for_speech(text: str) -> str:
    # "Presa de Pavo (Muslo)" -> "Presa de Pavo, Muslo"
    text = re.sub(r"\s*\(([^)]+)\)", r", \1", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def collect_inventory() -> dict:
    js = r"""
import fs from 'node:fs';
const c = await import('./src/const.js');
const vsrc = fs.readFileSync('./src/voice.js','utf8').replace(/^import .*$/gm,'');
const prefix = vsrc.split('export class Commentator')[0];
const names = [...prefix.matchAll(/^const ([A-Z_]+)\s*=/gm)].map(m => m[1]);
const voiceConsts = new Function(prefix + `; return {${names.join(',')}};`)();
const gsrc = fs.readFileSync('./src/game.js','utf8');
const challenges = [...gsrc.matchAll(/\{\s*id:\s*'[^']+',\s*title:\s*'([^']+)'/g)].map(m => m[1]);
const rosterNames = new Set();
for (const t of c.TEAM_PRESETS) for (const p of t.roster || []) { if (p.full) rosterNames.add(p.full); }
for (const team of c.ROSTER) for (const p of team) { if (p.full) rosterNames.add(p.full); }
const items = Object.values(c.ITEMS).map(i => i.name);
const teams = [];
for (const t of c.TEAM_PRESETS) { if (t.name) teams.push(t.name); if (t.short) teams.push(t.short); }
console.log(JSON.stringify({
  voiceConsts, sponsors: c.SPONSORS, dog: c.DOG_LINES, fart: c.FART_PHRASES,
  banners: c.BANNERS, challenges, names: [...rosterNames], items, teams,
  venues: c.VENUES,
}));
"""
    out = subprocess.check_output(
        ["node", "--input-type=module", "-e", js], cwd=str(ROOT), text=True
    )
    return json.loads(out.splitlines()[-1])


def flatten_voice_consts(voice_consts: dict) -> list[tuple[str, str]]:
    lines: list[tuple[str, str]] = []
    for key, val in voice_consts.items():
        style = "nurse" if key == "NURSE_LINES" else "main"
        if isinstance(val, str):
            lines.append((val, style))
        elif isinstance(val, list):
            for item in val:
                if isinstance(item, str):
                    lines.append((item, style))
        elif isinstance(val, dict):
            for sub in val.values():
                if isinstance(sub, str):
                    lines.append((sub, style))
                elif isinstance(sub, list):
                    for item in sub:
                        if isinstance(item, str):
                            lines.append((item, style))
    return lines


def build_plan(inv: dict) -> dict:
    fixed: list[tuple[str, str]] = []
    templates: list[tuple[str, str]] = []

    def add(text: str, style: str = "main"):
        if not text:
            return
        if PLACEHOLDER_RE.search(text):
            templates.append((text, style))
        else:
            fixed.append((text, style))

    for text, style in flatten_voice_consts(inv["voiceConsts"]):
        add(text, style)
    for text in EXTRA_FIXED:
        add(text, "main")
    for text in EXTRA_TEMPLATES:
        add(text, "main")

    # patrocinadores, pedos, perro (const.js)
    for sp in inv.get("sponsors", []):
        if sp.get("line"):
            add(sp["line"], "main")
    for line in inv.get("fart", []):
        add(line, "main")
    for group, arr in (inv.get("dog") or {}).items():
        for line in arr:
            add(line, "main")

    # BANNERS narrados por voz en game.js (narrate=true)
    banners = inv.get("banners") or {}
    for line in banners.get("gkRush", []):
        add(line, "main")
    for key in ("mortadela", "casco", "bocina", "extintor", "taser"):
        for line in banners.get(key, []):
            add(line, "main")

    # desafios (practica): frases completas por titulo y medalla
    titles = [t for t in inv.get("challenges", []) if t]
    for title in titles:
        for medal in ("bronce", "plata", "oro"):
            add(f"¡Desafío completado! {title}, medalla {medal}.", "main")
        add(f"Tiempo agotado en {title}.", "main")

    return {"fixed": fixed, "templates": templates}


def make_cache_key(text: str, voice: str, rate: str, pitch: str, boundary: str) -> str:
    raw = f"{voice}|{rate}|{pitch}|{boundary}|{text}".encode("utf-8")
    return hashlib.md5(raw).hexdigest()


async def synth_one(text: str, style_name: str, boundary: bool, cache_dir: Path) -> tuple[bytes, list[dict]]:
    style = STYLES[style_name]
    voice, rate, pitch = style["voice"], style["rate"], style["pitch"]
    bmode = "WordBoundary" if boundary else "SentenceBoundary"
    key = make_cache_key(text, voice, rate, pitch, bmode)
    mp3_path = cache_dir / f"{key}.mp3"
    ev_path = cache_dir / f"{key}.json"
    if mp3_path.exists() and ev_path.exists():
        return mp3_path.read_bytes(), json.loads(ev_path.read_text("utf-8"))
    last_err = None
    for attempt in range(5):
        try:
            comm = edge_tts.Communicate(
                text, voice, rate=rate, pitch=pitch, boundary=bmode,
                connect_timeout=15, receive_timeout=60, max_retries=2,
            )
            audio = bytearray()
            events: list[dict] = []
            async for chunk in comm.stream():
                if chunk.get("type") == "audio":
                    audio.extend(chunk["data"])
                elif chunk.get("type") == bmode:
                    events.append(chunk)
            if len(audio) < 200:
                raise RuntimeError("audio vacio")
            mp3_path.write_bytes(bytes(audio))
            ev_path.write_text(json.dumps(events, ensure_ascii=False), "utf-8")
            return bytes(audio), events
        except Exception as exc:  # reintentar con backoff
            last_err = exc
            await asyncio.sleep(0.8 * (attempt + 1))
    raise RuntimeError(f"Edge TTS fallo para {text!r}: {last_err}")


def decode_pcm(mp3_bytes: bytes) -> bytes:
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", str(ARRAY_RATE), "pipe:1"],
        input=mp3_bytes, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
    )
    return proc.stdout


def encode_opus(pcm: bytes) -> bytes:
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(ARRAY_RATE), "-ac", "1",
         "-i", "pipe:0", "-c:a", "libopus", "-b:a", OPUS_BITRATE, "-f", "ogg", "pipe:1"],
        input=pcm, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
    )
    return proc.stdout


def trim_silence(pcm: bytes, threshold: int = 320, margin_ms: float = 20.0) -> bytes:
    if not pcm:
        return b""
    samples = array("h")
    samples.frombytes(pcm)
    if not samples:
        return b""
    first = 0
    n = len(samples)
    while first < n and abs(samples[first]) <= threshold:
        first += 1
    if first >= n:
        return b""
    last = n - 1
    while last > first and abs(samples[last]) <= threshold:
        last -= 1
    margin = int(ARRAY_RATE * margin_ms / 1000.0)
    first = max(0, first - margin)
    last = min(n - 1, last + margin)
    return samples[first:last + 1].tobytes()


def fade_edges(pcm: bytes, fade_ms: float = 5.0) -> bytes:
    samples = array("h")
    samples.frombytes(pcm)
    n = len(samples)
    fade = min(int(ARRAY_RATE * fade_ms / 1000.0), n // 2)
    if fade > 0:
        for i in range(fade):
            k = i / fade
            samples[i] = int(samples[i] * k)
            samples[n - 1 - i] = int(samples[n - 1 - i] * k)
    return samples.tobytes()


def ticks_to_sample(ticks: int) -> int:
    # Edge TTS usa unidades de 100 nanosegundos.
    return int(round(ticks / 10_000_000.0 * ARRAY_RATE))


def normalize_word(word: str) -> str:
    return norm_key(word).replace(" ", "")


def slice_template(template: str, events: list[dict], pcm: bytes) -> tuple[list[tuple[str, bytes | None]], list[str]]:
    """Devuelve (piezas, tipos) donde cada pieza es ('literal', pcm) o ('var', kind)."""
    matches = list(PLACEHOLDER_RE.finditer(template))
    kinds = [m.group(1) for m in matches]
    tokens = [TOKEN_FOR.get(k, "Fulano") for k in kinds]
    n = len(pcm) // 2
    total_samples = n
    token_norm = [normalize_word(t) for t in tokens]

    # Ubicar boundaries en orden
    boundaries: list[tuple[int, int]] = []
    ev_idx = 0
    for t_norm in token_norm:
        found = None
        while ev_idx < len(events):
            ev = events[ev_idx]
            ev_idx += 1
            if normalize_word(ev.get("text", "")) == t_norm:
                start = max(0, min(total_samples, ticks_to_sample(int(ev.get("offset", 0)))))
                dur = max(1, ticks_to_sample(int(ev.get("duration", 0))))
                end = max(start + 1, min(total_samples, start + dur))
                found = (start, end)
                break
        if found is None:
            raise RuntimeError(f"No se encontro el token {t_norm!r} en {template!r}: {[e.get('text') for e in events]}")
        boundaries.append(found)

    pieces: list[tuple[str, bytes | None]] = []
    # literales antes/entre/despues
    starts_ends = []
    prev_end = 0
    for i, (s, e) in enumerate(boundaries):
        starts_ends.append((prev_end, s))
        prev_end = e
    starts_ends.append((prev_end, total_samples))

    for i, (start, end) in enumerate(starts_ends):
        if end > start:
            seg = pcm[start * 2:end * 2]
            seg = trim_silence(seg, threshold=320, margin_ms=12.0)
            if len(seg) >= int(0.03 * ARRAY_RATE) * 2:
                pieces.append(("literal", fade_edges(seg, 4.0)))
        if i < len(kinds):
            pieces.append(("var", None))
    return pieces, kinds


class Builder:
    def __init__(self, cache_dir: Path):
        self.cache_dir = cache_dir
        self.clips: dict[str, bytes] = {}
        self.clip_bytes_by_hash: dict[str, str] = {}
        self.fixed: dict[str, str] = {}
        self.templates: list[dict] = []
        self.template_keys: set[tuple[str, str]] = set()
        self.vars: dict[str, dict[str, str]] = {}

    def add_clip(self, pcm: bytes) -> str:
        if not pcm:
            return ""
        h = hashlib.sha1(pcm).hexdigest()
        if h in self.clip_bytes_by_hash:
            return self.clip_bytes_by_hash[h]
        encoded = encode_opus(pcm)
        clip_id = f"c{len(self.clips):04d}"
        self.clips[clip_id] = encoded
        self.clip_bytes_by_hash[h] = clip_id
        return clip_id

    def ensure_var_table(self, kind: str) -> dict[str, str]:
        if kind not in self.vars:
            self.vars[kind] = {}
        return self.vars[kind]

    async def process_fixed(self, items: list[tuple[str, str]], sem: asyncio.Semaphore):
        seen: set[tuple[str, str]] = set()
        # dedupe por texto normalizado + estilo (y colapsar duplicados de texto)
        unique: list[tuple[str, str]] = []
        seen_text: dict[str, str] = {}
        for text, style in items:
            key = norm_text(text)
            if not key:
                continue
            if key in seen_text:
                # si ya estaba con estilo main y ahora viene nurse, preferir nurse
                if style == "nurse" and seen_text[key] != "nurse":
                    seen_text[key] = "nurse"
                    unique = [(t, s if norm_text(t) != key else "nurse") for t, s in unique]
                continue
            seen_text[key] = style
            unique.append((text, style))
        print(f"Frases fijas unicas: {len(unique)}")

        async def one(idx_text_style):
            idx, (text, style) = idx_text_style
            async with sem:
                mp3, events = await synth_one(text, style, False, self.cache_dir)
            pcm = decode_pcm(mp3)
            pcm = trim_silence(pcm, threshold=320, margin_ms=15.0)
            if not pcm:
                raise RuntimeError(f"PCM vacio para {text!r}")
            return text, pcm

        tasks = [asyncio.create_task(one(item)) for item in enumerate(unique)]
        done = 0
        for coro in asyncio.as_completed(tasks):
            text, pcm = await coro
            done += 1
            if done % 25 == 0:
                print(f"  fijas {done}/{len(tasks)}")
            key = norm_text(text)
            if key not in self.fixed:
                clip = self.add_clip(fade_edges(pcm, 5.0))
                if clip:
                    self.fixed[key] = clip

    async def process_templates(self, items: list[tuple[str, str]], sem: asyncio.Semaphore):
        unique: list[tuple[str, str]] = []
        seen = set()
        for text, style in items:
            key = (norm_text(text), style)
            if key in seen:
                continue
            seen.add(key)
            unique.append((text, style))
        print(f"Plantillas unicas: {len(unique)}")

        async def one(idx_text_style):
            idx, (template, style) = idx_text_style
            tts_text = PLACEHOLDER_RE.sub(lambda m: TOKEN_FOR.get(m.group(1), "Fulano"), template)
            async with sem:
                mp3, events = await synth_one(tts_text, style, True, self.cache_dir)
            pcm = decode_pcm(mp3)
            pieces, kinds = slice_template(template, events, pcm)
            # armar parts intercalando clips literales y marcadores de variable
            parts: list[str] = []
            var_i = 0
            for ptype, seg in pieces:
                if ptype == "literal":
                    clip = self.add_clip(seg)
                    if clip:
                        parts.append(clip)
                else:
                    kind = kinds[var_i]
                    var_i += 1
                    parts.append("@" + TABLE_FOR.get(kind, "p"))
            return template, style, parts

        tasks = [asyncio.create_task(one(item)) for item in enumerate(unique)]
        done = 0
        for coro in asyncio.as_completed(tasks):
            template, style, parts = await coro
            done += 1
            if done % 20 == 0:
                print(f"  plantillas {done}/{len(tasks)}")
            key = (norm_text(template), style)
            if key in self.template_keys:
                continue
            self.template_keys.add(key)
            if any(p.startswith("@") for p in parts) and any(not p.startswith("@") for p in parts):
                self.templates.append({"t": norm_text(template), "parts": parts})

    async def process_vars(self, inv: dict, sem: asyncio.Semaphore):
        tables: dict[str, list[tuple[str, str]]] = {}

        # nombres: valor original -> texto hablado
        name_values: list[str] = []
        seen_keys: set[str] = set()
        for raw in list(inv.get("names", [])) + GENERIC_NAMES:
            key = norm_key(raw)
            if not key or key in seen_keys:
                continue
            seen_keys.add(key)
            name_values.append(raw)
        tables["p"] = [(v, clean_for_speech(v)) for v in name_values]

        item_values: list[str] = []
        seen_item: set[str] = set()
        for raw in inv.get("items", []):
            key = norm_key(raw)
            if not key or key in seen_item:
                continue
            seen_item.add(key)
            item_values.append((raw, clean_for_speech(raw)))
        tables["i"] = item_values

        team_values: list[str] = []
        seen_team: set[str] = set()
        for raw in list(inv.get("teams", [])) + ["EL BARRIO"]:
            key = norm_key(raw)
            if not key or key in seen_team:
                continue
            seen_team.add(key)
            team_values.append(raw)
        tables["t"] = [(v, v) for v in team_values]

        tables["n"] = [(str(i), w) for i, w in enumerate(NUMBER_WORDS)]

        all_entries: list[tuple[str, str, str]] = []
        for table, entries in tables.items():
            for key_raw, spoken in entries:
                all_entries.append((table, norm_key(key_raw), spoken))

        print(f"Valores de variables: {len(all_entries)}")

        async def one(entry):
            table, key, spoken = entry
            async with sem:
                mp3, events = await synth_one(spoken, "value", False, self.cache_dir)
            pcm = decode_pcm(mp3)
            pcm = trim_silence(pcm, threshold=320, margin_ms=18.0)
            if not pcm:
                raise RuntimeError(f"PCM vacio para variable {spoken!r}")
            return table, key, pcm

        tasks = [asyncio.create_task(one(e)) for e in all_entries]
        done = 0
        for coro in asyncio.as_completed(tasks):
            table, key, pcm = await coro
            done += 1
            if done % 30 == 0:
                print(f"  variables {done}/{len(tasks)}")
            if key not in self.vars.setdefault(table, {}):
                clip = self.add_clip(fade_edges(pcm, 5.0))
                if clip:
                    self.vars[table][key] = clip


async def run(args):
    inv = collect_inventory()
    plan = build_plan(inv)
    print("Inventario:", len(plan["fixed"]), "fijas,", len(plan["templates"]), "plantillas (antes de dedupe)")
    cache = Path(args.cache)
    cache.mkdir(parents=True, exist_ok=True)
    b = Builder(cache)
    sem = asyncio.Semaphore(args.concurrency)
    await b.process_fixed(plan["fixed"], sem)
    await b.process_templates(plan["templates"], sem)
    await b.process_vars(inv, sem)
    print(f"Clips totales: {len(b.clips)}, frases fijas: {len(b.fixed)}, plantillas: {len(b.templates)}")
    total_bytes = sum(len(v) for v in b.clips.values())
    print(f"Tamano audio: {total_bytes / 1024 / 1024:.2f} MiB")

    clips_b64 = {cid: base64.b64encode(data).decode("ascii") for cid, data in b.clips.items()}
    payload = {
        "clips": clips_b64,
        "fixed": b.fixed,
        "templates": b.templates,
        "vars": b.vars,
    }
    out_path = ROOT / args.out
    out_path.parent.mkdir(parents=True, exist_ok=True)
    js = (
        "// ============================================================\n"
        "//  BANCO DE VOZ GRABADA - generado por tools/build_voice_bank.py\n"
        "//  NO EDITAR A MANO. Clips Opus en base64 + manifiesto de frases.\n"
        "// ============================================================\n"
        "export const VOICE_BANK = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n"
    )
    out_path.write_text(js, encoding="utf-8")
    print(f"Escrito {out_path} ({out_path.stat().st_size / 1024 / 1024:.2f} MiB)")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", default="/tmp/opencode/voicebank_cache")
    parser.add_argument("--out", default="src/voicebank-data.js")
    parser.add_argument("--concurrency", type=int, default=6)
    args = parser.parse_args()
    asyncio.run(run(args))


if __name__ == "__main__":
    main()

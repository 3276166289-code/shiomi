"""编曲引擎：和弦、主题动机、音型与分层。"""
import numpy as np
from functools import lru_cache
from synthlib import *  # noqa
from synthlib import _NOTE

QUAL = {
    '': [0, 4, 7], 'm': [0, 3, 7], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], '7': [0, 4, 7, 10],
    'sus4': [0, 5, 7], 'sus2': [0, 2, 7], '7sus4': [0, 5, 7, 10], 'add9': [0, 4, 7, 14],
    'm9': [0, 3, 7, 10, 14], 'maj9': [0, 4, 7, 11, 14], '6': [0, 4, 7, 9], 'm7b5': [0, 3, 6, 10],
    '9sus': [0, 5, 7, 10, 14], 'dim': [0, 3, 6], 'aug': [0, 4, 8],
}


def _root_pc(tok):
    pc = _NOTE[tok[0].upper()]
    i = 1
    while i < len(tok) and tok[i] in '#b':
        pc += 1 if tok[i] == '#' else -1
        i += 1
    return pc % 12, tok[i:]


def chord_parts(sym):
    main, bs = (sym.split('/') + [None])[:2] if '/' in sym else (sym, None)
    rpc, suf = _root_pc(main)
    if suf not in QUAL:
        raise ValueError('unknown chord ' + sym)
    bpc = _root_pc(bs)[0] if bs else rpc
    return rpc, QUAL[suf], bpc


def bass_midi(sym, octv=2, trans=0):
    rpc, ivs, bpc = chord_parts(sym)
    m = 12 * (octv + 1) + bpc + trans
    if m > 47 + trans:
        m -= 12
    return m


def voicing(sym, low=57, n=4, trans=0):
    """从 low 起向上取 n 个和弦音（跨八度重复）。"""
    rpc, ivs, bpc = chord_parts(sym)
    pcs = list(dict.fromkeys([(rpc + iv) % 12 for iv in ivs]))
    notes = []
    m = low + trans
    while len(notes) < n:
        if m % 12 in pcs:
            notes.append(m)
        m += 1
    return notes


def norm_prog(prog, bars):
    assert len(prog) == bars, (len(prog), bars)
    out = []
    for item in prog:
        if isinstance(item, str):
            if '|' in item:
                parts = item.split('|')
                out.append([(p, 4.0 / len(parts)) for p in parts])
            else:
                out.append([(item, 4.0)])
        else:
            tot = sum(x[1] for x in item)
            k = 4.0 / tot
            out.append([(c, b * k) for c, b in item])
    return out


def spans(p):
    for b, segs in enumerate(p):
        beat = 0.0
        for c, d in segs:
            yield b, beat, d, c
            beat += d


def chord_at(p, bar, beat):
    for c, d in p[bar]:
        if beat < d - 1e-9:
            return c
        beat -= d
    return p[bar][-1][0]


# ---------------------------------------------------------------- 音色调度（带缓存）
@lru_cache(maxsize=30000)
def _note(inst, m, durq, velq, opt):
    dur = durq / 40.0
    vel = velq / 50.0
    if inst == 'piano':
        return piano(m, dur, vel, bright=((opt or 1.0) * 1.15)).astype(np.float32)
    if inst == 'piano_soft':
        # 柔和传统钢琴：暖、圆、不刺耳，用于电钢替换后的主旋律与伴奏
        return piano_mellow(m, dur, vel, bright=((opt or 1.0) * 0.92)).astype(np.float32)
    if inst == 'epiano':
        # 旧称保留为别名（电钢已换成柔和传统钢琴）
        return piano_mellow(m, dur, vel, bright=((opt or 1.0) * 0.92)).astype(np.float32)
    if inst == 'strings':
        return strings(m, dur, vel, attack=min(0.55, max(0.18, dur * 0.4)), release=0.9, bright=opt or 1.0).astype(np.float32)
    if inst == 'pad':
        return strings(m, dur, vel, attack=min(0.6, max(0.25, dur * 0.45)), release=1.1, bright=0.55 if not opt else opt).astype(np.float32)
    if inst == 'glock':
        return glock(m, dur, vel).astype(np.float32)
    if inst == 'musicbox':
        return glock(m, dur, vel, kind='musicbox').astype(np.float32)
    if inst == 'glass':
        return glock(m, dur, vel, kind='glass').astype(np.float32)
    if inst == 'flute':
        return flute(m, dur, vel).astype(np.float32)
    if inst == 'nylon':
        return guitar(m, dur, vel, kind='nylon').astype(np.float32)
    if inst == 'steel':
        return guitar(m, dur, vel, kind='steel').astype(np.float32)
    if inst == 'koto':
        return guitar(m, dur, vel, kind='koto').astype(np.float32)
    if inst == 'bass':
        return bass(m, dur, vel).astype(np.float32)
    raise ValueError(inst)


def note(inst, m, dur, vel, opt=0.0):
    return _note(inst, int(m), int(round(min(dur, 12.0) * 40)), int(round(max(0.05, min(1.0, vel)) * 50)), opt)


# ---------------------------------------------------------------- 编曲容器
class Arr:
    def __init__(self, bpm, bars, tail=8.0, rms=-19.0, ir=None, wet=1.0, seed=1):
        self.bpm = bpm
        self.spb = 60.0 / bpm
        self.bar = 4 * self.spb
        self.bars = bars
        self.length = bars * self.bar
        self.mx = Mix(self.length, loop=True, tail=tail)
        self.ir = make_ir(2.4, 0.55, 0.02, 5000) if ir is None else ir
        self.rms = rms
        self.wet = wet
        self.r = rng(seed)

    def t(self, bar, beat=0.0):
        return (bar * 4 + beat) * self.spb

    def at(self, tt, y, pan=0.0, gain=1.0, send=0.28, hum=0.0):
        if hum:
            tt += float(self.r.uniform(-hum, hum))
        self.mx.add(y, max(0.0, tt), pan=pan, gain=gain, send=send)

    def render(self):
        return self.mx.render(ir=self.ir, rms_target=self.rms, wet=self.wet)


# ---------------------------------------------------------------- 分层写法
def lead(arr, theme, inst, bar0=0, trans=0, octave=0, vel=0.72, pan=0.0, gain=1.0, send=0.3,
         aug=1.0, legato=0.94, hum=0.007, vj=0.05, opt=0.0, opt2=None):
    for (b, beat, nm, d) in theme:
        m = midi(nm) + trans + 12 * octave
        velk = vel * (1.06 if beat in (0, 2) else 0.97) + float(arr.r.uniform(-vj, vj))
        dur = max(0.08, d * aug * arr.spb * legato)
        y = note(inst, m, dur, velk, opt)
        if opt2 is not None:
            y = y + note(inst, m, dur, velk, opt2) * 0.8
        arr.at(arr.t(bar0 + b, beat * aug), y, pan=pan, gain=gain, send=send, hum=hum)


def arp(arr, prog, inst, bar0=0, pattern=(0, 1, 2, 3, 2, 1), step=0.5, low=50, n=5, vel=0.48,
        pan=0.0, gain=1.0, send=0.28, gate=1.8, trans=0, octave=0, acc=(0,), hum=0.008, vj=0.06,
        aug=1.0, ring=None, opt=0.0):
    p = norm_prog(prog, len(prog))
    for (b, sb, db, sym) in spans(p):
        tones = voicing(sym, low + 12 * octave, n, trans)
        k = 0
        r = 0.0
        while r < db - 1e-9:
            idx = pattern[k % len(pattern)]
            m = tones[idx % len(tones)]
            dur = (ring if ring else step * arr.spb * gate)
            v = vel * (1.13 if any(abs(r - a) < 1e-6 for a in acc) else 1.0) + float(arr.r.uniform(-vj, vj))
            y = note(inst, m, dur * aug, v, opt)
            arr.at(arr.t(bar0 + b, sb + r * aug), y, pan=pan, gain=gain, send=send, hum=hum)
            k += 1
            r += step


def comp(arr, prog, inst, bar0=0, low=57, n=4, vel=0.42, beats=(0, 2), pan=0.0, gain=1.0,
         send=0.3, hold=0.9, roll=0.018, trans=0, hum=0.008, opt=0.0, octave=0):
    p = norm_prog(prog, len(prog))
    for (b, sb, db, sym) in spans(p):
        tones = voicing(sym, low + 12 * octave, n, trans)
        for bt in beats:
            # 只在该小节内的拍点触发；若是后半小节的和弦，也用相对拍点
            if bt >= db - 1e-9:
                continue
            for j, m in enumerate(tones):
                y = note(inst, m, db * hold * arr.spb, vel * (0.95 + 0.05 * j) + float(arr.r.uniform(-0.03, 0.03)), opt)
                arr.at(arr.t(bar0 + b, sb + bt) + j * roll, y, pan=pan + 0.12 * (j - (len(tones) - 1) / 2),
                       gain=gain, send=send, hum=hum)


def bassline(arr, prog, bar0=0, pattern=((0, 1.6, 0), (2, 1.4, 0)), vel=0.58, octave=2, trans=0,
             pan=0.0, gain=1.0, send=0.08, hum=0.006):
    p = norm_prog(prog, len(prog))
    for b in range(len(p)):
        for (beat, dur, off) in pattern:
            sym = chord_at(p, b, beat)
            m = bass_midi(sym, octave, trans) + off
            y = note('bass', m, dur * arr.spb, vel + float(arr.r.uniform(-0.03, 0.03)))
            arr.at(arr.t(bar0 + b, beat), y, pan=pan, gain=gain, send=send, hum=hum)


def pad(arr, prog, bar0=0, inst='pad', low=55, n=4, vel=0.36, pan=0.0, gain=1.0, send=0.34,
        trans=0, octave=0, gap=0.0, top=None, opt=0.0):
    p = norm_prog(prog, len(prog))
    for (b, sb, db, sym) in spans(p):
        tones = voicing(sym, low + 12 * octave, n, trans)
        if top:
            tones = tones + [midi(top) + trans]
        for j, m in enumerate(tones):
            y = note(inst, m, db * arr.spb + gap, vel, opt)
            arr.at(arr.t(bar0 + b, sb), y, pan=pan + (j - (len(tones) - 1) / 2) * 0.14, gain=gain, send=send)


def sparkle(arr, bar, beat, nm, inst='glock', vel=0.4, pan=0.2, send=0.4, gain=1.0, octave=0, trans=0, dur=1.6):
    arr.at(arr.t(bar, beat), note(inst, midi(nm) + trans + 12 * octave, dur, vel), pan=pan, send=send, gain=gain, hum=0.012)


# ---------------------------------------------------------------- 汐见町主题（D 大调，8 小节）
# (小节内, 拍, 音名, 时值拍)
THEME_A = [
    (0, 0.0, 'A4', 0.5), (0, 0.5, 'B4', 0.5), (0, 1.0, 'D5', 1.0), (0, 2.0, 'E5', 0.5), (0, 2.5, 'F#5', 1.5),
    (1, 0.0, 'E5', 1.0), (1, 1.0, 'D5', 0.5), (1, 1.5, 'C#5', 0.5), (1, 2.0, 'C#5', 1.0), (1, 3.0, 'A4', 1.0),
    (2, 0.0, 'B4', 0.5), (2, 0.5, 'D5', 0.5), (2, 1.0, 'F#5', 1.0), (2, 2.0, 'A5', 0.5), (2, 2.5, 'F#5', 1.5),
    (3, 0.0, 'E5', 1.0), (3, 1.0, 'D5', 1.0), (3, 2.0, 'B4', 1.0), (3, 3.0, 'D5', 1.0),
    (4, 0.0, 'A4', 0.5), (4, 0.5, 'D5', 0.5), (4, 1.0, 'E5', 1.0), (4, 2.0, 'F#5', 0.5), (4, 2.5, 'E5', 0.5), (4, 3.0, 'D5', 1.0),
    (5, 0.0, 'G5', 1.5), (5, 1.5, 'F#5', 0.5), (5, 2.0, 'E5', 1.0), (5, 3.0, 'B4', 1.0),
    (6, 0.0, 'F#5', 1.0), (6, 1.0, 'E5', 1.0), (6, 2.0, 'C#5', 2.0),
    (7, 0.0, 'D5', 2.5), (7, 2.5, 'F#5', 0.5), (7, 3.0, 'E5', 1.0),
]
THEME_B = [
    (0, 0.0, 'F#5', 0.5), (0, 0.5, 'F#5', 0.5), (0, 1.0, 'A5', 1.0), (0, 2.0, 'B5', 1.0), (0, 3.0, 'A5', 1.0),
    (1, 0.0, 'G5', 1.0), (1, 1.0, 'F#5', 0.5), (1, 1.5, 'E5', 0.5), (1, 2.0, 'D5', 1.0), (1, 3.0, 'E5', 1.0),
    (2, 0.0, 'F#5', 1.0), (2, 1.0, 'E5', 0.5), (2, 1.5, 'D5', 0.5), (2, 2.0, 'A4', 1.0), (2, 3.0, 'D5', 1.0),
    (3, 0.0, 'E5', 1.5), (3, 1.5, 'C#5', 0.5), (3, 2.0, 'E5', 1.0), (3, 3.0, 'A4', 1.0),
    (4, 0.0, 'F#5', 0.5), (4, 0.5, 'A5', 0.5), (4, 1.0, 'B5', 1.0), (4, 2.0, 'D6', 1.0), (4, 3.0, 'B5', 1.0),
    (5, 0.0, 'A5', 1.0), (5, 1.0, 'G5', 1.0), (5, 2.0, 'F#5', 1.0), (5, 3.0, 'E5', 1.0),
    (6, 0.0, 'G5', 1.0), (6, 1.0, 'F#5', 1.0), (6, 2.0, 'E5', 1.0), (6, 3.0, 'D5', 1.0),
    (7, 0.0, 'E5', 1.0), (7, 1.0, 'C#5', 1.0), (7, 2.0, 'E5', 2.0),
]

# 和弦进行
P_A = ['D', 'A/C#', 'Bm7', 'G', 'D/F#', 'Em7', 'A7sus4|A', 'D']
P_B = ['Bm7', 'G', 'D', 'A', 'Bm7', 'G', 'Em7', 'A7sus4|A']
# 小调重组（雨天 / 坏结局）：旋律仍用 THEME_A
P_AM = ['Bm7', 'A7', 'Bm7', 'G', 'D', 'Em7', 'A7sus4|A', 'Bm7']


def shift(theme, bars=8, beats=4):
    return [(b + bars, beat, nm, d) for (b, beat, nm, d) in theme]

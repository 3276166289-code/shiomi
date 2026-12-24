"""事件音 SFX 与界面音 UI。运行：py -3.10 sfx.py [名字...]"""
import os, sys, time
import numpy as np
from synthlib import *
from synthlib import _bandpass, _lowpass, _highpass

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'sfx')
OUT_UI = os.path.join(HERE, '..', 'ui')
os.makedirs(OUT, exist_ok=True)
os.makedirs(OUT_UI, exist_ok=True)

IR_S = make_ir(1.4, 0.32, 0.012, 5000, seed=21)
IR_M = make_ir(2.2, 0.5, 0.018, 4500, seed=22)


def nz(n, seed):
    return rng(seed).uniform(-1, 1, n)


def tt(n):
    return np.arange(n) / SR


def pk(y, p=0.7):
    m = np.max(np.abs(y))
    return (y * (p / m)).astype(np.float32) if m > 1e-9 else y.astype(np.float32)


def phase(f):
    return 2 * np.pi * np.cumsum(np.asarray(f, dtype=np.float64)) / SR


def mono(y):
    return np.asarray(y, dtype=np.float64)


def pan2(y, pan=0.5, r=0.0, ir=None, wet=0.18):
    """mono -> stereo with optional reverb"""
    y = np.asarray(y, dtype=np.float64)
    L = y * (1 - pan) * 1.3
    R = y * pan * 1.3
    out = np.vstack([L, R])
    if ir is not None and wet > 0:
        n = out.shape[1] + len(ir[0])
        w = np.zeros((2, n))
        for c in range(2):
            w[c] = signal.fftconvolve(out[c], ir[min(c, len(ir) - 1)], mode='full')
        o2 = np.zeros((2, n))
        o2[:, :out.shape[1]] += out
        o2 += w * wet
        out = o2
    return out


def add_at(out, y, t0, pan=0.5, gain=1.0):
    i = int(t0 * SR)
    if i >= out.shape[1]:
        return
    y = y[:out.shape[1] - i]
    out[0, i:i + len(y)] += y * (1 - pan) * 1.4 * gain
    out[1, i:i + len(y)] += y * pan * 1.4 * gain


# ================================================================== SFX
def shutter():
    """胶片单反：帘幕两声 + 弹簧余音"""
    n = int(0.42 * SR)
    out = np.zeros(n)
    for t0, v in ((0.0, 1.0), (0.085, 0.85)):
        i = int(t0 * SR)
        m = n - i
        t = tt(m)
        body = _bandpass(nz(m, 11 + int(t0 * 100)), 900, 3200, 2) * np.exp(-t / 0.022) * 0.9
        air = _highpass(nz(m, 12 + int(t0 * 100)), 2600, 2) * np.exp(-t / 0.007) * 0.7
        thunk = np.sin(2 * np.pi * 170 * t) * np.exp(-t / 0.02) * 0.5
        out[i:] += (body + air + thunk) * v
    t = tt(n)
    out += np.sin(2 * np.pi * (3600 * np.exp(-t / 0.2) + 2400) * t) * np.exp(-t / 0.06) * 0.06
    return pk(out, 0.72)


def chime():
    """店门风铃：玻璃 + 门吸轻响"""
    n = int(1.9 * SR)
    out = np.zeros((2, n))
    seq = [(0.0, 'E6', 0.55, 0.42), (0.11, 'A6', 0.45, 0.58), (0.24, 'E7', 0.30, 0.5), (0.42, 'B6', 0.20, 0.62)]
    for t0, nm, v, pan in seq:
        y = glock(midi(nm), 0.5, v, kind='glass').astype(np.float64) * 1.4
        add_at(out, y, t0, pan=pan)
    add_at(out, _bandpass(nz(int(0.06 * SR), 31), 1500, 5000, 1) * np.exp(-tt(int(0.06 * SR)) / 0.012) * 0.2, 0.0, pan=0.5)
    return pk(out, 0.6)


def cup():
    """瓷杯落碟 + 轻碰"""
    n = int(0.75 * SR)
    out = np.zeros((2, n))
    _clink(out, 0.0, 2320, 0.9, 0.48, 0.55)
    _clink(out, 0.0, 640, 0.5, 0.48, 0.09, partials=((1, 1), (1.8, 0.4)))
    _clink(out, 0.165, 2380, 0.38, 0.55, 0.45)
    _clink(out, 0.30, 2900, 0.14, 0.5, 0.3)
    return pk(out, 0.7)


def _clink(out, t0, f0, gain, pan=0.5, dur=0.5, partials=((1, 1), (2.32, 0.5), (3.8, 0.28), (5.1, 0.12))):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for r_, a_ in partials:
        if f0 * r_ < 15000:
            y += a_ * np.sin(2 * np.pi * f0 * r_ * t) * np.exp(-t / (dur * 0.16 / r_ ** 0.5))
    y[:int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    add_at(out, y * gain, t0, pan=pan)


def bubble():
    """水族馆气泡：上浮小三度"""
    n = int(1.3 * SR)
    out = np.zeros(n)
    for t0, f0, v, pan in [(0.0, 270, 0.9, 0.45), (0.19, 340, 0.8, 0.55), (0.41, 300, 0.75, 0.5),
                           (0.66, 420, 0.7, 0.6), (0.93, 360, 0.55, 0.45)]:
        ln = int(0.16 * SR)
        t = np.arange(ln) / SR
        f = f0 * (1 + 1.4 * t / 0.16) * (1 + 0.04 * np.sin(2 * np.pi * 28 * t))
        y = np.sin(phase(f)) * np.sin(np.pi * t / 0.16) ** 1.2 * v
        i = int(t0 * SR)
        out[i:i + ln] += y
    t = tt(n)
    out += _lowpass(nz(n, 41), 380, 2) * np.exp(-t / 0.4) * 0.10
    return pk(out, 0.62)


def heartbeat():
    """心跳：lub-dub ×2，第二次更轻"""
    n = int(1.0 * SR)
    out = np.zeros(n)
    t = tt(n)
    for t0, v, f0, f1, d in [(0.0, 1.0, 82, 46, 0.14), (0.17, 0.78, 74, 42, 0.15),
                             (0.50, 0.85, 82, 46, 0.14), (0.67, 0.62, 74, 42, 0.15)]:
        ln = int(0.34 * SR)
        tk = np.arange(ln) / SR
        f = f1 + (f0 - f1) * np.exp(-tk / 0.045)
        y = np.sin(phase(f)) * np.exp(-tk / d) * np.clip(tk / 0.006, 0, 1) * v
        y += _lowpass(nz(ln, int(t0 * 100) + 51), 180, 2) * np.exp(-tk / 0.05) * 0.22 * v
        i = int(t0 * SR)
        m = min(ln, n - i)
        out[i:i + m] += y[:m]
    return pk(out, 0.8)


def firework():
    """烟花：升空哨音 → 爆裂 → 噼啪余响"""
    n = int(3.4 * SR)
    out = np.zeros((2, n))
    # 升空
    ln = int(0.62 * SR)
    t = np.arange(ln) / SR
    f = 700 * np.exp(t * 1.55)
    wh = np.sin(phase(f)) * (0.15 + 0.85 * (t / 0.62) ** 1.5) * (1 - 0.3 * (t / 0.62) ** 12)
    wh += _bandpass(nz(ln, 61), 2000, 6000, 1) * 0.25 * (t / 0.62) ** 1.2
    add_at(out, wh * 0.35, 0.0, pan=0.42)
    # 爆裂
    tb = 0.64
    ln = int(1.6 * SR)
    t = np.arange(ln) / SR
    f = 46 + 60 * np.exp(-t / 0.05)
    boom = np.sin(phase(f)) * np.exp(-t / 0.24) * 1.1
    boom += _lowpass(nz(ln, 62), 260, 2) * np.exp(-t / 0.16) * 0.9
    boom += _bandpass(nz(ln, 63), 400, 2200, 1) * np.exp(-t / 0.055) * 0.7
    add_at(out, boom, tb, pan=0.5)
    # 噼啪
    r = rng(64)
    for _ in range(44):
        dt = r.uniform(0.03, 1.25)
        p = np.exp(-dt / 0.45) * r.uniform(0.3, 1.0)
        ln = int(r.uniform(0.02, 0.07) * SR)
        t = np.arange(ln) / SR
        y = _highpass(nz(ln, r.integers(1000)), 2200, 1) * np.exp(-t / (ln / SR * 0.3)) * p
        add_at(out, y * 0.5, tb + dt, pan=r.uniform(0.15, 0.85))
    # 尾音微光
    t = tt(n)
    tail = _bandpass(nz(n, 65), 3500, 9000, 1) * np.where(t > tb, np.exp(-(t - tb) / 0.55), 0) * 0.12
    out[0] += tail
    out[1] += tail * 0.9
    # 混响
    o2 = np.zeros_like(out)
    for c in range(2):
        w = signal.fftconvolve(out[c], IR_M[c], mode='full')[:n]
        o2[c] = out[c] + w * 0.22
    return pk(o2, 0.88)


def page():
    """翻页 / 相册翻动"""
    n = int(0.42 * SR)
    out = np.zeros(n)
    for t0, v, f1, f2 in [(0.0, 1.0, 1400, 5200), (0.13, 0.55, 1800, 4200)]:
        ln = int(0.2 * SR)
        t = np.arange(ln) / SR
        env = np.sin(np.pi * np.clip(t / 0.16, 0, 1)) ** 1.6
        y = _bandpass(nz(ln, int(t0 * 100) + 71), f1, f2, 1) * env
        y += _lowpass(nz(ln, 73), 500, 1) * env * 0.25
        i = int(t0 * SR)
        out[i:i + ln] += y * v
    return pk(out, 0.5)


def door_hinge():
    """2 秒木门推开：铰链吱呀 + 门止轻磕"""
    n = int(2.0 * SR)
    out = np.zeros((2, n))
    ln = int(1.72 * SR)
    t = np.arange(ln) / SR
    r = rng(81)
    wob = 1 + 0.04 * np.sin(2 * np.pi * 3.1 * t) + 0.02 * np.sin(2 * np.pi * 7.3 * t + 1)
    f = (150 + 95 * (t / 1.72) ** 0.8) * wob
    saw = 2 * ((phase(f) / (2 * np.pi)) % 1.0) - 1
    jit = 0.55 + 0.45 * _bandpass(r.uniform(-1, 1, ln), 3, 26, 1) * 4
    creak = _bandpass(saw * np.clip(jit, 0.1, 1.5), 320, 2300, 2)
    env = (0.15 + 0.85 * np.sin(np.pi * t / 1.72) ** 1.3)
    add_at(out, creak * env * 0.34, 0.0, pan=0.44)
    # 门止
    cl = int(0.25 * SR)
    tc = np.arange(cl) / SR
    latch = _bandpass(nz(cl, 82), 500, 1800, 2) * np.exp(-tc / 0.022) * 0.8 + np.sin(2 * np.pi * 128 * tc) * np.exp(-tc / 0.04) * 0.55
    add_at(out, latch, 1.70, pan=0.52)
    # 室内底噪起落
    t = tt(n)
    air = _lowpass(nz(n, 83), 500, 1) * np.sin(np.pi * np.clip(t / 2.0, 0, 1)) ** 2 * 0.06
    out[0] += air
    out[1] += air
    o2 = np.zeros_like(out)
    for c in range(2):
        w = signal.fftconvolve(out[c], IR_S[c], mode='full')[:n]
        o2[c] = out[c] + w * 0.12
    return pk(o2, 0.5)


def _step(dur, layers, seed=0):
    n = int(dur * SR)
    t = tt(n)
    out = np.zeros(n)
    for (filt, f1, f2, tau, g, atk) in layers:
        x = nz(n, seed + int(f1))
        if filt == 'lp':
            x = _lowpass(x, f1, 2)
        elif filt == 'hp':
            x = _highpass(x, f1, 2)
        elif filt == 'bp':
            x = _bandpass(x, f1, f2, 2)
        e = np.exp(-t / tau) * np.clip(t / atk, 0, 1)
        out += x * e * g
    return pk(out, 0.55)


def step_wood():
    n = int(0.28 * SR)
    t = tt(n)
    y = np.sin(phase(95 + 60 * np.exp(-t / 0.02))) * np.exp(-t / 0.05) * 0.9
    y += _bandpass(nz(n, 91), 280, 950, 2) * np.exp(-t / 0.028) * 0.8
    y += _bandpass(nz(n, 92), 1400, 3200, 1) * np.exp(-t / 0.01) * 0.25
    t2 = tt(int(0.09 * SR))
    y[int(0.045 * SR):int(0.045 * SR) + len(t2)] += np.sin(2 * np.pi * 210 * t2) * np.exp(-t2 / 0.018) * 0.12
    return pk(y, 0.5)


def step_stone():
    y = np.zeros(int(0.22 * SR))
    n = len(y)
    t = tt(n)
    y += _highpass(nz(n, 93), 1700, 2) * np.exp(-t / 0.011) * 0.8
    y += _bandpass(nz(n, 94), 900, 2400, 2) * np.exp(-t / 0.022) * 0.7
    y += np.sin(2 * np.pi * 170 * t) * np.exp(-t / 0.02) * 0.35
    return pk(y, 0.5)


def step_sand():
    n = int(0.32 * SR)
    t = tt(n)
    e = np.clip(t / 0.025, 0, 1) * np.exp(-np.clip(t - 0.025, 0, None) / 0.075)
    y = _lowpass(nz(n, 95), 1700, 2) * e * 0.9 + _bandpass(nz(n, 96), 2200, 5200, 1) * e * 0.18
    return pk(y, 0.42)


def cam_wind():
    """过片扳手：棘轮 6 响 + 弹簧回位"""
    n = int(0.6 * SR)
    out = np.zeros(n)
    for k in range(6):
        t0 = k * 0.068 + 0.004 * k * k
        ln = int(0.05 * SR)
        t = np.arange(ln) / SR
        f = 1900 + 130 * k
        y = _bandpass(nz(ln, 100 + k), f - 500, f + 1400, 2) * np.exp(-t / 0.007) * (0.7 + 0.08 * k)
        y += np.sin(2 * np.pi * (f * 0.62) * t) * np.exp(-t / 0.008) * 0.3
        i = int(t0 * SR)
        out[i:i + ln] += y[:min(ln, n - i)]
    ln = int(0.12 * SR)
    t = np.arange(ln) / SR
    zing = np.sin(phase(3200 * np.exp(-t / 0.2) + 1800)) * np.exp(-t / 0.04) * 0.18
    i = int(0.44 * SR)
    out[i:i + ln] += zing
    return pk(out, 0.62)


def cam_focus():
    """对焦马达：短促蜂鸣 + 合焦轻响"""
    n = int(0.42 * SR)
    t = tt(n)
    f = 96 + 26 * np.clip(t / 0.26, 0, 1)
    mot = (2 * ((phase(f) / (2 * np.pi)) % 1.0) - 1) * 0.5 + 0.5 * np.sin(phase(f * 2))
    env = np.clip(t / 0.03, 0, 1) * np.clip((0.27 - t) / 0.04, 0, 1)
    y = _bandpass(mot, 180, 2200, 2) * env * 0.45
    y += _bandpass(nz(n, 105), 1500, 4500, 1) * env * 0.12
    i = int(0.29 * SR)
    t2 = tt(n - i)
    y[i:] += np.sin(2 * np.pi * 1900 * t2) * np.exp(-t2 / 0.008) * 0.6 + np.sin(2 * np.pi * 180 * t2) * np.exp(-t2 / 0.02) * 0.5
    return pk(y, 0.5)


def rewind():
    """翻回相册 / 重拍：倒放钟琴 + 上升气流 + 落定的音"""
    n = int(1.8 * SR)
    out = np.zeros((2, n))
    # 倒放钟琴
    y = glock(midi('D6'), 1.4, 0.5, kind='musicbox').astype(np.float64)
    yr = y[::-1].copy()
    ln = len(yr)
    e = np.linspace(0, 1, ln) ** 1.6
    yr *= e
    add_at(out, yr * 0.8, 0.05, pan=0.42)
    y2 = glock(midi('A5'), 1.4, 0.4, kind='musicbox').astype(np.float64)[::-1].copy() * e
    add_at(out, y2 * 0.6, 0.22, pan=0.58)
    # 上升气流
    ln = int(1.3 * SR)
    t = np.arange(ln) / SR
    sw = _bandpass(nz(ln, 111), 500, 3800, 2)
    env = (t / 1.3) ** 2.4 * np.clip((1.3 - t) / 0.06, 0, 1)
    add_at(out, sw * env * 0.35, 0.1, pan=0.5)
    # 落定
    y3 = glock(midi('D6'), 1.2, 0.45, kind='glock').astype(np.float64)
    add_at(out, y3 * 0.8, 1.32, pan=0.5)
    o2 = np.zeros_like(out)
    for c in range(2):
        w = signal.fftconvolve(out[c], IR_M[c], mode='full')[:n]
        o2[c] = out[c] + w * 0.25
    return pk(o2, 0.62)


def gift_paper():
    """送礼：纸袋窸窣 + 温柔确认音"""
    n = int(1.0 * SR)
    out = np.zeros((2, n))
    r = rng(121)
    for k in range(7):
        t0 = r.uniform(0.0, 0.38)
        ln = int(r.uniform(0.05, 0.11) * SR)
        t = np.arange(ln) / SR
        y = _bandpass(nz(ln, 122 + k), 1400, 5200, 1) * np.sin(np.pi * t / (ln / SR)) ** 1.5 * r.uniform(0.25, 0.6)
        add_at(out, y, t0, pan=r.uniform(0.35, 0.65))
    g1 = glock(midi('D6'), 0.9, 0.4, kind='musicbox').astype(np.float64)
    g2 = glock(midi('A6'), 0.9, 0.32, kind='musicbox').astype(np.float64)
    add_at(out, g1 * 0.75, 0.40, pan=0.45)
    add_at(out, g2 * 0.65, 0.56, pan=0.55)
    o2 = np.zeros_like(out)
    for c in range(2):
        w = signal.fftconvolve(out[c], IR_S[c], mode='full')[:n]
        o2[c] = out[c] + w * 0.18
    return pk(o2, 0.55)


def ferris_start():
    """摩天轮：电机启动 + 轻吱呀 + 两音提示铃"""
    n = int(2.4 * SR)
    out = np.zeros((2, n))
    t = tt(n)
    f = 48 + 26 * np.clip(t / 1.1, 0, 1)
    hum = (2 * ((phase(f) / (2 * np.pi)) % 1.0) - 1) * 0.35 + np.sin(phase(f)) * 0.65
    env = np.clip(t / 0.25, 0, 1) * np.clip((2.4 - t) / 0.5, 0, 1)
    mot = _lowpass(hum, 240, 2) * env * 0.8
    mot += _bandpass(nz(n, 131), 180, 700, 1) * env * 0.28
    out[0] += mot
    out[1] += mot * 0.95
    # 轻吱呀
    ln = int(1.4 * SR)
    t2 = np.arange(ln) / SR
    cr = _bandpass(nz(ln, 132), 520, 1300, 2) * (3 * np.abs(_bandpass(nz(ln, 133), 2.5, 9, 1))) * np.sin(np.pi * t2 / 1.4) ** 2 * 0.25
    add_at(out, cr, 0.55, pan=0.6)
    # 提示铃
    for t0, nm, v, pan in [(0.14, 'A5', 0.4, 0.45), (0.46, 'E6', 0.36, 0.55)]:
        y = glock(midi(nm), 0.8, v, kind='glock').astype(np.float64) * 1.1
        add_at(out, y, t0, pan=pan)
    o2 = np.zeros_like(out)
    for c in range(2):
        w = signal.fftconvolve(out[c], IR_S[c], mode='full')[:n]
        o2[c] = out[c] + w * 0.14
    return pk(o2, 0.55)


def train():
    """列车经过：滚动轰鸣 + 轨缝咔嗒，近大远小"""
    n = int(3.6 * SR)
    out = np.zeros((2, n))
    t = tt(n)
    env = np.sin(np.pi * np.clip(t / 3.6, 0, 1)) ** 1.8
    for c in range(2):
        roll = _lowpass(nz(n, 141 + c), 260, 2) * 1.0 + _bandpass(nz(n, 143 + c), 260, 900, 1) * 0.45
        out[c] += roll * env * 0.9
    # 轨缝
    for k in range(9):
        t0 = 0.55 + k * 0.30
        p = np.exp(-((t0 - 1.8) / 1.1) ** 2)
        for dt, v in ((0.0, 1.0), (0.11, 0.8)):
            ln = int(0.09 * SR)
            tk = np.arange(ln) / SR
            y = _bandpass(nz(ln, int(t0 * 50) + 200 + int(dt * 100)), 380, 1500, 2) * np.exp(-tk / 0.02) * v
            y += np.sin(2 * np.pi * 74 * tk) * np.exp(-tk / 0.03) * 0.6 * v
            add_at(out, y * p * 0.75, t0 + dt, pan=0.42 + 0.12 * np.sin(k))
    # 风噪
    air = _bandpass(nz(n, 149), 900, 3800, 1) * env * 0.10
    out[0] += air
    out[1] += air * 0.9
    return pk(out, 0.6)


def vending():
    """自动贩卖机：按键音 + 罐子掉落"""
    n = int(1.0 * SR)
    out = np.zeros((2, n))
    ln = int(0.1 * SR)
    t = np.arange(ln) / SR
    beep = np.sign(np.sin(2 * np.pi * 1760 * t)) * 0.25
    beep = _lowpass(beep, 4200, 2) * np.clip(t / 0.005, 0, 1) * np.clip((0.09 - t) / 0.02, 0, 1)
    add_at(out, beep, 0.02, pan=0.5)
    # 罐落
    ln = int(0.35 * SR)
    t = np.arange(ln) / SR
    thud = np.sin(phase(85 + 70 * np.exp(-t / 0.02))) * np.exp(-t / 0.05) * 0.9
    thud += _bandpass(nz(ln, 151), 900, 3400, 1) * np.exp(-t / 0.03) * 0.55
    thud[int(0.07 * SR):] += (_bandpass(nz(ln - int(0.07 * SR), 152), 1200, 3800, 1) * np.exp(-np.arange(ln - int(0.07 * SR)) / 0.03) * 0.3)
    add_at(out, thud, 0.34, pan=0.48)
    whirr = _lowpass(nz(int(0.22 * SR), 153), 600, 1) * np.hanning(int(0.22 * SR)) * 0.3
    add_at(out, whirr, 0.13, pan=0.5)
    return pk(out, 0.55)


def register():
    """收银机：叮 + 抽屉"""
    n = int(0.55 * SR)
    out = np.zeros((2, n))
    for nm, v, pan in [('C7', 0.55, 0.5), ('G6', 0.3, 0.46)]:
        y = glock(midi(nm), 0.4, v, kind='glock').astype(np.float64) * 0.9
        add_at(out, y, 0.0, pan=pan)
    ln = int(0.2 * SR)
    t = np.arange(ln) / SR
    dr = np.sin(2 * np.pi * 120 * t) * np.exp(-t / 0.035) * 0.7 + _bandpass(nz(ln, 161), 600, 2200, 1) * np.exp(-t / 0.03) * 0.55
    add_at(out, dr, 0.15, pan=0.52)
    return pk(out, 0.55)


# ================================================================== UI
def ui_click():
    n = int(0.09 * SR)
    t = tt(n)
    f = 640 + 300 * np.exp(-t / 0.02)
    y = np.sin(phase(f)) * np.exp(-t / 0.02) * np.clip(t / 0.002, 0, 1)
    y += _bandpass(nz(n, 171), 1800, 5200, 1) * np.exp(-t / 0.004) * 0.25
    return pk(y, 0.45)


def ui_hover():
    n = int(0.06 * SR)
    t = tt(n)
    y = np.sin(2 * np.pi * 1320 * t) * np.exp(-t / 0.012) * np.clip(t / 0.003, 0, 1)
    return pk(y, 0.22)


def ui_select():
    n = int(0.3 * SR)
    out = np.zeros((2, n))
    add_at(out, glock(midi('E6'), 0.2, 0.3, kind='musicbox').astype(np.float64) * 1.2, 0.0, pan=0.46)
    add_at(out, glock(midi('A6'), 0.3, 0.34, kind='musicbox').astype(np.float64) * 1.2, 0.07, pan=0.54)
    return pk(out, 0.45)


def ui_phone_open():
    n = int(0.34 * SR)
    t = tt(n)
    env = np.sin(np.pi * np.clip(t / 0.24, 0, 1)) ** 1.5
    sw = _bandpass(nz(n, 181), 500, 4200, 2)
    f = 500 + 2600 * (t / 0.34) ** 1.5
    y = sw * env * 0.5 + np.sin(phase(f)) * env * 0.22
    tk = int(0.26 * SR)
    tk_t = tt(min(tk, n - tk))
    y[tk:tk + len(tk_t)] += np.sin(2 * np.pi * 1100 * tk_t) * np.exp(-tk_t / 0.012) * 0.5
    return pk(y, 0.42)


def ui_phone_close():
    n = int(0.3 * SR)
    t = tt(n)
    env = np.sin(np.pi * np.clip(t / 0.22, 0, 1)) ** 1.5
    f = 2900 - 2200 * (t / 0.3) ** 0.8
    y = _bandpass(nz(n, 182), 400, 3200, 2) * env * 0.45 + np.sin(phase(f)) * env * 0.22
    tk_t = tt(int(0.06 * SR))
    y[int(0.2 * SR):int(0.2 * SR) + len(tk_t)] += np.sin(2 * np.pi * 720 * tk_t) * np.exp(-tk_t / 0.012) * 0.5
    return pk(y, 0.42)


def ui_app_switch():
    n = int(0.13 * SR)
    t = tt(n)
    f = 760 + 640 * np.clip(t / 0.07, 0, 1)
    y = np.sin(phase(f)) * np.exp(-np.clip(t - 0.05, 0, None) / 0.025) * np.clip(t / 0.004, 0, 1)
    return pk(y, 0.34)


def ui_message():
    """澪发来消息：两音木琴叮咚"""
    n = int(0.65 * SR)
    out = np.zeros((2, n))
    add_at(out, glock(midi('A5'), 0.4, 0.42, kind='musicbox').astype(np.float64) * 1.4, 0.0, pan=0.47)
    add_at(out, glock(midi('D6'), 0.5, 0.46, kind='musicbox').astype(np.float64) * 1.4, 0.12, pan=0.53)
    o2 = np.zeros_like(out)
    for c in range(2):
        w = signal.fftconvolve(out[c], IR_S[c], mode='full')[:n]
        o2[c] = out[c] + w * 0.15
    return pk(o2, 0.5)


def ui_heart():
    n = int(0.55 * SR)
    out = np.zeros((2, n))
    ln = int(0.26 * SR)
    t = np.arange(ln) / SR
    th = np.sin(phase(47 + 36 * np.exp(-t / 0.04))) * np.exp(-t / 0.09) * np.clip(t / 0.005, 0, 1)
    add_at(out, th * 0.9, 0.0, pan=0.5)
    add_at(out, th[::-1][-ln:] * 0.55, 0.15, pan=0.5)
    add_at(out, glock(midi('E6'), 0.25, 0.26, kind='glock').astype(np.float64), 0.06, pan=0.45)
    add_at(out, glock(midi('A6'), 0.3, 0.28, kind='glock').astype(np.float64), 0.17, pan=0.55)
    return pk(out, 0.5)


def ui_save():
    n = int(0.6 * SR)
    out = np.zeros((2, n))
    add_at(out, glock(midi('A6'), 0.5, 0.34, kind='glock').astype(np.float64) * 1.3, 0.0, pan=0.5)
    add_at(out, glock(midi('E6'), 0.5, 0.22, kind='musicbox').astype(np.float64) * 1.3, 0.05, pan=0.44)
    o2 = np.zeros_like(out)
    for c in range(2):
        w = signal.fftconvolve(out[c], IR_S[c], mode='full')[:n]
        o2[c] = out[c] + w * 0.18
    return pk(o2, 0.42)


def ui_type():
    n = int(0.04 * SR)
    t = tt(n)
    y = _bandpass(nz(n, 191), 2200, 5200, 1) * np.exp(-t / 0.004)
    y += np.sin(2 * np.pi * 1900 * t) * np.exp(-t / 0.004) * 0.3
    return pk(y, 0.16)


def ui_transition():
    """幕间转场：上升气流 + 倒放铺底 + 落定钟音"""
    n = int(1.5 * SR)
    out = np.zeros((2, n))
    t = tt(n)
    ln = int(1.1 * SR)
    t1 = np.arange(ln) / SR
    sw1 = _bandpass(nz(ln, 201), 300, 2600, 2) * (t1 / 1.1) ** 2.0
    sw2 = _bandpass(nz(ln, 202), 900, 5200, 2) * (t1 / 1.1) ** 2.6
    add_at(out, sw1 * 0.5, 0.0, pan=0.38)
    add_at(out, sw2 * 0.36, 0.0, pan=0.62)
    # 倒放弦垫
    pd = strings(midi('D4'), 1.3, 0.5, attack=0.2, release=0.4).astype(np.float64)[::-1]
    pd2 = strings(midi('A4'), 1.3, 0.45, attack=0.2, release=0.4).astype(np.float64)[::-1]
    m = min(len(pd), len(pd2))
    pd = pd[:m]
    add_at(out, (pd + pd2[:m]) * np.linspace(0.2, 1, m) ** 1.4 * 0.4, 0.0, pan=0.5)
    # 落定
    add_at(out, glock(midi('D6'), 0.6, 0.36, kind='glock').astype(np.float64) * 1.2, 1.02, pan=0.5)
    add_at(out, glock(midi('A5'), 0.6, 0.26, kind='glock').astype(np.float64) * 1.2, 1.02, pan=0.42)
    o2 = np.zeros_like(out)
    for c in range(2):
        w = signal.fftconvolve(out[c], IR_M[c], mode='full')[:n]
        o2[c] = out[c] + w * 0.22
    return pk(o2, 0.5)


SFX = dict(shutter=shutter, chime=chime, cup=cup, bubble=bubble, heartbeat=heartbeat, firework=firework, page=page,
           door_hinge=door_hinge, step_wood=step_wood, step_stone=step_stone, step_sand=step_sand,
           cam_wind=cam_wind, cam_focus=cam_focus, rewind=rewind, gift_paper=gift_paper,
           ferris_start=ferris_start, train=train, vending=vending, register=register)

UI = dict(ui_click=ui_click, ui_hover=ui_hover, ui_select=ui_select, ui_phone_open=ui_phone_open,
          ui_phone_close=ui_phone_close, ui_app_switch=ui_app_switch, ui_message=ui_message, ui_heart=ui_heart,
          ui_save=ui_save, ui_transition=ui_transition, ui_type=ui_type)


def main():
    names = sys.argv[1:] or (list(SFX) + list(UI))
    for nm in names:
        fn = SFX.get(nm) or UI.get(nm)
        is_ui = nm in UI
        y = fn()
        p = os.path.join(OUT_UI if is_ui else OUT, ('%s.mp3' % nm))
        save(p, y)
        a = np.asarray(y)
        print('%-14s %5.2fs  peak %.2f  %5.1f KB' % (nm, a.shape[-1] / SR, np.max(np.abs(a)), os.path.getsize(p) / 1024), flush=True)


if __name__ == '__main__':
    main()

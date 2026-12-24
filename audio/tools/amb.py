"""环境音床（无缝循环）。运行：py -3.10 amb.py [名字...]"""
import os, sys, time
import numpy as np
from synthlib import *
from synthlib import _bandpass, _lowpass, _highpass

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'amb')
os.makedirs(OUT, exist_ok=True)


def N(n, seed):
    return rng(seed).uniform(-1, 1, n)


def T(n):
    return np.arange(n) / SR


def finish(a, xf, rms):
    a = np.asarray(a, dtype=np.float64)
    if a.ndim == 1:
        a = np.vstack([a, a])
    a = loop_xfade(a, xf)
    a = a - a.mean(axis=1, keepdims=True)
    r = np.sqrt(np.mean(a ** 2))
    a *= db(rms) / r
    pk = np.max(np.abs(a))
    if pk > 0.85:
        a *= 0.85 / pk
    return a.astype(np.float32)


def _wavetable(n, curve):
    """曲线展开成 [0,1] 循环包络"""
    return np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(curve)), curve)


def _rain_bed(n, seed, f1=1300, f2=7000, body=260, hiss=1.0, body_g=0.5, drop_p=0.5, drop_g=1.0):
    out = np.zeros((2, n))
    for c in range(2):
        x = _bandpass(N(n, seed + c), f1, f2, 2) * hiss
        x += _lowpass(N(n, seed + 10 + c), body, 2) * body_g
        out[c] = x
    # 稀疏雨滴
    r = rng(seed + 77)
    k = int(n / SR * 7 * drop_p)
    for _ in range(k):
        i = int(r.uniform(0, n - int(0.09 * SR)))
        f = r.uniform(1500, 3800)
        ln = int(0.05 * SR)
        t = np.arange(ln) / SR
        d = np.sin(2 * np.pi * f * (1 + 2.5 * t) * t) * np.exp(-t / 0.012) * r.uniform(0.04, 0.12) * drop_g
        ch = r.integers(0, 2)
        pan = r.uniform(0.15, 0.85)
        out[0, i:i + ln] += d * (1 - pan) * 1.4
        out[1, i:i + ln] += d * pan * 1.4
    return out


# ------------------------------------------------------------------ 室外
def sea(sec=12.0, xf=2.5, rms=-25.0):
    n = int((sec + xf) * SR)
    t = T(n)
    out = np.zeros((2, n))
    for c, ph in ((0, 0.0), (1, 0.45)):
        # 涌浪：周期约 6s，慢起快落
        w = 0.5 + 0.5 * np.sin(2 * np.pi * t / 6.0 + ph - np.pi / 2)
        env = 0.25 + 0.75 * w ** 2.2
        surf = _lowpass(N(n, 210 + c), 520, 2) * env
        foam = _bandpass(N(n, 220 + c), 1800, 6500, 2) * (0.10 + 0.55 * w ** 3.5)
        out[c] = surf * 1.0 + foam * 0.55
    # 低频厚度（两声道共用）
    low = _lowpass(N(n, 230), 110, 2) * 0.6
    out += low
    return finish(out, xf, rms)


def rain_out(sec=12.0, xf=2.5, rms=-24.0):
    n = int((sec + xf) * SR)
    out = _rain_bed(n, 310, 1300, 7200, 280, hiss=1.0, body_g=0.55, drop_p=0.9)
    # 轻微整体起伏
    t = T(n)
    for c in range(2):
        out[c] *= 0.92 + 0.08 * np.sin(2 * np.pi * t / 7.0 + c)
    return finish(out, xf, rms)


def rain_in(sec=12.0, xf=2.5, rms=-29.0):
    n = int((sec + xf) * SR)
    out = _rain_bed(n, 320, 900, 2600, 190, hiss=0.55, body_g=0.75, drop_p=0.45, drop_g=0.9)
    for c in range(2):
        out[c] = _lowpass(out[c], 2800, 2)
    return finish(out, xf, rms)


def cicada(sec=10.0, xf=2.0, rms=-28.0):
    n = int((sec + xf) * SR)
    t = T(n)
    out = np.zeros((2, n))
    for c, ph in ((0, 0.0), (1, 0.9)):
        a = _bandpass(N(n, 410 + c), 3600, 5200, 2) * (0.42 + 0.58 * (0.5 + 0.5 * np.sin(2 * np.pi * 41 * t + ph)) ** 2)
        b = _bandpass(N(n, 420 + c), 5600, 7800, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 43 * t + ph + 1.2)) ** 3 * 0.5
        d = _bandpass(N(n, 430 + c), 2500, 3200, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 21 * t + ph)) ** 2 * 0.35
        swell = 0.78 + 0.22 * np.sin(2 * np.pi * t / 9.0 + ph * 0.4)
        out[c] = (a * 0.50 + b * 0.30 + d * 0.55) * swell
    out += _lowpass(N(n, 440), 320, 2) * 0.55 + _bandpass(N(n, 445), 500, 1800, 1) * 0.30
    return finish(out, xf, rms)


def street(sec=12.0, xf=2.5, rms=-27.0):
    n = int((sec + xf) * SR)
    t = T(n)
    out = np.zeros((2, n))
    for c in range(2):
        wind = _lowpass(N(n, 510 + c), 380, 2) * (0.75 + 0.25 * np.sin(2 * np.pi * t / 11.0 + c * 0.7))
        far = _lowpass(N(n, 520 + c), 1500, 2) * (0.35 + 0.15 * np.sin(2 * np.pi * t / 5.5 + c))
        out[c] = wind * 0.8 + far * 0.36
    # 远处风铃 / 自行车铃，稀疏点缀
    r = rng(570)
    chimes = [(1.7, 'A6', 0.22, 0.25), (4.9, 'D7', 0.16, 0.7), (8.3, 'F#6', 0.18, 0.45), (10.9, 'A6', 0.12, 0.65)]
    for tt0, nm, v, pan in chimes:
        y = glass_recipe(nm, v, 1.8)
        i = int(tt0 * SR)
        L = min(len(y), n - i)
        out[0, i:i + L] += y[:L] * (1 - pan)
        out[1, i:i + L] += y[:L] * pan
    return finish(out, xf, rms)


def glass_recipe(nm, vel, dur=1.6):
    m = midi(nm)
    y = glock(m, dur, vel, kind='glass').astype(np.float64)
    y = np.concatenate([np.zeros(int(0.03 * SR)), y])
    return y


def night(sec=12.0, xf=2.5, rms=-27.0):
    n = int((sec + xf) * SR)
    out = np.zeros((2, n))
    for c in range(2):
        out[c] = _lowpass(N(n, 610 + c), 260, 2) * 0.7 + _bandpass(N(n, 620 + c), 700, 1600, 1) * 0.12
    r = rng(670)
    # 虫鸣：成组的脉冲
    for _ in range(26):
        t0 = r.uniform(0.2, sec + xf - 0.6)
        f = r.uniform(3900, 4600)
        ln = int(r.uniform(0.18, 0.5) * SR)
        t = np.arange(ln) / SR
        pulse = (0.5 + 0.5 * np.sin(2 * np.pi * r.uniform(38, 55) * t)) ** 3
        y = np.sin(2 * np.pi * f * t) * pulse * np.exp(-t / (ln / SR * 0.45)) * r.uniform(0.035, 0.09)
        i = int(t0 * SR)
        L = min(ln, n - i)
        pan = r.uniform(0.2, 0.8)
        out[0, i:i + L] += y[:L] * (1 - pan) * 1.6
        out[1, i:i + L] += y[:L] * pan * 1.6
    return finish(out, xf, rms)


def aqua(sec=10.0, xf=2.0, rms=-25.0):
    n = int((sec + xf) * SR)
    t = T(n)
    out = np.zeros((2, n))
    for c in range(2):
        hum = np.sin(2 * np.pi * 58 * t + c * 0.4) * 0.5 + np.sin(2 * np.pi * 116 * t + c) * 0.18
        water = _bandpass(N(n, 710 + c), 260, 1100, 2) * (0.72 + 0.28 * np.sin(2 * np.pi * t / 6.5 + c * 1.1))
        air = _bandpass(N(n, 720 + c), 2400, 6000, 1) * 0.16
        out[c] = hum * 0.55 + water * 0.9 + air
    out += _lowpass(N(n, 730), 140, 2) * 0.5
    # 气泡
    r = rng(770)
    for _ in range(22):
        t0 = r.uniform(0.1, sec + xf - 0.5)
        ln = int(r.uniform(0.12, 0.3) * SR)
        tt = np.arange(ln) / SR
        f0 = r.uniform(260, 520)
        f = f0 * (1 + 1.6 * tt / (ln / SR))
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / (ln / SR)) ** 1.5 * r.uniform(0.05, 0.11)
        i = int(t0 * SR)
        L = min(ln, n - i)
        pan = r.uniform(0.15, 0.85)
        out[0, i:i + L] += y[:L] * (1 - pan)
        out[1, i:i + L] += y[:L] * pan
    return finish(out, xf, rms)


def fest(sec=12.0, xf=2.5, rms=-24.0):
    n = int((sec + xf) * SR)
    t = T(n)
    out = np.zeros((2, n))
    for c, ph in ((0, 0.0), (1, 1.3)):
        m1 = 0.55 + 0.45 * np.sin(2 * np.pi * t / 5.3 + ph)
        m2 = 0.55 + 0.45 * np.sin(2 * np.pi * t / 2.9 + ph * 1.7 + 0.6)
        murmur = _bandpass(N(n, 810 + c), 280, 1300, 2) * (0.35 + 0.65 * m1 * m2)
        murmur += _bandpass(N(n, 815 + c), 1300, 2600, 1) * (0.25 + 0.35 * m1) * 0.5
        out[c] = murmur * 0.85
    out += _lowpass(N(n, 820), 180, 2) * 0.35
    # 拍子木 + 远处太鼓
    r = rng(870)
    for t0 in [1.2, 2.9, 4.7, 6.1, 8.4, 9.9, 11.3]:
        ln = int(0.07 * SR)
        tt = np.arange(ln) / SR
        y = _bandpass(N(ln, int(t0 * 100)), 1400, 3600, 2) * np.exp(-tt / 0.012) * 0.22
        i = int(t0 * SR)
        pan = r.uniform(0.2, 0.8)
        out[0, i:i + ln] += y * (1 - pan) * 1.6
        out[1, i:i + ln] += y * pan * 1.6
    for t0 in [0.4, 2.0, 3.8, 5.6, 7.4, 10.5]:
        y = taiko(0.5, 0.72, seed=int(t0 * 10)).astype(np.float64)
        y = _lowpass(y, 260, 2) * 0.9
        i = int(t0 * SR)
        L = min(len(y), n - i)
        out[0, i:i + L] += y[:L] * 0.6
        out[1, i:i + L] += y[:L] * 0.45
    return finish(out, xf, rms)


# ------------------------------------------------------------------ 室内
def _room_tone(n, seed, fc=240, hi=0.12, lvl=0.8):
    out = np.zeros((2, n))
    for c in range(2):
        out[c] = _lowpass(N(n, seed + c), fc, 2) * lvl + _bandpass(N(n, seed + 5 + c), 600, 2400, 1) * hi
    return out


def _clink(out, t0, f0, gain, pan=0.5, dur=0.5, partials=((1, 1), (2.32, 0.5), (3.8, 0.28), (5.1, 0.12))):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for r_, a_ in partials:
        if f0 * r_ < 15000:
            y += a_ * np.sin(2 * np.pi * f0 * r_ * t) * np.exp(-t / (dur * 0.18 / r_ ** 0.5))
    y[:int(0.0015 * SR)] *= np.linspace(0, 1, int(0.0015 * SR))
    y *= gain
    i = int(t0 * SR)
    L = min(n, out.shape[1] - i)
    out[0, i:i + L] += y[:L] * (1 - pan) * 1.4
    out[1, i:i + L] += y[:L] * pan * 1.4


def shop_cafe(sec=10.0, xf=2.0, rms=-30.0):
    n = int((sec + xf) * SR)
    t = T(n)
    out = _room_tone(n, 910, 230, 0.10, 0.8)
    for c in range(2):
        out[c] += _bandpass(N(n, 915 + c), 280, 1100, 2) * (0.3 + 0.2 * np.sin(2 * np.pi * t / 4.5 + c)) * 0.35
    # 蒸汽
    for t0 in [1.3, 5.8, 8.9]:
        ln = int(1.1 * SR)
        tt = np.arange(ln) / SR
        hiss = _bandpass(N(ln, int(t0 * 10)), 2600, 7000, 1) * np.sin(np.pi * tt / 1.1) ** 1.5 * 0.10
        i = int(t0 * SR)
        L = min(ln, n - i)
        out[0, i:i + L] += hiss[:L]
        out[1, i:i + L] += hiss[:L] * 0.9
    _clink(out, 2.6, 2150, 0.12, 0.35, 0.45)
    _clink(out, 2.78, 1980, 0.06, 0.36, 0.35)
    _clink(out, 7.4, 2420, 0.10, 0.68, 0.4)
    return finish(out, xf, rms)


def shop_sweet(sec=10.0, xf=2.0, rms=-30.0):
    n = int((sec + xf) * SR)
    out = _room_tone(n, 920, 250, 0.12, 0.75)
    for c in range(2):
        out[c] += _bandpass(N(n, 925 + c), 500, 1800, 1) * 0.10
    _clink(out, 1.9, 3100, 0.09, 0.3, 0.35)
    _clink(out, 4.3, 2700, 0.08, 0.72, 0.4)
    _clink(out, 4.5, 3300, 0.05, 0.7, 0.3)
    _clink(out, 8.1, 2950, 0.07, 0.55, 0.35)
    return finish(out, xf, rms)


def shop_books(sec=10.0, xf=2.0, rms=-33.0):
    n = int((sec + xf) * SR)
    out = _room_tone(n, 930, 200, 0.06, 0.7)
    r = rng(935)
    for t0 in [2.4, 6.3]:
        for k in range(3):
            ln = int(0.09 * SR)
            tt = np.arange(ln) / SR
            y = _bandpass(N(ln, int(t0 * 10) + k), 1600, 4200, 1) * np.exp(-tt / 0.025) * (0.10 - 0.02 * k)
            i = int((t0 + k * 0.085) * SR)
            L = min(ln, n - i)
            pan = r.uniform(0.3, 0.7)
            out[0, i:i + L] += y[:L] * (1 - pan) * 1.5
            out[1, i:i + L] += y[:L] * pan * 1.5
    return finish(out, xf, rms)


def shop_goods(sec=10.0, xf=2.0, rms=-30.0):
    n = int((sec + xf) * SR)
    out = _room_tone(n, 940, 260, 0.12, 0.72)
    # 布/衣料窸窣
    for t0 in [0.8, 3.5, 7.1]:
        ln = int(0.5 * SR)
        tt = np.arange(ln) / SR
        y = _bandpass(N(ln, int(t0 * 10)), 700, 2200, 1) * np.sin(np.pi * tt / 0.5) ** 2 * 0.12
        i = int(t0 * SR)
        L = min(ln, n - i)
        out[0, i:i + L] += y[:L] * 0.8
        out[1, i:i + L] += y[:L] * 0.7
    # 门铃叮咚（两次）
    for t0 in [2.2, 8.3]:
        for k, (nm, dt) in enumerate([('E6', 0.0), ('A6', 0.18)]):
            y = glock(midi(nm), 1.2, 0.16, kind='glass').astype(np.float64) * 0.5
            i = int((t0 + dt) * SR)
            L = min(len(y), n - i)
            out[0, i:i + L] += y[:L] * 0.55
            out[1, i:i + L] += y[:L] * 0.5
    return finish(out, xf, rms)


def shop_diner(sec=10.0, xf=2.0, rms=-29.0):
    n = int((sec + xf) * SR)
    out = _room_tone(n, 950, 240, 0.14, 0.75)
    for c in range(2):
        out[c] += _bandpass(N(n, 955 + c), 260, 900, 2) * 0.16
    _clink(out, 1.5, 1350, 0.09, 0.25, 0.3, partials=((1, 1), (2.76, 0.5), (5.4, 0.3)))
    _clink(out, 1.72, 1180, 0.06, 0.3, 0.25, partials=((1, 1), (2.76, 0.5), (5.4, 0.3)))
    _clink(out, 5.2, 1720, 0.08, 0.7, 0.32)
    _clink(out, 8.4, 1260, 0.07, 0.45, 0.3, partials=((1, 1), (2.76, 0.5), (5.4, 0.3)))
    return finish(out, xf, rms)


def station(sec=12.0, xf=2.5, rms=-29.0):
    n = int((sec + xf) * SR)
    t = T(n)
    out = _room_tone(n, 960, 220, 0.12, 0.72)
    for c, ph in ((0, 0.0), (1, 0.8)):
        hum = np.sin(2 * np.pi * 50 * t + ph) * 0.25 + np.sin(2 * np.pi * 100 * t + ph * 2) * 0.10
        air = _bandpass(N(n, 965 + c), 180, 700, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * t / 8.0 + ph)) * 0.6
        out[c] += hum * 0.45 + air
    # 发车铃（两音）
    for t0 in [3.0, 7.6]:
        for k, (nm, dt) in enumerate([('F#5', 0.0), ('A5', 0.3)]):
            y = glock(midi(nm), 1.4, 0.14, kind='glass').astype(np.float64) * 0.45
            i = int((t0 + dt) * SR)
            L = min(len(y), n - i)
            out[0, i:i + L] += y[:L] * 0.6
            out[1, i:i + L] += y[:L] * 0.5
    return finish(out, xf, rms)


AMB = dict(sea=sea, rain_out=rain_out, rain_in=rain_in, cicada=cicada, street=street, night=night, aqua=aqua, fest=fest,
           shop_cafe=shop_cafe, shop_sweet=shop_sweet, shop_books=shop_books, shop_goods=shop_goods,
           shop_diner=shop_diner, station=station)


def main():
    names = sys.argv[1:] or list(AMB)
    for nm in names:
        t0 = time.time()
        out = AMB[nm]()
        p = os.path.join(OUT, 'amb_%s.mp3' % nm)
        save(p, out)
        print('%-11s %5.1fs  peak %.2f  rms %5.1f dB  %5.1f KB  (%.1fs)' % (
            nm, out.shape[1] / SR, np.max(np.abs(out)), 20 * np.log10(np.sqrt(np.mean(out ** 2))),
            os.path.getsize(p) / 1024, time.time() - t0), flush=True)


if __name__ == '__main__':
    main()

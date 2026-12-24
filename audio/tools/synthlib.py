"""汐见町 · 音频合成库（纯 numpy/scipy，无外部采样）
日系清新钢琴/吉他音色：加法钢琴、Karplus-Strong 拨弦、Rhodes 电钢、弦乐垫、钟琴、八音盒、长笛、太鼓等。
"""
import numpy as np
from scipy import signal

SR = 44100

# ---------------------------------------------------------------- 基础
_NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    """'F#5' / 'Bb3' / 72 -> midi 号"""
    if isinstance(name, (int, np.integer)):
        return int(name)
    s = name.strip()
    pc = _NOTE[s[0].upper()]
    i = 1
    while i < len(s) and s[i] in '#b':
        pc += 1 if s[i] == '#' else -1
        i += 1
    octv = int(s[i:])
    return 12 * (octv + 1) + pc


def freq(m):
    return 440.0 * 2.0 ** ((m - 69) / 12.0)


def db(x):
    return 10.0 ** (x / 20.0)


def rng(seed):
    return np.random.default_rng(seed)


def _smooth(t, attack, release, n):
    e = np.ones(n)
    a = int(attack * SR)
    r = int(release * SR)
    if a > 0:
        a = min(a, n)
        e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if r > 0:
        r = min(r, n)
        e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e


def _lowpass(x, fc, order=2):
    fc = min(fc, SR * 0.45)
    sos = signal.butter(order, fc / (SR / 2), 'low', output='sos')
    return signal.sosfilt(sos, x)


def _highpass(x, fc, order=2):
    sos = signal.butter(order, fc / (SR / 2), 'high', output='sos')
    return signal.sosfilt(sos, x)


def _bandpass(x, f1, f2, order=2):
    f2 = max(f2, f1 * 1.4)
    sos = signal.butter(order, [f1 / (SR / 2), min(f2, SR * 0.45) / (SR / 2)], 'band', output='sos')
    return signal.sosfilt(sos, x)


# ---------------------------------------------------------------- 音色
def piano(m, dur, vel=0.7, bright=1.0, ring=None, seed=0, pedal=0.0):
    """加法钢琴：非谐泛音 + 双段衰减 + 击弦噪声。返回单声道。"""
    f = freq(m)
    tau0 = 2.6 * (261.6 / f) ** 0.52          # 低音余音长，高音短
    total = ring if ring is not None else max(dur + 0.9, tau0 * 3.4)
    total = min(total, 9.0)
    n = int(total * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    B = 0.00035 + 0.00035 * (f / 880.0)
    K = int(min(18, 11000.0 / f))
    for k in range(1, K + 1):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > 15000:
            break
        # 高次泛音随力度变亮
        a = (1.0 / k ** 1.25) * (0.55 + 0.45 * vel) ** (0.42 * (k - 1)) * (0.5 + 0.5 * bright) ** (k - 1)
        if k == 1:
            a *= 1.0
        tau = tau0 / (1 + 0.5 * (k - 1))
        env = 0.70 * np.exp(-t / (tau * 0.30)) + 0.30 * np.exp(-t / tau)
        y += a * env * np.sin(2 * np.pi * fk * t + 0.4 * k)
    # 轻微双弦拍频
    y += 0.35 * np.sin(2 * np.pi * f * 1.0018 * t) * np.exp(-t / (tau0 * 0.9))
    # 击弦噪声
    hn = int(0.012 * SR)
    if hn < n:
        r = rng(seed + m)
        ham = _bandpass(r.uniform(-1, 1, hn) * np.exp(-np.arange(hn) / (0.0018 * SR)), 600, min(3200, f * 4.5))
        y[:hn] += ham * 0.09 * vel
    # 起音
    a = int(0.0035 * SR)
    y[:a] *= np.linspace(0, 1, a) ** 0.6
    # 松键制音
    if pedal <= 0 and dur < total - 0.15:
        r = int(dur * SR)
        y[r:] *= np.exp(-np.arange(n - r) / (0.20 * SR))
    elif pedal > 0:
        r = int((dur + pedal) * SR)
        if r < n:
            y[r:] *= np.exp(-np.arange(n - r) / (0.25 * SR))
    return y * (0.22 * vel)


def piano_mellow(m, dur, vel=0.7, bright=0.92, ring=None, seed=0, pedal=0.0):
    """柔和传统钢琴：泛音衰减更陡、击弦噪声很轻、起音略缓，整体偏暖不刺耳。"""
    f = freq(m)
    tau0 = 2.8 * (261.6 / f) ** 0.50
    total = ring if ring is not None else max(dur + 1.0, tau0 * 3.2)
    total = min(total, 9.0)
    n = int(total * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    B = 0.00028 + 0.00026 * (f / 880.0)
    K = int(min(14, 7000.0 / f))
    b = bright
    for k in range(1, K + 1):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > 9000:
            break
        a = (1.0 / k ** 1.7) * (0.62 + 0.38 * vel) ** (0.36 * (k - 1)) * (b ** (k - 1)) * np.exp(-(k - 1) / 9.0)
        tau = tau0 / (1 + 0.38 * (k - 1))
        env = 0.55 * np.exp(-t / (tau * 0.35)) + 0.45 * np.exp(-t / tau)
        y += a * env * np.sin(2 * np.pi * fk * t + 0.25 * k)
    # 双弦轻微拍频（很轻）
    y += 0.22 * np.sin(2 * np.pi * f * 1.0012 * t + 0.7) * np.exp(-t / (tau0 * 0.85))
    # 极轻的毡槌触键声
    hn = int(0.008 * SR)
    if hn < n:
        r = rng(seed + m)
        ham = _bandpass(r.uniform(-1, 1, hn) * np.exp(-np.arange(hn) / (0.0018 * SR)), 450, min(2400, f * 4.0))
        y[:hn] += ham * 0.06 * vel
    # 起音（略缓）
    a = int(0.005 * SR)
    y[:a] *= np.linspace(0, 1, a) ** 1.3
    # 松键制音
    if pedal <= 0 and dur < total - 0.15:
        r0 = int(dur * SR)
        y[r0:] *= np.exp(-np.arange(n - r0) / (0.24 * SR))
    elif pedal > 0:
        r0 = int((dur + pedal) * SR)
        if r0 < n:
            y[r0:] *= np.exp(-np.arange(n - r0) / (0.28 * SR))
    y = _lowpass(y, 5200, 2)
    return y * (0.27 * vel)


def epiano(m, dur, vel=0.7, ring=None, trem=0.0, seed=0):
    """Rhodes 风电钢：调频 + 音叉泛音。"""
    f = freq(m)
    tau0 = 2.8 * (261.6 / f) ** 0.4
    total = ring if ring is not None else max(dur + 1.0, tau0 * 2.6)
    total = min(total, 8.0)
    n = int(total * SR)
    t = np.arange(n) / SR
    idx = (0.9 + 0.9 * vel) * np.exp(-t / (0.45 * tau0)) + 0.12
    car = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    tine = np.sin(2 * np.pi * f * 4.02 * t) * np.exp(-t / 0.09) * 0.16
    body = 0.5 * np.sin(2 * np.pi * 2 * f * t + 0.4) * np.exp(-t / (0.55 * tau0))
    env = 0.62 * np.exp(-t / (tau0 * 0.38)) + 0.38 * np.exp(-t / tau0)
    y = (car * env + tine + body * 0.25)
    if trem > 0:
        y *= 1 - trem * 0.5 * (1 + np.sin(2 * np.pi * 4.6 * t + 0.3))
    a = int(0.004 * SR)
    y[:a] *= np.linspace(0, 1, a) ** 0.7
    if dur < total - 0.15:
        r = int(dur * SR)
        y[r:] *= np.exp(-np.arange(n - r) / (0.22 * SR))
    return y * (0.16 * vel)


def _ks(f, dur, vel, bright, tau, seed, exc_lp, release=0.12, body=0.0):
    """Karplus-Strong 块处理拨弦，带小数延迟校音。"""
    D_exact = SR / f
    D = max(2, int(round(D_exact)))
    r = rng(seed)
    exc = r.uniform(-1, 1, D)
    # 拨弦位置梳状滤波 + 亮度低通
    pos = max(1, int(D * 0.22))
    exc = np.concatenate([exc[:pos], exc[pos:] - 0.75 * exc[:-pos]])
    w = bright
    for _ in range(int(exc_lp)):
        exc = (1 - w) * exc + w * np.roll(exc, 1)
    total = dur + release * 4
    nblk = int(total * SR / D) + 2
    g = np.exp(-D / (tau * SR))
    out = []
    prev = exc.copy()
    prev1 = np.roll(exc, 1)
    for b in range(nblk):
        if b == 0:
            out.append(prev)
            continue
        nb = g * (0.5 * prev + 0.5 * prev1)
        # 每块轻微低通（高频更快衰减）
        nb = 0.5 * nb + 0.5 * np.concatenate([[prev[-1]], nb[:-1]])
        out.append(nb)
        prev1 = prev
        prev = nb
    y = np.concatenate(out)
    # 小数延迟校音
    ratio = D_exact / D
    nn = int(len(y) / ratio)
    y = np.interp(np.arange(nn) * ratio, np.arange(len(y)), y)
    y = y[:int(total * SR)]
    if body > 0:
        y = y + body * _bandpass(y, 110, 260, 2)
    n = len(y)
    # 松弦
    r0 = int(dur * SR)
    if r0 < n:
        y[r0:] *= np.exp(-np.arange(n - r0) / (release * SR))
    a = int(0.002 * SR)
    y[:a] *= np.linspace(0, 1, a)
    y = _highpass(y, 60, 2)
    return y * (0.20 * vel)


def guitar(m, dur=1.2, vel=0.7, kind='nylon', seed=0):
    """钢弦/尼龙木吉他。"""
    f = freq(m)
    if kind == 'nylon':
        return _ks(f, dur, vel * 0.95, bright=0.42, tau=max(0.5, 1.9 * (196 / f) ** 0.4), seed=seed + m,
                   exc_lp=2, release=0.09, body=0.55)
    if kind == 'steel':
        return _ks(f, dur, vel, bright=0.55, tau=max(0.6, 2.6 * (196 / f) ** 0.4), seed=seed + m,
                   exc_lp=1, release=0.10, body=0.35)
    if kind == 'koto':       # 祭典拨弦：亮、短
        return _ks(f, dur, vel, bright=0.78, tau=max(0.35, 1.2 * (196 / f) ** 0.3), seed=seed + m,
                   exc_lp=1, release=0.06, body=0.2)
    return _ks(f, dur, vel, bright=0.6, tau=1.5, seed=seed + m, exc_lp=1)


def bass(m, dur, vel=0.7):
    f = freq(m)
    n = int((dur + 0.25) * SR)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(2 * np.pi * 2 * f * t + 0.2) + 0.10 * np.sin(2 * np.pi * 3 * f * t)
    env = (0.55 * np.exp(-t / (0.9 + 1.2 / f * 6)) + 0.45) * np.exp(-t / (1.6 + dur))
    a = int(0.012 * SR)
    env[:a] *= np.linspace(0, 1, a)
    r = int(dur * SR)
    env[r:] *= np.exp(-np.arange(n - r) / (0.08 * SR))
    return y * env * (0.20 * vel)


def strings(m, dur, vel=0.5, attack=0.45, release=0.9, bright=1.0, detune=3, vib=0.0025, seed=0):
    """弦乐合奏垫：多声部微失谐锯齿加法。"""
    f = freq(m)
    n = int((dur + release) * SR)
    t = np.arange(n) / SR
    r = rng(seed + m)
    y = np.zeros(n)
    offsets = np.linspace(-detune, detune, detune * 2 + 1) / 1000.0 * 1.6
    vibsig = 1 + vib * np.sin(2 * np.pi * 4.7 * t + r.uniform(0, 6)) * np.clip(t / 0.8, 0, 1)
    K = int(min(14, 7000.0 / f))
    for j, d in enumerate(offsets):
        ph0 = r.uniform(0, 6)
        ff = f * (1 + d)
        for k in range(1, K + 1):
            a = (1.0 / k ** (1.75 - 0.35 * bright * vel)) * np.exp(-k * f / (3600 + 800 * bright))
            y += a * np.sin(2 * np.pi * ff * k * t * vibsig + ph0 * k)
    y /= len(offsets)
    y = _lowpass(y, 3200 + 1800 * bright, 2)
    env = _smooth(t, attack, release, n)
    return y * env * (0.11 * vel)


def glock(m, dur=2.0, vel=0.7, seed=0, kind='bell'):
    """钟琴 / 八音盒 / 玻璃风铃。"""
    f = freq(m)
    if kind == 'musicbox':
        ratios = [1, 2.0, 3.01, 4.2, 5.4]
        amps = [1, 0.35, 0.16, 0.07, 0.03]
        taus = [0.55, 0.28, 0.16, 0.09, 0.06]
        tau_scale = (880 / f) ** 0.35
        n = int(min(dur + 0.6, 3.5) * SR)
    elif kind == 'glass':
        ratios = [1, 2.76, 5.4, 8.93]
        amps = [1, 0.32, 0.14, 0.05]
        taus = [1.4, 0.7, 0.35, 0.2]
        tau_scale = (1200 / f) ** 0.4
        n = int(min(dur + 1.2, 4.0) * SR)
    else:
        ratios = [1, 2.756, 5.404, 8.933]
        amps = [1, 0.42, 0.2, 0.09]
        taus = [1.7, 0.75, 0.38, 0.22]
        tau_scale = (880 / f) ** 0.4
        n = int(min(dur + 1.0, 4.0) * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for r_, a_, tau_ in zip(ratios, amps, taus):
        fr = f * r_ * (1 + 0.0008 * r_)
        if fr < 17000:
            y += a_ * np.sin(2 * np.pi * fr * t) * np.exp(-t / (tau_ * tau_scale))
    y[:int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return y * (0.17 * vel)


def flute(m, dur, vel=0.7, seed=0):
    """长笛/篠笛：正弦+气声+延迟颤音。"""
    f = freq(m)
    n = int((dur + 0.25) * SR)
    t = np.arange(n) / SR
    r = rng(seed + m)
    vib = 1 + 0.006 * np.clip((t - 0.18) / 0.4, 0, 1) * np.sin(2 * np.pi * 5.4 * t + 0.2)
    ph = 2 * np.pi * f * np.cumsum(vib) / SR
    y = np.sin(ph) + 0.30 * np.sin(2 * ph + 0.3) + 0.10 * np.sin(3 * ph) + 0.04 * np.sin(4 * ph)
    breath = _bandpass(r.uniform(-1, 1, n), f * 1.6, min(f * 4.5, 9000), 2)
    env = _smooth(t, 0.07, 0.22, n) * (0.82 + 0.18 * np.clip(t / 0.3, 0, 1))
    return (y * 0.8 + breath * 0.22) * env * (0.14 * vel)


def taiko(vel=1.0, pitch=1.0, seed=0):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f0 = 92 * pitch
    fr = f0 * (0.6 + 0.4 * np.exp(-t / 0.05)) + 0.55 * np.exp(-t / 0.03) * 10
    ph = 2 * np.pi * np.cumsum(fr) / SR
    y = np.sin(ph) * np.exp(-t / 0.16)
    r = rng(seed)
    thump = _lowpass(r.uniform(-1, 1, n), 320, 2) * np.exp(-t / 0.045) * 1.4
    click = _bandpass(r.uniform(-1, 1, n), 900, 3500, 1) * np.exp(-t / 0.006) * 0.35
    y = y + thump + click
    y[:int(0.0015 * SR)] *= np.linspace(0, 1, int(0.0015 * SR))
    return np.tanh(y * 1.4) * (0.36 * vel)


def shaker(vel=0.6, dur=0.09, seed=0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    r = rng(seed)
    y = _highpass(r.uniform(-1, 1, n), 5200, 2)
    env = np.exp(-t / (dur * 0.35)) * np.clip(t / 0.004, 0, 1)
    return y * env * (0.10 * vel)


def rim(vel=0.6, seed=0):
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    r = rng(seed)
    y = _bandpass(r.uniform(-1, 1, n), 1400, 4200, 2) * np.exp(-t / 0.018)
    return y * (0.16 * vel)


# ---------------------------------------------------------------- 混音/空间
def make_ir(seconds=2.2, tau=0.55, predelay=0.018, lp=5200, seed=7, width=1.0):
    """合成混响脉冲响应（立体声）。"""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    r = rng(seed)
    ir = np.zeros((2, n))
    for c in range(2):
        x = r.uniform(-1, 1, n) * np.exp(-t / tau)
        x = _lowpass(x, lp, 2)
        x[:int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
        ir[c] = x
    # 初期反射加宽
    pd = int(predelay * SR)
    ir = np.concatenate([np.zeros((2, pd)), ir], axis=1)
    ir /= np.sqrt(np.sum(ir ** 2, axis=1, keepdims=True)).mean()
    return ir


class Mix:
    def __init__(self, seconds, loop=False, tail=0.0):
        self.loop = loop
        self.loop_n = int(seconds * SR)
        self.n = self.loop_n + int(tail * SR)
        self.dry = np.zeros((2, self.n))
        self.send = np.zeros((2, self.n))

    def add(self, y, t, pan=0.0, gain=1.0, send=0.25):
        i = int(round(t * SR))
        if i >= self.n or i + len(y) <= 0:
            return
        if i < 0:
            y = y[-i:]
            i = 0
        y = y[:self.n - i]
        th = (pan + 1) * np.pi / 4
        gl, gr = np.cos(th) * gain, np.sin(th) * gain
        self.dry[0, i:i + len(y)] += y * gl
        self.dry[1, i:i + len(y)] += y * gr
        if send > 0:
            self.send[0, i:i + len(y)] += y * gl * send
            self.send[1, i:i + len(y)] += y * gr * send

    def render(self, ir=None, rms_target=-19.0, peak_ceiling=0.92, wet=1.0, fold_tail=None):
        out = self.dry.copy()
        if ir is not None:
            for c in range(2):
                w = signal.fftconvolve(self.send[c], ir[min(c, len(ir) - 1)], mode='full')[:self.n]
                out[c] += w * wet
        if self.loop:
            res = out[:, :self.loop_n].copy()
            ft = fold_tail if fold_tail is not None else self.n - self.loop_n
            if ft > 0:
                tail = out[:, self.loop_n:self.loop_n + int(ft * SR)]
                L = min(tail.shape[1], res.shape[1])
                res[:, :L] += tail[:, :L]
            out = res
        # 去直流
        out = out - out.mean(axis=1, keepdims=True)
        rms = np.sqrt(np.mean(out ** 2))
        if rms > 1e-9:
            out *= db(rms_target) / rms
        pk = np.max(np.abs(out))
        if pk > peak_ceiling:
            # 软限幅
            k = peak_ceiling
            a = np.abs(out) / (k * 1.35)
            out = np.sign(out) * k * 1.35 * (a - a ** 3 / 3 + a ** 5 / 5)  # 近似 tanh
            out = np.where(np.abs(out) > k, np.sign(out) * k * 0.999, out)
        return out.astype(np.float32)


def save(path, audio):
    import soundfile as sf
    a = np.asarray(audio, dtype=np.float32)
    if a.ndim == 2:
        a = a.T
    a = np.ascontiguousarray(a)
    if path.endswith('.mp3'):
        sf.write(path, a, SR, format='MP3', subtype='MPEG_LAYER_III')
    elif path.endswith('.flac'):
        sf.write(path, a, SR, format='FLAC', subtype='PCM_16')
    else:
        sf.write(path, a, SR, subtype='PCM_16')


def norm_peak(a, peak=0.7):
    m = np.max(np.abs(a))
    return a * (peak / m) if m > 1e-9 else a


def fade(a, fi=0.005, fo=0.02):
    n = a.shape[-1]
    e = np.ones(n)
    x = int(fi * SR)
    y = int(fo * SR)
    if x > 0:
        e[:x] = np.linspace(0, 1, x) ** 2
    if y > 0:
        e[-y:] *= np.linspace(1, 0, y) ** 2
    return a * e


def loop_xfade(a, xf=1.5):
    """把结尾 xf 秒交叉淡入到开头，返回无缝循环（立体声/单声道均可）。"""
    n = a.shape[-1]
    m = int(xf * SR)
    out = a[..., :n - m].copy()
    t = np.linspace(0, 1, m)
    out[..., :m] = a[..., :m] * np.sin(t * np.pi / 2) + a[..., n - m:] * np.cos(t * np.pi / 2)
    return out

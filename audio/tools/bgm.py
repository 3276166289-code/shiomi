"""汐见町 BGM 曲目（日系清新 钢琴/吉他）草稿。运行：py -3.10 bgm.py [名字...]"""
import os, sys, time
import numpy as np
from compose import *
from synthlib import rim, shaker, taiko

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'bgm')
os.makedirs(OUT, exist_ok=True)

IR_ROOM = make_ir(1.7, 0.42, 0.014, 7200, seed=11)
IR_WARM = make_ir(2.2, 0.55, 0.018, 5800, seed=12)
IR_HALL = make_ir(2.5, 0.62, 0.022, 7200, seed=13)
IR_DARK = make_ir(3.2, 0.85, 0.030, 4400, seed=14)


# ------------------------------------------------------------ 1 标题 / 开场
def title():
    a = Arr(84, 32, rms=-19.0, ir=IR_HALL, wet=1.0, seed=101)
    p = P_A + P_A + P_B + P_A
    pad(a, p, 0, 'pad', low=55, n=4, vel=0.30, gain=0.9)
    # 0-7 钢琴分解引子
    arp(a, P_A, 'piano', 0, pattern=(0, 1, 2, 3, 2, 1, 2, 1), step=0.5, low=45, n=5, vel=0.30,
        pan=-0.15, gate=2.4, acc=(0, 2))
    lead(a, THEME_A, 'piano', 4, vel=0.66, pan=0.05, gain=1.0)
    # 8-15 A：木吉他分解 + 钢琴主旋律
    arp(a, P_A, 'nylon', 8, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.42, pan=0.28)
    lead(a, THEME_A, 'piano', 8, vel=0.70, pan=0.02)
    lead(a, THEME_A, 'glock', 8, vel=0.26, pan=0.3, octave=1, send=0.45, legato=1.6, gain=0.8)
    bassline(a, P_A, 8, pattern=((0, 1.8, 0), (2, 1.6, 0)), vel=0.52)
    # 16-23 B
    arp(a, P_B, 'nylon', 16, pattern=(0, 2, 1, 3, 2, 4, 3, 2), step=0.5, low=50, n=5, vel=0.44, pan=0.28)
    lead(a, THEME_B, 'piano', 16, vel=0.70, pan=0.0)
    lead(a, THEME_B, 'glock', 16, vel=0.24, pan=0.32, octave=1, send=0.45, legato=1.6, gain=0.8)
    bassline(a, P_A, 16, pattern=((0, 1.8, 0), (2, 1.6, 0)), vel=0.52)
    # 24-31 A 收束
    arp(a, P_A, 'nylon', 24, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.42, pan=0.28)
    lead(a, THEME_A, 'piano', 24, vel=0.68, pan=0.02)
    bassline(a, P_A, 24, pattern=((0, 1.8, 0), (2, 1.6, 0)), vel=0.50)
    for b, beat, nm in [(3, 3.5, 'A6'), (7, 3.0, 'D7'), (15, 3.5, 'A6'), (23, 2.5, 'F#6'), (31, 3.0, 'D7')]:
        sparkle(a, b, beat, nm, vel=0.26, pan=0.3)
    return a


# ------------------------------------------------------------ 2 主街·午后
def street():
    a = Arr(104, 32, rms=-19.0, ir=IR_HALL, wet=0.95, seed=102)
    p = P_A + P_A + P_B + P_A
    arp(a, p, 'nylon', 0, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.44, pan=0.26)
    arp(a, p, 'steel', 0, pattern=(0, 4, 3, 4, 2, 4, 3, 4), step=1.0, low=52, n=5, vel=0.24, pan=-0.34, gate=0.9, acc=(0, 2, 4))
    lead(a, THEME_A, 'piano', 0, vel=0.68, pan=0.0)
    lead(a, THEME_A, 'piano', 8, vel=0.72, pan=0.0)
    lead(a, THEME_A, 'glock', 8, vel=0.24, pan=0.32, octave=1, send=0.45, legato=1.6, gain=0.8)
    lead(a, THEME_B, 'piano', 16, vel=0.72, pan=0.0)
    lead(a, THEME_B, 'glock', 16, vel=0.24, pan=0.32, octave=1, send=0.45, legato=1.6, gain=0.8)
    lead(a, THEME_A, 'piano', 24, vel=0.70, pan=0.0)
    pad(a, p, 0, 'pad', low=55, n=4, vel=0.30, gain=0.9)
    bassline(a, p, 0, pattern=((0, 1.4, 0), (1.5, 0.7, 0), (2, 1.4, 0), (3.5, 0.5, 7)), vel=0.55)
    # 轻沙锤 8 分
    for bar in range(32):
        for i in range(8):
            v = 0.34 if i % 2 == 0 else 0.22
            a.at(a.t(bar, i * 0.5), shaker(v, 0.075, seed=bar * 8 + i).astype(np.float32), pan=0.22, send=0.18, hum=0.004)
    for b, beat, nm in [(7, 3.5, 'A6'), (15, 3.0, 'D7'), (23, 3.5, 'A6'), (31, 3.0, 'D7')]:
        sparkle(a, b, beat, nm, vel=0.24, pan=0.3)
    return a


# ------------------------------------------------------------ 3 咖啡店
def cafe():
    a = Arr(76, 24, rms=-19.5, ir=IR_ROOM, wet=1.0, seed=103)
    p = P_A + P_A + P_B
    comp(a, p, 'piano_soft', 0, low=57, n=4, vel=0.29, beats=(0, 2), hold=1.15, pan=-0.18, send=0.32)
    arp(a, p, 'nylon', 0, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.40, pan=0.26)
    lead(a, THEME_A, 'piano', 0, vel=0.58, pan=0.02, legato=1.0)
    lead(a, THEME_A, 'piano', 8, vel=0.62, pan=0.02, legato=1.0)
    lead(a, THEME_A, 'glock', 8, vel=0.22, pan=0.3, octave=1, send=0.45, legato=1.6, gain=0.75)
    lead(a, THEME_B, 'piano', 16, vel=0.62, pan=0.02, legato=1.0)
    pad(a, p, 0, 'pad', low=55, n=4, vel=0.27, gain=0.85)
    bassline(a, p, 0, pattern=((0, 1.9, 0), (2, 1.7, 0)), vel=0.48)
    for bar in range(24):
        for i in range(8):
            v = 0.30 if i % 4 == 0 else (0.20 if i % 2 == 0 else 0.12)
            a.at(a.t(bar, i * 0.5), shaker(v, 0.08, seed=bar * 8 + i + 50).astype(np.float32), pan=0.3, send=0.2, hum=0.005)
    for b, beat, nm in [(7, 2.5, 'A6'), (15, 3.5, 'D7'), (23, 2.5, 'F#6')]:
        sparkle(a, b, beat, nm, vel=0.22, pan=0.32)
    return a


# ------------------------------------------------------------ 4 甜品店
def cake():
    a = Arr(108, 32, rms=-19.0, ir=IR_ROOM, wet=0.9, seed=104)
    p = P_A + P_A + P_B + P_A
    arp(a, p, 'nylon', 0, pattern=(0, 2, 1, 3, 2, 4, 3, 2), step=0.5, low=52, n=5, vel=0.44, pan=0.28, gate=1.15)
    lead(a, THEME_A, 'piano', 0, vel=0.66, legato=0.74, pan=0.0)
    lead(a, THEME_A, 'glock', 0, vel=0.26, pan=0.3, octave=1, send=0.4, legato=1.5, gain=0.85)
    lead(a, THEME_A, 'piano', 8, vel=0.70, legato=0.74, pan=0.0)
    lead(a, THEME_A, 'glock', 8, vel=0.26, pan=0.3, octave=1, send=0.4, legato=1.5, gain=0.85)
    lead(a, THEME_B, 'piano', 16, vel=0.70, legato=0.78, pan=0.0)
    lead(a, THEME_A, 'piano', 24, vel=0.68, legato=0.74, pan=0.0)
    lead(a, THEME_A, 'glock', 24, vel=0.24, pan=0.3, octave=1, send=0.4, legato=1.5, gain=0.85)
    pad(a, p, 0, 'pad', low=57, n=4, vel=0.27, gain=0.85)
    bassline(a, p, 0, pattern=((0, 1.3, 0), (2, 1.1, 0), (3, 0.7, 7)), vel=0.55)
    for bar in range(32):
        for i in range(8):
            v = 0.34 if i % 2 == 0 else 0.18
            a.at(a.t(bar, i * 0.5), shaker(v, 0.07, seed=bar * 8 + i + 99).astype(np.float32), pan=0.26, send=0.16, hum=0.004)
        for bt in (1, 3):
            a.at(a.t(bar, bt), rim(0.5, seed=bar * 3 + bt).astype(np.float32), pan=-0.24, send=0.2, hum=0.004)
    return a


# ------------------------------------------------------------ 5 夜·初遇当晚
def night():
    a = Arr(70, 24, rms=-20.0, ir=IR_DARK, wet=1.05, seed=105)
    p = P_B + P_B + P_A
    lead(a, THEME_B, 'piano_soft', 0, vel=0.50, pan=0.04, legato=1.0)
    lead(a, THEME_B, 'piano_soft', 8, vel=0.53, pan=0.04, legato=1.0)
    lead(a, THEME_B, 'piano', 8, vel=0.36, pan=-0.12, octave=-1, legato=1.0)
    lead(a, THEME_A, 'piano_soft', 16, vel=0.53, pan=0.04, legato=1.0)
    lead(a, THEME_A, 'piano', 16, vel=0.34, pan=-0.12, octave=-1, legato=1.0)
    pad(a, p, 0, 'pad', low=50, n=4, vel=0.34, gain=0.95)
    arp(a, p, 'piano', 0, pattern=(0, 1, 2, 1), step=1.0, low=45, n=5, vel=0.26, pan=-0.2, gate=3.2, acc=(0,), octave=0)
    bassline(a, p, 0, pattern=((0, 3.4, 0),), vel=0.44)
    for bar, beat, nm in [(3, 2.5, 'F#6'), (7, 3.0, 'A6'), (11, 2.0, 'D7'), (15, 2.5, 'A6'), (19, 3.0, 'F#6'), (23, 2.0, 'D7')]:
        sparkle(a, bar, beat, nm, inst='glass', vel=0.24, pan=0.3, send=0.5)
    return a


# ------------------------------------------------------------ 6 旧书店
def books():
    a = Arr(74, 24, rms=-20.5, ir=IR_WARM, wet=1.05, seed=106)
    p = P_A + P_A + P_B
    arp(a, p, 'piano', 0, pattern=(0, 1, 2, 3, 2, 1, 2, 1), step=0.5, low=45, n=5, vel=0.27,
        pan=-0.12, gate=2.4, acc=(0, 2))
    lead(a, THEME_A, 'piano', 0, vel=0.58, pan=0.04, legato=1.02)
    lead(a, THEME_A, 'piano', 8, vel=0.60, pan=0.04, legato=1.02)
    lead(a, THEME_B, 'piano', 16, vel=0.60, pan=0.04, legato=1.02)
    pad(a, p, 0, 'pad', low=50, n=4, vel=0.26, gain=0.85)
    bassline(a, p, 8, pattern=((0, 3.4, 0),), vel=0.42)
    arp(a, P_B, 'nylon', 16, pattern=(0, 1, 2, 3, 2, 1, 2, 1), step=0.5, low=50, n=5, vel=0.30, pan=0.28, gate=1.8)
    for b, beat, nm in [(7, 3.0, 'D6'), (15, 3.5, 'A6'), (23, 2.5, 'F#6')]:
        sparkle(a, b, beat, nm, vel=0.20, pan=0.3, send=0.45)
    return a


# ------------------------------------------------------------ 7 电影院
def cinema():
    a = Arr(66, 20, rms=-20.5, ir=IR_DARK, wet=1.1, seed=107)
    p = P_B + P_B + ['Bm7', 'G', 'Em7', 'A7sus4']
    lead(a, THEME_B, 'piano_soft', 0, vel=0.46, pan=0.02, legato=1.0)
    lead(a, THEME_B, 'piano', 8, vel=0.46, pan=0.0, octave=-1, legato=1.05)
    lead(a, THEME_B, 'piano_soft', 8, vel=0.36, pan=0.12, octave=0, legato=1.0, gain=0.8)
    pad(a, p, 0, 'pad', low=50, n=4, vel=0.36, gain=0.95)
    comp(a, p, 'piano', 0, low=45, n=3, vel=0.34, beats=(0,), pan=-0.1, hold=1.5, roll=0.03)
    bassline(a, p, 0, pattern=((0, 3.4, 0),), vel=0.42, octave=2)
    for bar, beat, nm in [(3, 2.5, 'F#6'), (7, 3.0, 'D7'), (11, 2.0, 'A6'), (15, 2.5, 'D7'), (19, 3.0, 'E6')]:
        sparkle(a, bar, beat, nm, inst='glass', vel=0.22, pan=0.32, send=0.5)
    return a


# ------------------------------------------------------------ 8 雨天餐厅
def rain():
    a = Arr(78, 24, rms=-19.5, ir=IR_WARM, wet=1.15, seed=108)
    p = P_AM + P_B + P_AM
    pad(a, p, 0, 'pad', low=52, n=4, vel=0.33, gain=0.95)
    lead(a, THEME_A, 'piano', 0, vel=0.60, pan=0.02, legato=1.0)
    arp(a, P_AM, 'nylon', 0, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.32, pan=0.28)
    # B 段转亮
    lead(a, THEME_B, 'piano', 8, vel=0.64, pan=0.02, legato=1.0)
    lead(a, THEME_B, 'glock', 8, vel=0.22, pan=0.3, octave=1, send=0.45, legato=1.6, gain=0.75)
    arp(a, P_B, 'nylon', 8, pattern=(0, 2, 1, 3, 2, 4, 3, 2), step=0.5, low=50, n=5, vel=0.40, pan=0.28)
    comp(a, P_B, 'piano_soft', 8, low=57, n=4, vel=0.23, beats=(0, 2), hold=1.1, pan=-0.2)
    # 回到小雨
    lead(a, THEME_A, 'piano', 16, vel=0.62, pan=0.02, legato=1.0)
    arp(a, P_AM, 'nylon', 16, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.36, pan=0.28)
    comp(a, P_AM, 'piano_soft', 16, low=57, n=4, vel=0.21, beats=(0, 2), hold=1.1, pan=-0.2)
    bassline(a, p, 0, pattern=((0, 1.9, 0), (2, 1.7, 0)), vel=0.46)
    for b, beat, nm in [(7, 3.0, 'F#6'), (15, 3.5, 'A6'), (23, 2.5, 'D7')]:
        sparkle(a, b, beat, nm, inst='glass', vel=0.22, pan=0.3, send=0.5)
    return a


# ------------------------------------------------------------ 9 水族馆
def aqua():
    a = Arr(68, 24, rms=-19.5, ir=IR_HALL, wet=1.2, seed=109)
    p = P_A + P_B + P_A
    pad(a, p, 0, 'pad', low=60, n=4, vel=0.30, gain=0.9)
    arp(a, p, 'piano_soft', 0, pattern=(0, 1, 2, 3, 4, 3, 2, 1), step=0.5, low=57, n=5, vel=0.25,
        pan=-0.22, gate=2.8, acc=(0,), octave=0)
    lead(a, THEME_A, 'piano_soft', 0, vel=0.52, pan=0.05, legato=0.92)
    lead(a, THEME_A, 'glock', 0, vel=0.20, pan=0.32, octave=1, send=0.5, legato=1.8, gain=0.7)
    lead(a, THEME_B, 'piano', 8, vel=0.56, pan=0.03, legato=1.0)
    lead(a, THEME_B, 'glock', 8, vel=0.22, pan=0.32, octave=1, send=0.5, legato=1.8, gain=0.75)
    arp(a, P_B, 'piano_soft', 8, pattern=(0, 2, 1, 3, 2, 4, 3, 2), step=0.5, low=57, n=5, vel=0.25, pan=-0.22, gate=2.8)
    lead(a, THEME_A, 'piano_soft', 16, vel=0.52, pan=0.05, legato=0.92)
    lead(a, THEME_A, 'piano', 16, vel=0.44, pan=-0.05, legato=1.0)
    bassline(a, p, 0, pattern=((0, 3.2, 0),), vel=0.46)
    for b, beat, nm in [(3, 2.5, 'A6'), (7, 3.0, 'D7'), (11, 2.5, 'A6'), (15, 3.0, 'D7'), (19, 2.5, 'F#6'), (23, 3.0, 'A6')]:
        sparkle(a, b, beat, nm, inst='glass', vel=0.22, pan=0.3, send=0.55)
    return a


# ------------------------------------------------------------ 10 防波堤·海
def sea():
    a = Arr(86, 28, rms=-19.0, ir=IR_HALL, wet=1.1, seed=110)
    p = P_A + P_B + P_A + ['D', 'G', 'A7sus4|A', 'D']
    pad(a, p, 0, 'pad', low=55, n=4, vel=0.36, gain=0.95)
    arp(a, p, 'steel', 0, pattern=(0, 2, 1, 3, 2, 4, 3, 2), step=0.5, low=52, n=5, vel=0.40, pan=0.28)
    arp(a, p, 'nylon', 0, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.32, pan=-0.3)
    lead(a, THEME_A, 'piano', 0, vel=0.68, pan=0.0, legato=1.0)
    lead(a, THEME_B, 'piano', 8, vel=0.70, pan=0.0, legato=1.0)
    lead(a, THEME_B, 'glock', 8, vel=0.22, pan=0.32, octave=1, send=0.45, legato=1.6, gain=0.75)
    lead(a, THEME_A, 'piano', 16, vel=0.70, pan=0.0, legato=1.0)
    lead(a, THEME_A, 'glock', 16, vel=0.22, pan=0.32, octave=1, send=0.45, legato=1.6, gain=0.75)
    # coda：主题尾句
    tail = [(0, 0.0, 'F#5', 1.0), (0, 1.0, 'E5', 1.0), (0, 2.0, 'C#5', 2.0), (0, 3.0, 'E5', 1.0)]
    coda = [(0, 0.0, 'F#5', 1.0), (0, 1.0, 'E5', 1.0), (0, 2.0, 'C#5', 1.5), (0, 3.5, 'E5', 0.5),
            (1, 0.0, 'G5', 1.5), (1, 1.5, 'F#5', 0.5), (1, 2.0, 'E5', 2.0),
            (2, 0.0, 'E5', 1.0), (2, 1.0, 'C#5', 1.0), (2, 2.0, 'E5', 2.0),
            (3, 0.0, 'D5', 3.0)]
    lead(a, coda, 'piano', 24, vel=0.64, pan=0.0, legato=1.05)
    bassline(a, p, 0, pattern=((0, 1.8, 0), (2, 1.6, 0)), vel=0.55)
    for b, beat, nm in [(7, 3.0, 'D7'), (15, 3.5, 'A6'), (23, 3.0, 'D7'), (27, 3.0, 'D7')]:
        sparkle(a, b, beat, nm, vel=0.25, pan=0.3)
    return a


# ------------------------------------------------------------ 11 夏日祭
def fest():
    a = Arr(126, 32, rms=-18.5, ir=IR_HALL, wet=0.95, seed=111)
    p = P_A + P_B + P_A + P_B
    lead(a, THEME_A, 'flute', 0, vel=0.66, pan=0.08, legato=0.86, vj=0.04)
    lead(a, THEME_B, 'flute', 8, vel=0.68, pan=0.08, legato=0.86, vj=0.04)
    lead(a, THEME_A, 'flute', 16, vel=0.68, pan=0.08, legato=0.86, vj=0.04)
    lead(a, THEME_B, 'flute', 24, vel=0.70, pan=0.08, legato=0.86, vj=0.04)
    lead(a, THEME_A, 'koto', 0, vel=0.34, pan=-0.25, octave=-1, legato=0.7, gain=0.9)
    lead(a, THEME_B, 'koto', 8, vel=0.34, pan=-0.25, octave=-1, legato=0.7, gain=0.9)
    lead(a, THEME_A, 'koto', 16, vel=0.34, pan=-0.25, octave=-1, legato=0.7, gain=0.9)
    lead(a, THEME_B, 'koto', 24, vel=0.34, pan=-0.25, octave=-1, legato=0.7, gain=0.9)
    # 16 分拨弦与竹笛和声
    arp(a, p, 'koto', 0, pattern=(0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 3, 2, 4, 3, 2), step=0.25, low=62, n=5,
        vel=0.44, pan=0.3, gate=1.0, send=0.24, acc=(0,), gain=1.3)
    # 太鼓 + 沙锤 + 拍子木
    for bar in range(32):
        big = (bar % 8 == 7)
        hits = [(0.0, 1.0, 0.86), (0.75, 0.45, 1.12), (1.5, 0.80, 0.92), (2.0, 0.55, 1.06), (2.5, 0.92, 0.86),
                (3.25, 0.45, 1.12), (3.5, 0.78, 0.94)]
        if big:
            hits = [(0.0, 1.0, 0.86), (0.5, 0.5, 1.1), (1.0, 0.7, 0.9), (1.5, 0.55, 1.06), (2.0, 0.85, 0.86),
                    (2.5, 0.6, 1.05), (3.0, 0.75, 0.9), (3.25, 0.5, 1.1), (3.5, 0.9, 0.88), (3.75, 0.7, 1.02)]
        for bt, v, pt in hits:
            a.at(a.t(bar, bt), taiko(v, pt, seed=bar * 13 + int(bt * 4)).astype(np.float32) * 0.33, pan=-0.05, send=0.22, hum=0.004)
        for i in range(8):
            v = 0.40 if i % 2 == 0 else 0.24
            a.at(a.t(bar, i * 0.5), shaker(v, 0.06, seed=bar * 8 + i + 300).astype(np.float32), pan=0.28, send=0.16, hum=0.004)
        for bt in (1, 3):
            a.at(a.t(bar, bt), rim(0.55, seed=bar * 3 + bt + 300).astype(np.float32), pan=-0.3, send=0.2, hum=0.004)
    pn = norm_prog(p, 32)
    for bar in range(32):
        for bt, d, off in [(0, 0.85, 0), (1.5, 0.6, 7), (2, 0.85, 0), (3.5, 0.5, 7)]:
            sym = chord_at(pn, bar, bt)
            m = bass_midi(sym, 2) + off
            a.at(a.t(bar, bt), note('bass', m, d * a.spb, 0.40), pan=0.0, send=0.06, hum=0.004)
    for b, beat, nm in [(7, 3.5, 'D7'), (15, 3.5, 'A6'), (23, 3.5, 'D7'), (31, 3.5, 'D7')]:
        sparkle(a, b, beat, nm, vel=0.26, pan=0.3)
    return a


# ------------------------------------------------------------ 12 好结局
def ending_good():
    a = Arr(88, 36, rms=-18.5, ir=IR_HALL, wet=1.05, seed=112)
    intro = ['D', 'A/C#', 'Bm7', 'G']
    p_a = P_A + P_A + P_B + P_A + P_B
    # 结构：0-3 引子 / 4-11 A / 12-19 B / 20-27 A(+2) / 28-35 B(+2)
    arp(a, intro, 'piano', 0, pattern=(0, 1, 2, 3, 2, 1, 2, 1), step=0.5, low=45, n=5, vel=0.34, pan=-0.15, gate=2.4, acc=(0, 2))
    pad(a, intro, 0, 'pad', low=55, n=4, vel=0.34)
    # A
    pad(a, P_A, 4, 'pad', low=55, n=4, vel=0.36)
    arp(a, P_A, 'nylon', 4, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.42, pan=0.26)
    lead(a, THEME_A, 'piano', 4, vel=0.70, legato=1.0)
    bassline(a, P_A, 4, pattern=((0, 1.8, 0), (2, 1.6, 0)), vel=0.55)
    # B
    pad(a, P_B, 12, 'pad', low=55, n=4, vel=0.38)
    arp(a, P_B, 'steel', 12, pattern=(0, 2, 1, 3, 2, 4, 3, 2), step=0.5, low=52, n=5, vel=0.42, pan=0.26)
    arp(a, P_B, 'nylon', 12, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.36, pan=-0.28)
    lead(a, THEME_B, 'piano', 12, vel=0.74, legato=1.0)
    lead(a, THEME_B, 'glock', 12, vel=0.26, pan=0.32, octave=1, send=0.45, legato=1.6, gain=0.85)
    bassline(a, P_B, 12, pattern=((0, 1.8, 0), (2, 1.6, 0)), vel=0.57)
    # A 升全音（E 大调）
    tr = 2
    pad(a, P_A, 20, 'pad', low=55, n=4, vel=0.40, trans=tr)
    arp(a, P_A, 'steel', 20, pattern=(0, 2, 1, 3, 2, 4, 3, 2), step=0.5, low=52, n=5, vel=0.44, pan=0.26, trans=tr)
    arp(a, P_A, 'nylon', 20, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.40, pan=-0.28, trans=tr)
    lead(a, THEME_A, 'piano', 20, vel=0.78, legato=1.0, trans=tr)
    lead(a, THEME_A, 'glock', 20, vel=0.28, pan=0.32, octave=1, send=0.45, legato=1.6, gain=0.85, trans=tr)
    lead(a, THEME_A, 'flute', 20, vel=0.42, pan=-0.18, legato=1.0, trans=tr, gain=0.9, octave=0)
    bassline(a, P_A, 20, pattern=((0, 1.8, 0), (2, 1.6, 0)), vel=0.60, trans=tr)
    # B 升全音
    pad(a, P_B, 28, 'pad', low=55, n=4, vel=0.40, trans=tr)
    arp(a, P_B, 'steel', 28, pattern=(0, 2, 1, 3, 2, 4, 3, 2), step=0.5, low=52, n=5, vel=0.44, pan=0.26, trans=tr)
    arp(a, P_B, 'nylon', 28, pattern=(0, 2, 1, 2, 3, 2, 1, 2), step=0.5, low=50, n=5, vel=0.40, pan=-0.28, trans=tr)
    lead(a, THEME_B, 'piano', 28, vel=0.80, legato=1.0, trans=tr)
    lead(a, THEME_B, 'glock', 28, vel=0.28, pan=0.32, octave=1, send=0.45, legato=1.6, gain=0.85, trans=tr)
    lead(a, THEME_B, 'flute', 28, vel=0.42, pan=-0.18, legato=1.0, trans=tr, gain=0.9)
    bassline(a, P_B, 28, pattern=((0, 1.8, 0), (2, 1.6, 0)), vel=0.60, trans=tr)
    for b, beat, nm in [(3, 3.0, 'A6'), (11, 3.5, 'A6'), (19, 3.5, 'F#6'), (27, 3.5, 'B6'), (35, 3.0, 'F#6')]:
        sparkle(a, b, beat, nm, vel=0.28, pan=0.3, trans=tr if b >= 20 else 0)
    return a


# ------------------------------------------------------------ 13 坏结局
def ending_bad():
    a = Arr(62, 20, rms=-20.5, ir=IR_DARK, wet=1.15, seed=113)
    p = P_AM + ['Bm7', 'G', 'Em7', 'F#m7'] + P_AM
    pad(a, p, 0, 'pad', low=50, n=4, vel=0.32, gain=0.95)
    lead(a, THEME_A, 'musicbox', 0, vel=0.52, pan=0.12, legato=1.0, send=0.45, aug=1.0)
    # 间奏 8-11：低音钢琴单音
    arp(a, ['Bm7', 'G', 'Em7', 'F#m7'], 'piano', 8, pattern=(0, 2, 1, 2), step=1.0, low=45, n=5, vel=0.28,
        pan=-0.12, gate=3.0, acc=(0,))
    # 12-19 主题再现，更轻更远
    lead(a, THEME_A, 'musicbox', 12, vel=0.44, pan=0.12, legato=1.0, send=0.5)
    lead(a, THEME_A, 'piano', 12, vel=0.34, pan=-0.06, octave=-1, legato=1.05)
    bassline(a, p, 0, pattern=((0, 3.4, 0),), vel=0.40)
    for bar, beat, nm in [(7, 3.0, 'B5'), (15, 2.5, 'F#6'), (19, 2.0, 'B5')]:
        sparkle(a, bar, beat, nm, inst='glass', vel=0.22, pan=0.3, send=0.55)
    return a


# ------------------------------------------------------------ 14 翻回相册
def album():
    a = Arr(92, 20, rms=-19.5, ir=IR_WARM, wet=1.0, seed=114)
    p = P_A + P_B + ['D', 'D/F#', 'G', 'D']
    lead(a, THEME_A, 'musicbox', 0, vel=0.54, pan=0.1, legato=1.0, send=0.42)
    lead(a, THEME_A, 'piano', 0, vel=0.34, pan=-0.1, octave=-1, legato=1.0)
    lead(a, THEME_B, 'musicbox', 8, vel=0.52, pan=0.1, legato=1.0, send=0.42)
    arp(a, P_A, 'piano', 0, pattern=(0, 1, 2, 3, 2, 1, 2, 1), step=0.5, low=45, n=5, vel=0.24, pan=-0.15, gate=2.4)
    arp(a, P_B, 'piano', 8, pattern=(0, 1, 2, 3, 2, 1, 2, 1), step=0.5, low=45, n=5, vel=0.26, pan=-0.15, gate=2.4)
    arp(a, ['D', 'D/F#', 'G', 'D'], 'piano', 16, pattern=(0, 1, 2, 3, 2, 1, 2, 1), step=0.5, low=45, n=5, vel=0.28, pan=-0.1, gate=2.6, acc=(0, 2))
    pad(a, p, 0, 'pad', low=55, n=4, vel=0.26, gain=0.85)
    bassline(a, p, 0, pattern=((0, 3.2, 0),), vel=0.40)
    for b, beat, nm in [(7, 3.0, 'A6'), (15, 3.5, 'D7'), (19, 2.5, 'D7')]:
        sparkle(a, b, beat, nm, vel=0.24, pan=0.3)
    return a


TRACKS = dict(title=title, street=street, cafe=cafe, cake=cake, night=night, books=books, cinema=cinema,
              rain=rain, aqua=aqua, sea=sea, fest=fest, ending_good=ending_good, ending_bad=ending_bad, album=album)


def main():
    names = sys.argv[1:] or list(TRACKS)
    for nm in names:
        t0 = time.time()
        arr = TRACKS[nm]()
        out = arr.render()
        path = os.path.join(OUT, 'bgm_%s.mp3' % nm)
        save(path, out)
        pk = float(np.max(np.abs(out)))
        rms = float(np.sqrt(np.mean(out ** 2)))
        seam = float(np.max(np.abs(out[:, 0] - out[:, -1])))
        print('%-12s %6.1fs  bpm %3d  peak %.2f  rms %5.1f dB  seam %.3f  %5.1f KB  (%.1fs render)' % (
            nm, len(out[0]) / SR, arr.bpm, pk, 20 * np.log10(rms), seam, os.path.getsize(path) / 1024, time.time() - t0), flush=True)


if __name__ == '__main__':
    main()

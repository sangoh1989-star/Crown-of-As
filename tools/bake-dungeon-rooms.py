#!/usr/bin/env python3
"""던전 지도의 방 그림을 굽는다 — assets/scenes의 유화에서 방 하나 크기로 잘라 붓 자국 가장자리로 다듬는다.
   방마다 두 벌: 채색(가 본 방)과 _s(아직 모르는 방, 갈색 밑그림). 길과 현재 위치 표시도 함께 굽는다.
   사용: python3 tools/bake-dungeon-rooms.py [방 이름 …]"""
import os
import sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC, OUT = os.path.join(ROOT, 'assets/scenes'), os.path.join(ROOT, 'assets/dungeon')
W, H = 336, 240
# 이름: (원본, 왼쪽, 위, 너비) — 높이는 너비에 맞춘다
ROOMS = {
    'cave1': ('dungeon_cave', 310, 150, 400), 'cave2': ('dungeon_cave', 690, 280, 340), 'cave3': ('dungeon_cave', 780, 430, 360), 'cave4': ('field_cave', 200, 320, 420),
    'sewer1': ('field_underground', 40, 200, 400), 'sewer2': ('field_underground', 620, 360, 360), 'sewer3': ('field_underground', 400, 420, 420), 'sewer4': ('field_underground', 380, 230, 380),
    'roots1': ('field_swamp', 160, 240, 440), 'roots2': ('forest_deep', 80, 230, 440), 'roots3': ('field_forest_path', 760, 250, 460), 'roots4': ('field_forest_path', 0, 300, 460),
    'crypt1': ('dungeon_crypt', 380, 130, 480), 'crypt2': ('field_crypt', 30, 360, 420), 'crypt3': ('field_crypt', 940, 170, 340), 'crypt4': ('dungeon_crypt', 10, 260, 440),
    'mine1': ('field_mine', 360, 90, 380), 'mine2': ('field_mine', 460, 340, 400), 'mine3': ('field_mine', 640, 190, 400), 'mine4': ('dungeon_cave', 690, 280, 340),
    'chapel1': ('ruins_chapel', 540, 110, 460), 'chapel2': ('ruins_chapel', 0, 340, 440), 'chapel3': ('ruins_chapel', 640, 330, 380), 'chapel4': ('ruins_chapel', 860, 140, 420),
    'ember1': ('field_volcano', 480, 370, 460), 'ember2': ('field_volcano', 40, 180, 440), 'ember3': ('finale_grave', 360, 280, 460), 'ember4': ('field_volcano', 840, 340, 420),
    'rift1': ('kingdom_stone', 480, 350, 500), 'rift2': ('kingdom_stone', 20, 240, 440), 'rift3': ('finale_grave', 700, 50, 420), 'rift4': ('kingdom_stone', 880, 300, 400),
    'chest': ('field_wooden_chest', 650, 260, 520), 'spring': ('kingdom_leaf', 400, 300, 500), 'vault': ('field_crypt', 610, 220, 340), 'lair': ('kingdom_stone', 640, 30, 480),
    'stairs_rock': ('field_cave', 590, 370, 380), 'stairs_stone': ('field_underground', 920, 270, 360),
}
rng = np.random.default_rng(1230)


def reseed(name):
    """그림마다 씨앗을 따로 두어 몇 장만 다시 구워도 같은 모양이 나온다."""
    global rng
    rng = np.random.default_rng(sum(ord(c) * 31 ** (i % 5) for i, c in enumerate(name)))


def noise(w, h, cells):
    """부드러운 얼룩(-1~1). cells = (가로 칸, 세로 칸)"""
    a = rng.random((cells[1], cells[0])).astype(np.float32)
    im = Image.fromarray((a * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return np.asarray(im, np.float32) / 127.5 - 1


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def brush_field(w, h):
    """가운데 1 이하, 바깥으로 갈수록 커지는 거리. 붓결 때문에 가장자리가 갈라진다."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    nx, ny = (x - w / 2) / (w * 0.445), (y - h / 2) / (h * 0.43)
    d = (np.abs(nx) ** 2.7 + np.abs(ny) ** 2.7) ** (1 / 2.7)
    d += noise(w, h, (6, 5)) * 0.075 + noise(w, h, (17, 13)) * 0.04
    d += noise(w, h, (10, 80)) * 0.028 * smooth(np.abs(nx), 0.55, 1)  # 좌우 끝은 가로 붓결
    d += noise(w, h, (110, 80)) * 0.03
    return d


def save(rgb, alpha, name, q=84):
    out = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha, 0, 1) * 255]).astype(np.uint8)
    out[out[..., 3] == 0] = 0
    Image.fromarray(out).save(os.path.join(OUT, name + '.webp'), quality=q, method=4)


def bake(name, spec):
    src, x, y, w = spec
    im = Image.open(os.path.join(SRC, src + '.jpg')).convert('RGB')
    h = round(w * H / W)
    y = min(y, im.height - h)
    im = im.crop((x, y, x + w, y + h)).resize((W, H), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255
    lum = a.mean(2)
    lo, hi = np.percentile(lum, 2), np.percentile(lum, 99)
    a = np.clip((a - lo) / max(0.12, hi - lo), 0, 1) ** 0.72  # 작게 봐도 읽히도록 밝힌다
    im = Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.6, 90, 2))
    a = np.asarray(ImageEnhance.Color(im).enhance(1.12), np.float32)
    d = brush_field(W, H)
    alpha = 1 - smooth(d, 0.93, 1.03)
    rim = smooth(d, 0.72, 0.99)[..., None]  # 가장자리는 짙은 먹갈색으로 가라앉는다
    if name != 'vault':  # 잠긴 방은 들어서면 보물 상자로 바뀌어 밑그림만 쓴다
        save(a * (1 - rim * 0.72) + np.array([38, 24, 14]) * rim * 0.72, alpha, name)
    if name in ('chest', 'spring', 'stairs_rock', 'stairs_stone'):  # 들어서야 보이는 방이라 밑그림이 없다
        return
    # 밑그림: 어두운 곳만 갈색 먹으로 남기고 밝은 곳은 양피지가 비친다
    g = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255
    grain = 0.86 + 0.14 * noise(W, H, (150, 110))
    ink = (0.16 + 0.62 * (1 - g) ** 1.25) * grain
    save(np.ones((H, W, 3)) * np.array([84, 56, 30]), ink * (1 - smooth(d, 0.62, 1.0)), name + '_s', 74)


def steps(name, w, h):
    """방과 방 사이의 발자국 — 왼발과 오른발이 번갈아 찍힌 먹 자국."""
    horiz = w > h
    L, T = (w, h) if horiz else (h, w)
    y, x = np.mgrid[0:T, 0:L].astype(np.float32)
    a = np.zeros((T, L), np.float32)
    n = L // 30
    for k in range(n):
        cx = (k + 0.5) * L / n
        cy = T / 2 + (1 if k % 2 else -1) * 10 + np.sin(k * 1.3) * 2
        t = (1 if k % 2 else -1) * 0.16 + (rng.random() - 0.5) * 0.12
        u, v = (x - cx) * np.cos(t) + (y - cy) * np.sin(t), -(x - cx) * np.sin(t) + (y - cy) * np.cos(t)
        sole = np.hypot((u - 4) / 9.5, v / 5.6)  # 앞볼
        heel = np.hypot((u + 10.5) / 4.6, v / 4.3)  # 뒤꿈치
        a = np.maximum(a, (1 - smooth(np.minimum(sole, heel), 0.78, 1.05)) * (0.72 + rng.random() * 0.28))
    a *= 0.8 + 0.2 * noise(L, T, (L // 3, T // 3))
    if not horiz:
        a = a.T
    save(np.ones((*a.shape, 3)) * np.array([72, 42, 22]), a * 0.86, name)


def ring():
    """지금 있는 방 — 붉은 먹으로 한 붓에 두른 고리."""
    w, h = 400, 296
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    nx, ny = (x - w / 2) / (w * 0.45), (y - h / 2) / (h * 0.44)
    th = (np.arctan2(ny, nx) + np.pi * 1.62) % (np.pi * 2) / (np.pi * 2)  # 붓을 댄 곳 0 → 뗀 곳 1
    r = (np.abs(nx) ** 2.5 + np.abs(ny) ** 2.5) ** 0.4 + noise(w, h, (6, 5)) * 0.022
    r = r + (th - 0.5) * 0.05
    half = 0.05 * (0.55 + 0.75 * np.sin(th * np.pi) ** 0.6) * (1 - 0.55 * smooth(th, 0.8, 1))
    v = np.abs(r - 0.93) / half + noise(w, h, (90, 70)) * 0.16
    dry = 1 - smooth(th, 0.72, 1) * np.clip(noise(w, h, (120, 90)) + 0.45, 0, 1)
    save(np.ones((h, w, 3)) * np.array([158, 30, 22]) + noise(w, h, (24, 18))[..., None] * 16, (1 - smooth(v, 0.75, 1.1)) * dry, 'here')


def job(name):
    reseed(name)
    if name in ROOMS:
        bake(name, ROOMS[name])
    elif name == 'here':
        ring()
    else:
        steps(name, *((120, 48) if name == 'path_h' else (48, 90)))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    names = sys.argv[1:] or [*ROOMS, 'path_h', 'path_v', 'here']
    with Pool(4) as pool:
        pool.map(job, names, chunksize=1)

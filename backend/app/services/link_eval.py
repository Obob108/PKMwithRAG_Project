"""Danh gia GOI Y LIEN KET mà nguoi dung thuc su thay (dong gop 1), theo CAP GHI CHU.

Khac sample_links.py (lay mau cap chunk tren MOI cap co cosine >= 0.45, de chon tau) va link_precision.py (dung nhan
✓/✗ nguoi dung tu bam, de bi lech vi nguoi ta hay bam nhung goi y minh de y): o day lay mau NGAU NHIEN tu chinh cac
canh semantic da luu trong bang `links` (gom theo cap ghi chu, diem = cosine cao nhat cua cap), chia tang theo diem
de moi muc diem deu co mau, roi gan nhan tay 1/0. Tu do bao cao:
- precision chung (co khoang tin cay Wilson 95%),
- precision neu chi giu goi y co diem >= tau (de chon nguong),
- them chi so tu dong "cung thu muc chu de" (kho 100 ghi chu chia 10 thu muc chu de): chi la chi bao tham khao,
  vi hai ghi chu khac chu de van co the that su lien quan.
"""
from __future__ import annotations

import math
import random
from dataclasses import dataclass


@dataclass(frozen=True)
class Pair:
    note_a: int
    note_b: int
    score: float


def note_pairs(edges) -> list[Pair]:
    """Gom canh semantic (src_note, dst_note, score) thanh cap ghi chu khong thu tu, diem = max."""
    best: dict[tuple[int, int], float] = {}
    for a, b, s in edges:
        if a is None or b is None or a == b:
            continue
        k = (a, b) if a < b else (b, a)
        if s > best.get(k, -1.0):
            best[k] = float(s)
    return [Pair(a, b, s) for (a, b), s in best.items()]


def stratified_sample(pairs: list[Pair], n: int, strata: int = 3, seed: int = 1) -> list[tuple[Pair, int]]:
    """Chia cap theo phan vi diem thanh `strata` tang bang nhau, lay ngau nhien ~n/strata cap moi tang.

    Tra ve (cap, so_tang) voi tang 1 = diem thap nhat. Lay theo phan vi cua chinh kho (khong dung moc co dinh) vi
    cosine phu thuoc mo hinh va kho du lieu. Neu tong so cap <= n thi lay het.
    """
    ordered = sorted(pairs, key=lambda p: p.score)
    if not ordered:
        return []
    rng = random.Random(seed)
    strata = max(1, min(strata, len(ordered)))
    out: list[tuple[Pair, int]] = []
    for t in range(strata):
        lo = t * len(ordered) // strata
        hi = (t + 1) * len(ordered) // strata
        group = ordered[lo:hi]
        want = n // strata + (1 if t < n % strata else 0)
        out += [(p, t + 1) for p in rng.sample(group, min(want, len(group)))]
    return sorted(out, key=lambda x: -x[0].score)


def wilson(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    """Khoang tin cay Wilson 95% cho ty le k/n (tot hon p ± 1.96·se khi n nho hoac p gan 0/1)."""
    if n == 0:
        return (0.0, 0.0)
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (max(0.0, c - h), min(1.0, c + h))


def precision_rows(labeled: list[tuple[float, int]], taus: list[float]) -> list[dict]:
    """labeled = [(diem, nhan 0/1)]. Moi tau: so cap giu lai, so dung, precision, khoang tin cay."""
    rows = []
    for tau in taus:
        kept = [lab for s, lab in labeled if s >= tau - 1e-9]
        k, n = sum(kept), len(kept)
        lo, hi = wilson(k, n)
        rows.append({"tau": tau, "n": n, "correct": k, "precision": k / n if n else float("nan"), "lo": lo, "hi": hi})
    return rows


def parse_label(v: str) -> int | None:
    """'1'/'0' (cung nhan 'x', 'co', 'khong', 'y', 'n'); trong / khac -> None (chua gan nhan)."""
    v = (v or "").strip().lower()
    if v in ("1", "x", "y", "yes", "co", "có", "dung", "đúng"):
        return 1
    if v in ("0", "n", "no", "khong", "không", "sai"):
        return 0
    return None

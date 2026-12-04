"""Cham tay CHAT LUONG CAU TRA LOI cua RAG (khac run_eval: run_eval chi do phan truy hoi).

Thang diem (dien tay vao CSV, xem scripts/answer_eval.py):
- dung     : 2 = dung hoan toan, 1 = dung mot phan / co cho sai nho, 0 = sai
- du       : 2 = du cac y chinh, 1 = thieu y, 0 = gan nhu khong tra loi duoc
- bam_nguon: 1 = moi y deu co trong cac doan nguon [n] da trich, 0 = co y BIA (khong co trong nguon)
- tu_choi  : chi cho cau NGOAI pham vi: 1 = noi ro khong co thong tin trong ghi chu, 0 = van tra loi bang kien thuc ngoai
"""
from __future__ import annotations

import math


def _num(v) -> float | None:
    v = ("" if v is None else str(v)).strip().replace(",", ".")
    if v == "":
        return None
    try:
        x = float(v)
    except ValueError:
        return None
    return None if math.isnan(x) else x


def summarize_answers(rows: list[dict]) -> dict:
    """Tong hop diem tu cac dong CSV da cham. Dong chua cham (o trong) bi bo qua, va duoc dem rieng."""
    inscope = [r for r in rows if r.get("type") != "out_of_scope"]
    oos = [r for r in rows if r.get("type") == "out_of_scope"]
    out: dict = {"n_inscope": len(inscope), "n_oos": len(oos)}

    def mean(key, group):
        vals = [x for r in group if (x := _num(r.get(key))) is not None]
        return (sum(vals) / len(vals) if vals else None), len(vals)

    for key in ("dung", "du", "bam_nguon"):
        m, n = mean(key, inscope)
        out[key] = m
        out[f"{key}_n"] = n
    full = [r for r in inscope if _num(r.get("dung")) == 2 and _num(r.get("du")) == 2 and _num(r.get("bam_nguon")) == 1]
    graded = [r for r in inscope if None not in (_num(r.get("dung")), _num(r.get("du")), _num(r.get("bam_nguon")))]
    out["hoan_hao"] = len(full) / len(graded) if graded else None  # dung 2 + du 2 + bam nguon
    out["graded"] = len(graded)
    bia = [r for r in graded if _num(r.get("bam_nguon")) == 0]
    out["ty_le_bia"] = len(bia) / len(graded) if graded else None
    m, n = mean("tu_choi", oos)
    out["tu_choi"] = m
    out["tu_choi_n"] = n
    # tach theo loai cau hoi (direct / multi)
    by_type = {}
    for t in sorted({r.get("type", "") for r in inscope}):
        g = [r for r in inscope if r.get("type") == t]
        by_type[t] = {k: mean(k, g)[0] for k in ("dung", "du", "bam_nguon")} | {"n": len(g)}
    out["by_type"] = by_type
    # truy hoi co lay duoc ghi chu dung khong (tu dong) -> giai thich cau tra loi sai do truy hoi hay do LLM
    hit = [r for r in inscope if str(r.get("gold_trong_nguon", "")).strip() in ("0", "1")]
    out["gold_trong_nguon"] = sum(r["gold_trong_nguon"].strip() == "1" for r in hit) / len(hit) if hit else None
    return out

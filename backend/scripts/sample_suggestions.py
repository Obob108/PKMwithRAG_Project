"""Danh gia goi y lien ket NGUOI DUNG THAY (dong gop 1): lay mau -> gan nhan tay -> tinh precision.

Buoc 1 - lay mau (chay tu thu muc backend):
    python scripts/sample_suggestions.py sample --user hoanglong --n 60 --out ../eval/suggestion_sample.csv
Buoc 2 - mo CSV bang Excel, doc 2 doan trich, dien cot `label`: 1 = hai ghi chu THAT SU lien quan (dang de goi y),
         0 = khong. Gan nhan TRUOC KHI xem cot score/same_folder neu duoc (an cot di) de khoi bi anh huong.
Buoc 3 - tinh ket qua:
    python scripts/sample_suggestions.py score --file ../eval/suggestion_sample.csv

Mau lay tu chinh cac canh semantic da luu (gom theo cap ghi chu), chia 3 tang theo diem, ngau nhien trong moi tang:
khong bi lech nhu nhan ✓/✗ tu bam. Goi y da bi ✗ trong app van nam trong mau (no van la goi y he thong da dua ra).
"""
import argparse
import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.chunking import strip_frontmatter  # noqa: E402
from app.services.link_eval import note_pairs, parse_label, precision_rows, stratified_sample, wilson  # noqa: E402

COLUMNS = ["id", "tang", "score", "note_a", "folder_a", "note_b", "folder_b", "same_folder",
           "doan_giong_nhat_a", "doan_giong_nhat_b", "dau_ghi_chu_a", "dau_ghi_chu_b", "label", "ghi_chu"]


def _short(text: str, n: int = 350) -> str:
    t = " ".join((text or "").split())
    return t if len(t) <= n else t[:n].rstrip() + "…"


def cmd_sample(args) -> None:
    from app.core.config import get_settings
    from app.core.db import connect, init_db

    s = get_settings()
    conn = connect(s.database)
    init_db(conn)
    user = conn.execute("SELECT id FROM users WHERE username = ?", (args.user,)).fetchone()
    if user is None:
        sys.exit(f"Chua co user '{args.user}'.")
    uid = user["id"]
    edges = conn.execute("SELECT src_note, dst_note, score FROM links WHERE user_id = ? AND type = 'semantic'",
                         (uid,)).fetchall()
    pairs = note_pairs((e["src_note"], e["dst_note"], e["score"]) for e in edges)
    if not pairs:
        sys.exit("User nay chua co goi y lien ket nao (da lap chi muc xong chua?).")
    notes = {r["id"]: r for r in conn.execute(
        "SELECT n.id, n.title, n.content, f.name AS folder FROM notes n LEFT JOIN folders f ON f.id = n.folder_id "
        "WHERE n.user_id = ?", (uid,)).fetchall()}
    chosen = stratified_sample(pairs, args.n, strata=3, seed=args.seed)

    scores = sorted(p.score for p in pairs)
    print(f"{len(pairs)} cap ghi chu duoc goi y (tu {len(edges)} canh chunk); diem thap nhat {scores[0]:.3f}, "
          f"trung vi {scores[len(scores) // 2]:.3f}, cao nhat {scores[-1]:.3f}")
    same = sum(1 for p in pairs if notes[p.note_a]["folder"] and notes[p.note_a]["folder"] == notes[p.note_b]["folder"])
    print(f"Chi bao tu dong tren TOAN BO goi y: {same}/{len(pairs)} = {same / len(pairs):.0%} cap cung thu muc")

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(COLUMNS)
        for i, (p, tang) in enumerate(chosen, 1):
            a, b = notes[p.note_a], notes[p.note_b]
            best = conn.execute(
                "SELECT cs.text AS ta, cd.text AS tb, l.src_note FROM links l JOIN chunks cs ON cs.id = l.src_chunk "
                "JOIN chunks cd ON cd.id = l.dst_chunk WHERE l.user_id = ? AND l.type = 'semantic' "
                "AND ((l.src_note = ? AND l.dst_note = ?) OR (l.src_note = ? AND l.dst_note = ?)) "
                "ORDER BY l.score DESC LIMIT 1", (uid, a["id"], b["id"], b["id"], a["id"])).fetchone()
            ta, tb = (best["ta"], best["tb"]) if best and best["src_note"] == a["id"] else \
                ((best["tb"], best["ta"]) if best else ("", ""))
            same_folder = int(bool(a["folder"]) and a["folder"] == b["folder"])
            w.writerow([i, tang, f"{p.score:.3f}", a["title"], a["folder"] or "", b["title"], b["folder"] or "",
                        same_folder, _short(ta), _short(tb), _short(strip_frontmatter(a["content"])),
                        _short(strip_frontmatter(b["content"])), "", ""])
    print(f"Da ghi {len(chosen)} cap vao {out}. Mo bang Excel va dien cot `label` (1/0).")


def cmd_score(args) -> None:
    with open(args.file, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    labeled = [(float(r["score"]), lab, r) for r in rows if (lab := parse_label(r.get("label", ""))) is not None]
    missing = len(rows) - len(labeled)
    if not labeled:
        sys.exit("Chua co dong nao duoc gan nhan (cot label: 1 hoac 0).")
    k = sum(lab for _, lab, _ in labeled)
    lo, hi = wilson(k, len(labeled))
    print(f"Da gan nhan {len(labeled)}/{len(rows)} cap" + (f" (con {missing} cap trong, bi bo qua)" if missing else ""))
    print(f"PRECISION CHUNG: {k}/{len(labeled)} = {k / len(labeled):.1%}   (khoang tin cay 95%: {lo:.1%} – {hi:.1%})")
    print("Luu y: mau chia tang deu theo diem, nen con so nay dai dien cho goi y o MOI muc diem;"
          " precision theo tung tang ben duoi.")

    print("\nTheo tang diem (1 = thap nhat):")
    for t in sorted({r["tang"] for _, _, r in labeled}):
        g = [(s, lab) for s, lab, r in labeled if r["tang"] == t]
        kk = sum(lab for _, lab in g)
        l2, h2 = wilson(kk, len(g))
        print(f"  tang {t}: diem {min(s for s, _ in g):.3f}–{max(s for s, _ in g):.3f}  {kk}/{len(g)} = "
              f"{kk / len(g):.0%}  [{l2:.0%}, {h2:.0%}]")

    base = min(s for s, _, _ in labeled)
    taus = sorted({round(base, 2)} | {round(base + 0.025 * i, 3) for i in range(1, 20) if base + 0.025 * i <= 1.0})
    print("\nNeu chi giu goi y co diem >= tau (de chon nguong):")
    print(f"{'tau':>7}{'giu lai':>9}{'dung':>6}{'precision':>11}   khoang tin cay 95%")
    for r in precision_rows([(s, lab) for s, lab, _ in labeled], taus):
        if r["n"]:
            print(f"{r['tau']:>7.3f}{r['n']:>9}{r['correct']:>6}{r['precision']:>11.0%}   [{r['lo']:.0%}, {r['hi']:.0%}]")

    if any(r.get("same_folder") not in (None, "") for _, _, r in labeled):
        same = [(lab, r["same_folder"] == "1") for _, lab, r in labeled]
        for flag, name in ((True, "cung thu muc"), (False, "khac thu muc")):
            g = [lab for lab, sf in same if sf == flag]
            if g:
                print(f"\n{name}: {sum(g)}/{len(g)} = {sum(g) / len(g):.0%} duoc danh gia la lien quan", end="")
        print()


def main() -> None:
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("sample")
    a.add_argument("--user", required=True)
    a.add_argument("--n", type=int, default=60)
    a.add_argument("--seed", type=int, default=1)
    a.add_argument("--out", default="../eval/suggestion_sample.csv")
    b = sub.add_parser("score")
    b.add_argument("--file", default="../eval/suggestion_sample.csv")
    args = p.parse_args()
    (cmd_sample if args.cmd == "sample" else cmd_score)(args)


if __name__ == "__main__":
    main()

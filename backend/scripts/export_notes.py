"""Xuat toan bo ghi chu cua mot user ra thu muc .md (giu cau truc thu muc), kem danh sach tieu de.

    python scripts/export_notes.py --user hoanglong --out ../eval/export_hoanglong
Ten file = tieu de ghi chu (dung chinh tieu de nay trong gold_notes cua bo cau hoi). Ghi chu tu PDF xuat phan van
ban da trich. Thu muc xuat ra chi de soan cau hoi / sao luu, KHONG dua len GitHub neu la ghi chu ca nhan.
"""
import argparse
import csv
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings  # noqa: E402
from app.core.db import connect, init_db  # noqa: E402

BAD = re.compile(r'[<>:"/\\|?*\x00-\x1f]')


def safe(name: str) -> str:
    return BAD.sub("_", name).strip().rstrip(".") or "_"


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--user", required=True)
    p.add_argument("--out", required=True)
    args = p.parse_args()

    s = get_settings()
    conn = connect(s.database)
    init_db(conn)
    user = conn.execute("SELECT id FROM users WHERE username = ?", (args.user,)).fetchone()
    if user is None:
        sys.exit(f"Chua co user '{args.user}'.")
    rows = conn.execute(
        "SELECT n.id, n.title, n.content, n.source, n.status, f.name AS folder FROM notes n "
        "LEFT JOIN folders f ON f.id = n.folder_id WHERE n.user_id = ? ORDER BY f.name, n.title", (user["id"],)
    ).fetchall()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    with (out / "_danh_sach.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["id", "title", "folder", "source", "status", "so_ky_tu", "file"])
        for r in rows:
            d = out / safe(r["folder"]) if r["folder"] else out
            d.mkdir(exist_ok=True)
            path = d / f"{safe(r['title'])}.md"
            path.write_text(r["content"], encoding="utf-8")
            w.writerow([r["id"], r["title"], r["folder"] or "", r["source"], r["status"], len(r["content"]),
                        str(path.relative_to(out))])
    print(f"Da xuat {len(rows)} ghi chu vao {out} (danh sach: {out / '_danh_sach.csv'})")
    failed = [r["title"] for r in rows if r["status"] != "ready"]
    if failed:
        print(f"Chu y: {len(failed)} ghi chu chua lap chi muc xong / loi: {', '.join(failed[:10])}")


if __name__ == "__main__":
    main()

"""Xep lai ghi chu vao thu muc theo file _danh_sach.csv (do export_notes.py tao ra).

Dung sau khi nap lai ghi chu bang import_folder.py (script do khong tao thu muc). Chay tu thu muc backend:
    python scripts/assign_folders.py --user hoanglong --list ../eval/export/_danh_sach.csv
Chi doc cot `title` va `folder`; tao thu muc neu chua co; ghi chu khong tim thay theo tieu de thi in ra va bo qua.
"""
import argparse
import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings  # noqa: E402
from app.core.db import connect, init_db  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--user", required=True)
    parser.add_argument("--list", required=True, help="duong dan _danh_sach.csv")
    args = parser.parse_args()

    conn = connect(get_settings().database)
    init_db(conn)
    user = conn.execute("SELECT id FROM users WHERE username = ?", (args.user,)).fetchone()
    if user is None:
        sys.exit(f"Chua co user '{args.user}'.")
    uid = user["id"]

    with open(args.list, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))

    folder_ids: dict[str, int] = {}
    moved, missing = 0, []
    for r in rows:
        name = (r.get("folder") or "").strip()
        if not name:
            continue
        if name not in folder_ids:
            row = conn.execute("SELECT id FROM folders WHERE user_id = ? AND name = ?", (uid, name)).fetchone()
            if row is None:
                row = conn.execute("INSERT INTO folders(user_id, name) VALUES (?, ?) RETURNING id", (uid, name)).fetchone()
            folder_ids[name] = row[0]
        cur = conn.execute("UPDATE notes SET folder_id = ? WHERE user_id = ? AND title = ?",
                           (folder_ids[name], uid, r["title"]))
        if cur.rowcount:
            moved += 1
        else:
            missing.append(r["title"])
    conn.commit()
    print(f"{len(folder_ids)} thu muc, da xep {moved}/{len(rows)} ghi chu.")
    for t in missing:
        print(f"  khong tim thay ghi chu: {t}")


if __name__ == "__main__":
    main()

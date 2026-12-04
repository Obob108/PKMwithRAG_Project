"""Dat lai mat khau cho tai khoan da co (chay tu thu muc backend, khi quen mat khau va khong dung duoc email):

    python scripts/set_password.py <username>

Mat khau chi luu ban bam argon2, khong xem lai duoc; chi dat moi duoc. Chi nguoi co quyen vao may chu moi chay duoc.
Tang token_version: moi phien dang nhap cu cua tai khoan nay het hieu luc.
"""
import argparse
import getpass
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from argon2 import PasswordHasher  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.core.db import connect, init_db  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("username")
    args = parser.parse_args()

    conn = connect(get_settings().database)
    init_db(conn)
    row = conn.execute("SELECT id, role FROM users WHERE username = ?", (args.username,)).fetchone()
    if row is None:
        sys.exit(f"Khong co tai khoan '{args.username}'.")

    password = getpass.getpass("Mat khau moi: ")
    if len(password) < 6 or password != getpass.getpass("Nhap lai: "):
        sys.exit("Mat khau qua ngan (< 6 ky tu) hoac khong khop.")

    conn.execute(
        "UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?",
        (PasswordHasher().hash(password), row["id"]),
    )
    conn.commit()
    print(f"Da dat mat khau moi cho '{args.username}' (role: {row['role']}).")


if __name__ == "__main__":
    main()

"""Lich su hoi dap: luu cau hoi va cau tra loi (kem nguon) vao bang messages, nhom theo phien (session_id).

- Moi phien la mot cuoc tro chuyen; session_id do may chu sinh (uuid) o cau hoi dau tien, client gui lai de hoi tiep.
- Chi chu tai khoan doc/xoa duoc phien cua minh (moi truy van loc theo user_id). Admin khong co API doc bang nay.
- Chi luu cau hoi da duoc tra loi (ke ca "khong tim thay"); loi goi LLM khong luu.
"""
import json
import re
import uuid

SESSION_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")
TITLE_CHARS = 80


class NotFound(Exception):
    pass


def new_session_id() -> str:
    return uuid.uuid4().hex


def valid_session_id(session_id: str) -> bool:
    return bool(SESSION_RE.match(session_id or ""))


def save_turn(conn, user_id: int, session_id: str, question: str, answer: str, sources: list[dict]) -> None:
    """Ghi mot luot hoi dap (2 dong: user + assistant) trong cung mot giao dich."""
    conn.execute(
        "INSERT INTO messages(user_id, session_id, role, content, sources_json) VALUES (?, ?, 'user', ?, NULL)",
        (user_id, session_id, question),
    )
    conn.execute(
        "INSERT INTO messages(user_id, session_id, role, content, sources_json) VALUES (?, ?, 'assistant', ?, ?)",
        (user_id, session_id, answer, json.dumps(sources, ensure_ascii=False)),
    )
    conn.commit()


def list_sessions(conn, user_id: int, limit: int = 50) -> list[dict]:
    """Cac phien moi nhat truoc; tieu de = cau hoi dau tien (cat ngan)."""
    rows = conn.execute(
        """
        SELECT m.session_id, COUNT(*) AS n, MAX(m.created_at) AS updated_at, MAX(m.id) AS last_id,
               (SELECT f.content FROM messages f
                 WHERE f.user_id = m.user_id AND f.session_id = m.session_id AND f.role = 'user'
                 ORDER BY f.id LIMIT 1) AS first_question
        FROM messages m WHERE m.user_id = ?
        GROUP BY m.user_id, m.session_id
        ORDER BY last_id DESC LIMIT ?
        """,
        (user_id, limit),
    ).fetchall()
    out = []
    for r in rows:
        title = " ".join((r["first_question"] or "").split())
        if len(title) > TITLE_CHARS:
            title = title[: TITLE_CHARS - 1] + "…"
        out.append({"session_id": r["session_id"], "title": title or "Cuộc trò chuyện",
                    "messages": int(r["n"]), "updated_at": r["updated_at"]})
    return out


def get_session(conn, user_id: int, session_id: str) -> list[dict]:
    rows = conn.execute(
        "SELECT id, role, content, sources_json, created_at FROM messages "
        "WHERE user_id = ? AND session_id = ? ORDER BY id",
        (user_id, session_id),
    ).fetchall()
    if not rows:
        raise NotFound(session_id)
    return [{"id": r["id"], "role": r["role"], "content": r["content"],
             "sources": json.loads(r["sources_json"]) if r["sources_json"] else [],
             "created_at": r["created_at"]} for r in rows]


def delete_session(conn, user_id: int, session_id: str) -> None:
    cur = conn.execute("DELETE FROM messages WHERE user_id = ? AND session_id = ?", (user_id, session_id))
    conn.commit()
    if cur.rowcount == 0:
        raise NotFound(session_id)

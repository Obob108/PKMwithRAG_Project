"""Do thoi gian BGE-m3 tren CPU cho bao cao (chuong 5 - hieu nang). KHONG doc/ghi CSDL, khong dong vao du lieu that.

Do 3 thu:
  1. Thoi gian nap model BGE-m3 (lan dau khoi dong backend).
  2. Thoi gian embedding MOT ghi chu = chia doan (chunk_markdown, giong indexer) + encode cac doan.
     Day la phan ton thoi gian nhat cua lap chi muc; phan con lai (ghi pgvector, tinh lien ket) chi vai tram ms.
  3. Thoi gian embedding MOT cau hoi (buoc dau tien cua moi lan hoi dap).

Nen TAT backend (uvicorn) truoc khi do de khong tranh CPU. Chay tu thu muc backend:
    python scripts/bench_index.py --dir ../eval/export --n 10
"""
import argparse
import random
import statistics
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings  # noqa: E402
from app.services.chunking import chunk_markdown  # noqa: E402
from app.services.embedding import Embedder  # noqa: E402

QUESTIONS = [
    "Quy tắc 72 dùng để ước tính điều gì?",
    "Hiệu ứng nhà kính hoạt động thế nào?",
    "What is loss aversion in prospect theory?",
    "Con số Dunbar là bao nhiêu?",
    "Vì sao mở rộng đường không giảm tắc đường?",
]


def stats(xs: list[float]) -> str:
    return (f"trung binh {statistics.mean(xs):.2f}s | trung vi {statistics.median(xs):.2f}s | "
            f"nho nhat {min(xs):.2f}s | lon nhat {max(xs):.2f}s")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--dir", default="../eval/export", help="thu muc chua cac file .md")
    p.add_argument("--n", type=int, default=10, help="so ghi chu lay ngau nhien de do")
    p.add_argument("--seed", type=int, default=1)
    args = p.parse_args()

    files = sorted(f for f in Path(args.dir).rglob("*.md") if not f.name.startswith("_"))
    if not files:
        sys.exit(f"Khong thay file .md trong {args.dir}")
    picked = random.Random(args.seed).sample(files, min(args.n, len(files)))

    s = get_settings()
    emb = Embedder(s.embedding_model)
    t = time.perf_counter()
    emb.encode(["khoi dong"])  # nap model + lan chay dau (khong tinh vao so do ghi chu)
    load_s = time.perf_counter() - t
    print(f"Nap model {s.embedding_model}: {load_s:.1f}s")

    per_note, n_chunks, n_chars = [], [], []
    for i, f in enumerate(picked, 1):
        text = f.read_text(encoding="utf-8")
        t = time.perf_counter()
        chunks = chunk_markdown(text)
        emb.encode([c.embed_text() for c in chunks])
        dt = time.perf_counter() - t
        per_note.append(dt)
        n_chunks.append(len(chunks))
        n_chars.append(len(text))
        print(f"[{i}/{len(picked)}] {f.stem}: {len(text)} ky tu, {len(chunks)} doan -> {dt:.2f}s", flush=True)

    per_q = []
    for q in QUESTIONS:
        t = time.perf_counter()
        emb.encode([q])
        per_q.append(time.perf_counter() - t)

    print("\n== KET QUA ==")
    print(f"So ghi chu do: {len(picked)} (do dai trung binh {statistics.mean(n_chars):.0f} ky tu, "
          f"{statistics.mean(n_chunks):.1f} doan/ghi chu)")
    print(f"Embedding 1 ghi chu: {stats(per_note)}")
    print(f"Embedding 1 doan:    trung binh {sum(per_note) / sum(n_chunks):.2f}s")
    print(f"Embedding 1 cau hoi: {stats(per_q)}")


if __name__ == "__main__":
    main()

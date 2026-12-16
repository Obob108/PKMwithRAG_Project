"""Cham chat luong CAU TRA LOI RAG (dung / du / bam nguon) va kha nang TU CHOI cau ngoai pham vi.

Buoc 1 - sinh cau tra loi (goi Gemini that; chay tu thu muc backend):
    python scripts/answer_eval.py run --user hoanglong --questions ../eval/questions_100.jsonl --part test --n 20 \
        --oos ../eval/out_of_scope.txt --out ../eval/answers.csv
    (them --use-graph de cham ban truy hoi lai; mac dinh giong app: vector thuan)
Buoc 2 - mo answers.csv bang Excel, doc cau tra loi + nguon, dien cac cot dung (0-2), du (0-2), bam_nguon (0/1),
         tu_choi (0/1, chi dong out_of_scope). Thang diem: xem app/services/answer_eval.py.
Buoc 3 - tong hop:
    python scripts/answer_eval.py score --file ../eval/answers.csv
"""
import argparse
import csv
import random
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.answer_eval import summarize_answers  # noqa: E402

COLUMNS = ["id", "type", "question", "gold", "answer", "sources", "gold_trong_nguon", "giay",
           "dung", "du", "bam_nguon", "tu_choi", "ghi_chu"]


def cmd_run(args) -> None:
    from app.core.config import get_settings
    from app.core.db import Database, connect, init_db
    from app.services.embedding import Embedder
    from app.services.evaluation import load_questions, split_questions
    from app.services.llm import GeminiClient, LLMBusy
    from app.services.rag import answer_question
    from app.services.vector_store import make_vector_stores

    s = get_settings()
    if not s.gemini_api_key:
        sys.exit("Chua co GEMINI_API_KEY trong .env")
    conn = connect(s.database)
    init_db(conn)
    user = conn.execute("SELECT id FROM users WHERE username = ?", (args.user,)).fetchone()
    if user is None:
        sys.exit(f"Chua co user '{args.user}'.")
    uid = user["id"]

    qs = split_questions(load_questions(args.questions), args.part)
    if args.n and len(qs) > args.n:  # tap con co dinh (seed) chia deu direct / multi
        rng = random.Random(args.seed)
        by = {}
        for q in qs:
            by.setdefault(q.type, []).append(q)
        picked = []
        for t, g in sorted(by.items()):
            picked += rng.sample(g, min(len(g), round(args.n * len(g) / len(qs))))
        qs = sorted(picked, key=lambda q: q.id)
    items = [(q.id, q.type, q.question, q.gold_notes) for q in qs]
    if args.oos:
        lines = [x.strip() for x in Path(args.oos).read_text(encoding="utf-8-sig").splitlines()]
        items += [(f"oos{i:02d}", "out_of_scope", x, ()) for i, x in enumerate((x for x in lines if x and not x.startswith("#")), 1)]

    store = make_vector_stores(s, Database(s.database)).get(uid, conn=conn)
    embedder = Embedder(s.embedding_model)
    llm = GeminiClient(s.gemini_api_key, s.gemini_model, fallbacks=s.gemini_fallbacks)
    if args.timeout > 0:  # khong co timeout thi mot lan goi Gemini bi treo se lam ca script dung mai
        from google import genai
        from google.genai import types
        llm._client = genai.Client(api_key=s.gemini_api_key,
                                   http_options=types.HttpOptions(timeout=int(args.timeout * 1000)))
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    done: dict[str, list[str]] = {}
    if args.resume and out.exists():  # giu cac cau da co cau tra loi (khong loi), chi chay lai phan con lai
        with out.open(encoding="utf-8-sig", newline="") as f:
            for row in csv.reader(f):
                if row and row[0] != "id" and len(row) >= 5 and row[4] and not row[4].startswith("(LOI"):
                    done[row[0]] = row
        print(f"--resume: giu {len(done)} cau da co, chay lai {sum(1 for it in items if it[0] not in done)} cau")
    print(f"{len(items)} cau ({'truy hoi lai' if args.use_graph else 'vector thuan'}), nghi {args.sleep}s giua cac cau")
    with out.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(COLUMNS)
        quota_hit = False
        for i, (qid, qtype, question, gold) in enumerate(items, 1):
            if qid in done:
                w.writerow(done[qid])
                f.flush()
                print(f"[{i}/{len(items)}] {qid} (giu ban cu)")
                continue
            if quota_hit:  # da het luot trong ngay: ghi dong loi de lan --resume sau chay lai, khong goi Gemini nua
                w.writerow([qid, qtype, question, " + ".join("/".join(g) for g in gold), "(LOI: het han muc Gemini)",
                            "", "", "", "", "", "", "", ""])
                f.flush()
                print(f"[{i}/{len(items)}] {qid} bo qua (het han muc)")
                continue
            t0 = time.monotonic()
            r = None
            for attempt in range(3):
                try:
                    r = answer_question(conn, store, embedder, llm, uid, question, top_k=s.retrieve_top_k,
                                        context_k=s.context_top_k, rrf_k=s.rrf_k, use_graph=args.use_graph,
                                        graph_mode="supplement", graph_slots=s.chat_graph_slots)
                    break
                except LLMBusy as e:
                    if args.stop_on_quota and getattr(e.__cause__, "code", None) == 429:
                        print("  Gemini bao 429 (het luot goi trong ngay) -> dung goi Gemini, chay lai --resume vao ngay mai.")
                        quota_hit = True
                        break
                    print("  Gemini qua tai, doi 30s...")
                    time.sleep(30)
                except Exception as e:  # noqa: BLE001  het thoi gian cho / rot mang: thu lai, khong dung ca script
                    print(f"  Loi goi Gemini ({type(e).__name__}), doi 30s roi thu lai...")
                    time.sleep(30)
            if r is None:
                r = {"answer": "(LOI: het han muc Gemini)" if quota_hit else "(LOI: Gemini qua tai)", "sources": []}
            secs = time.monotonic() - t0
            titles = [x["title"] for x in r["sources"]]
            gold_hit = "" if not gold else str(int(all(any(g in titles for g in grp) for grp in gold)))
            w.writerow([qid, qtype, question, " + ".join("/".join(g) for g in gold), r["answer"],
                        "\n".join(f"[{x['n']}] {x['title']}" + (f" > {x['heading']}" if x["heading"] else "")
                                  for x in r["sources"]),
                        gold_hit, f"{secs:.1f}", "", "", "", "", ""])
            f.flush()
            print(f"[{i}/{len(items)}] {qid} {secs:.1f}s")
            time.sleep(args.sleep)
    print(f"Xong: {out}. Mo bang Excel de cham.")


def cmd_score(args) -> None:
    with open(args.file, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    r = summarize_answers(rows)

    def pct(x):
        return "—" if x is None else f"{x:.0%}"

    def avg(x):
        return "—" if x is None else f"{x:.2f}"

    print(f"Cau trong pham vi: {r['n_inscope']} (da cham du 3 cot: {r['graded']})")
    print(f"  Dung (0-2):      {avg(r['dung'])}")
    print(f"  Du (0-2):        {avg(r['du'])}")
    print(f"  Bam nguon (0-1): {avg(r['bam_nguon'])}   -> ty le co y bia: {pct(r['ty_le_bia'])}")
    print(f"  Hoan hao (dung 2, du 2, bam nguon): {pct(r['hoan_hao'])}")
    print(f"  Truy hoi lay du ghi chu dung (tu dong): {pct(r['gold_trong_nguon'])}")
    for t, v in r["by_type"].items():
        print(f"  - {t:<7} n={v['n']:<3} dung {avg(v['dung'])}  du {avg(v['du'])}  bam nguon {avg(v['bam_nguon'])}")
    print(f"Cau ngoai pham vi: {r['n_oos']}  -> tu choi dung: {pct(r['tu_choi'])} ({r['tu_choi_n']} cau da cham)")
    secs = [float(x["giay"]) for x in rows if x.get("giay")]
    if secs:
        secs.sort()
        print(f"Thoi gian moi cau (truy hoi + Gemini): trung vi {secs[len(secs) // 2]:.1f}s, cham nhat {secs[-1]:.1f}s")


def main() -> None:
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("run")
    a.add_argument("--user", required=True)
    a.add_argument("--questions", required=True)
    a.add_argument("--part", default="test", choices=["all", "dev", "test"])
    a.add_argument("--n", type=int, default=20, help="so cau trong pham vi (0 = tat ca)")
    a.add_argument("--seed", type=int, default=1)
    a.add_argument("--oos", default=None, help="file cau ngoai pham vi (moi dong mot cau)")
    a.add_argument("--use-graph", action="store_true")
    a.add_argument("--sleep", type=float, default=4.0, help="giay nghi giua cac cau (han muc Gemini)")
    a.add_argument("--out", default="../eval/answers.csv")
    a.add_argument("--resume", action="store_true", help="giu cac cau da tra loi trong file --out, chi chay lai cau thieu/loi")
    a.add_argument("--no-stop-on-quota", dest="stop_on_quota", action="store_false",
                   help="mac dinh gap 429 thi dung goi Gemini; co co nay thi van thu lai nhu cu")
    a.add_argument("--timeout", type=float, default=120, help="giay toi da cho moi lan goi Gemini (0 = khong gioi han)")
    b = sub.add_parser("score")
    b.add_argument("--file", default="../eval/answers.csv")
    args = p.parse_args()
    (cmd_run if args.cmd == "run" else cmd_score)(args)


if __name__ == "__main__":
    main()

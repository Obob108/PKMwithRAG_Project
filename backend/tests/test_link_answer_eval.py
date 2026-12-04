"""Logic thuan cua danh gia goi y lien ket (link_eval) va cham cau tra loi (answer_eval)."""
import math

from app.services.answer_eval import summarize_answers
from app.services.link_eval import Pair, note_pairs, parse_label, precision_rows, stratified_sample, wilson


def test_note_pairs_merge_directions_keep_max():
    ps = note_pairs([(1, 2, 0.7), (2, 1, 0.8), (1, 3, 0.66), (4, 4, 0.9), (5, None, 0.9)])
    assert sorted(ps, key=lambda p: (p.note_a, p.note_b)) == [Pair(1, 2, 0.8), Pair(1, 3, 0.66)]


def test_stratified_sample_covers_every_stratum_and_is_reproducible():
    pairs = [Pair(i, i + 1000, 0.6 + i / 1000) for i in range(300)]
    s1 = stratified_sample(pairs, 60, strata=3, seed=7)
    assert len(s1) == 60 and stratified_sample(pairs, 60, strata=3, seed=7) == s1
    for t in (1, 2, 3):
        assert sum(1 for _, tang in s1 if tang == t) == 20
    low = [p.score for p, t in s1 if t == 1]
    high = [p.score for p, t in s1 if t == 3]
    assert max(low) < min(high)
    assert len(stratified_sample(pairs[:10], 60)) == 10  # it hon n: lay het
    assert stratified_sample([], 10) == []


def test_wilson_and_precision_by_tau():
    lo, hi = wilson(8, 10)
    assert 0.44 < lo < 0.5 and 0.94 < hi < 0.97
    assert wilson(0, 0) == (0.0, 0.0)
    rows = precision_rows([(0.65, 0), (0.7, 1), (0.8, 1), (0.9, 1)], [0.6, 0.75, 0.95])
    assert [(r["n"], r["correct"]) for r in rows] == [(4, 3), (2, 2), (0, 0)]
    assert rows[0]["precision"] == 0.75 and math.isnan(rows[2]["precision"])


def test_parse_label():
    assert [parse_label(x) for x in ("1", " 0 ", "x", "Có", "không", "", "?")] == [1, 0, 1, 1, 0, None, None]


def test_summarize_answers():
    rows = [
        {"type": "direct", "dung": "2", "du": "2", "bam_nguon": "1", "gold_trong_nguon": "1"},
        {"type": "multi", "dung": "1", "du": "1", "bam_nguon": "0", "gold_trong_nguon": "0"},
        {"type": "multi", "dung": "", "du": "", "bam_nguon": "", "gold_trong_nguon": "1"},  # chua cham
        {"type": "out_of_scope", "tu_choi": "1"},
        {"type": "out_of_scope", "tu_choi": "0"},
    ]
    r = summarize_answers(rows)
    assert r["n_inscope"] == 3 and r["graded"] == 2 and r["n_oos"] == 2
    assert r["dung"] == 1.5 and r["bam_nguon"] == 0.5
    assert r["hoan_hao"] == 0.5 and r["ty_le_bia"] == 0.5 and r["tu_choi"] == 0.5
    assert abs(r["gold_trong_nguon"] - 2 / 3) < 1e-9
    assert r["by_type"]["multi"]["n"] == 2 and r["by_type"]["direct"]["dung"] == 2


def test_split_questions_uses_explicit_part(tmp_path):
    from app.services.evaluation import load_questions, split_questions
    f = tmp_path / "q.jsonl"
    f.write_text('{"id": "a", "question": "?", "gold_notes": ["X"], "part": "dev"}\n'
                 '{"id": "b", "question": "?", "gold_notes": ["X"], "part": "test"}\n'
                 '{"id": "c", "question": "?", "gold_notes": ["X"], "part": "test"}\n', encoding="utf-8")
    qs = load_questions(f)
    assert [q.id for q in split_questions(qs, "dev")] == ["a"]
    assert [q.id for q in split_questions(qs, "test")] == ["b", "c"]

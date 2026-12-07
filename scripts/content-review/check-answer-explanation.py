#!/usr/bin/env python3
"""C-1 內容審查機械比對腳本：檢查題目答案與詳解一致性。

掃描 public/content-data/papers/*.json 全部題目（9,210 題），檢核三大面向：
  1. 詳解結論／選項字母與考選部正式答案是否矛盾
  2. 詳解引用的選項內容（文字、組合題①②③、數值、英文專有名詞）與題目四個選項是否對不上
  3. 更正答案、一題多答（如 A or B）、送分題在詳解裡是否缺標示或與答案欄衝突

使用方式：
  python3 scripts/content-review/check-answer-explanation.py
  python3 scripts/content-review/check-answer-explanation.py --recent-only
  python3 scripts/content-review/check-answer-explanation.py --json-out /tmp/c1-candidates.json
"""

from __future__ import annotations

import argparse
import glob
import json
import os
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATA_DIR = REPO_ROOT / "public" / "content-data"

# 負向與正向題幹辨識
NEG_STEM_RE = re.compile(
    r"(?:何者錯誤|敘述錯誤|不正確|最不適當|最不恰當|最不適合|最不合適|最不適宜|最不合宜|"
    r"最不需要|最不可能|最不符合|何者不適當|何者不恰當|何者不合適|何者不適宜|何者為非|"
    r"何者除外|不包括|不包含|最無關|何者無關|不屬於|不適合|不宜|不建議|不會出現|不會發生|"
    r"非屬|錯誤者|不妥|不適當者|不恰當者|最不具|最不優先|最不需|不應|並非|何者非|下列何者非|"
    r"最不常見|最少見|最不典型|不正確者|有誤|最不)"
)
POS_STEM_RE = re.compile(
    r"(?:何者正確|敘述正確|最適當|最恰當|最合適|最適合|最適宜|最正確|何者為是|正確者)"
)

# 詳解結論句型（抓取結論字母）
CONCL_PATTERNS = [
    re.compile(r"(?:答案|正解)[為是：:\s]*[\(（]?([A-D])[\)）]?(?![A-Za-z0-9\-])"),
    re.compile(r"(?:故選|應選|因此選|所以選|選擇|選取)\s*[\(（]?([A-D])[\)）]?(?![A-Za-z0-9\-])"),
    re.compile(
        r"(?:故|因此|所以)\s*[\(（]?([A-D])[\)）]?\s*(?:選項)?(?:為|是)?"
        r"(?:正確|最正確|最適當|最合適|最可能|最符合|為正解|為答案|錯誤|不正確|不適當|為誤|非正確)(?![A-Za-z0-9])"
    ),
    re.compile(r"[\(（]([A-D])[\)）]\s*(?:為|是)(?:正解|正確答案|最正確|最適當)"),
]

# 非選項字母的醫學縮寫前綴（如 胞嘧啶(C)、維生素(D)、流產次數(A)、成人(A)）
NON_OPT_BEFORE_RE = re.compile(
    r"(?:維生素|肝炎|型|級|類|嘧啶|嘌呤|病毒|抗原|抗體|血清|V$|Rh0?|因子|蛋白|補體|"
    r"成人|兒童|父母|流產|懷孕|生產|次數|能力|報酬|群|期|度|組|段|區|位|點|線|管|柱|葉|核|帶|鏈|環|"
    r"素|酶|酸|醇|酯|胺|肽|糖|脂|血型|指標|分數|模式|階段|概念|方案|組別|甲|乙|丙|丁)\s*$"
)

# wrong_options_reason 中跨項引用前綴（例如「而非（B）」「與（A）」「選擇（A）」）
WR_CROSSREF_BEFORE_RE = re.compile(
    r"(?:與|和|及|跟|或|非|而非|不是|如|見|較|比|同|屬|即|為|應為|應選|故|選|選擇|"
    r"僅|只有|才是|乃|由|對|從|於|之|在|以|將|把|使|讓|除|除了|若|像|參考|正解|答案|"
    r"不同於|相反於|反於|相較於|優於|劣於|高於|低於|多於|少於|大於|小於|不同|區分|混淆|敘述是|標準答案|選項)\s*$"
)

# 合法的題目領域詞彙（非考題爭議／更正聲明）
HARMLESS_OFFICIAL_RE = re.compile(
    r"官方(?:之)?(?:工作說明書|補助標準|授權|機構|統計資料|指派|標準)|"
    r"更正被扭曲|核對更正|並改正缺失|證書為考選部頒發|114-1\s*年考選部答案|"
    r"引發爭議|減少爭議|具爭議|有疑義|醫療異常或糾紛|標準答案\b"
)

NUM_RE = re.compile(r"\d+(?:\.\d+)?")
ENG_RE = re.compile(r"[A-Za-z][A-Za-z0-9\-]{3,}")


def parse_answer(ans: str | None) -> dict[str, Any]:
    raw = (ans or "").strip()
    if "送分" in raw:
        return {"type": "bonus", "letters": {"A", "B", "C", "D"}, "orig": None, "raw": raw}
    m = re.match(r"^([A-D])\s*[（(]原[為給]([A-D])[）)]$", raw)
    if m:
        return {"type": "corrected", "letters": {m.group(1)}, "orig": m.group(2), "raw": raw}
    if re.search(r"\bor\b|或", raw, re.I):
        ls = set(re.findall(r"[A-D]", raw.upper()))
        return {"type": "multi", "letters": ls, "orig": None, "raw": raw}
    if raw in ("A", "B", "C", "D"):
        return {"type": "single", "letters": {raw}, "orig": None, "raw": raw}
    return {"type": "unknown", "letters": set(), "orig": None, "raw": raw}


def norm_text(s: str | None) -> str:
    return re.sub(r"[\s，,。；;：:、（）()「」『』《》\[\]\"'．·\-—–]", "", (s or "").lower())


def char_bigrams(s: str | None) -> set[str]:
    t = norm_text(s)
    if len(t) < 2:
        return set(t)
    return {t[i : i + 2] for i in range(len(t) - 1)}


def sitting_year(exam_sitting: str) -> int:
    return int(exam_sitting.split("-", 1)[0])


def extract_wr_headers(wr: str) -> list[tuple[int, int, str]]:
    """擷取 wrong_options_reason 中位於開頭或分句處的選項標頭（A）～（D）。"""
    headers: list[tuple[int, int, str]] = []
    for m in re.finditer(r"[\(（]([A-D])[\)）]", wr):
        pos = m.start()
        prefix = wr[:pos]
        if pos == 0 or "\n" in prefix[max(0, pos - 4) :]:
            headers.append((m.start(), m.end(), m.group(1)))
            continue
        before = prefix.rstrip(" \t")
        if before and before[-1] in "；;。":
            headers.append((m.start(), m.end(), m.group(1)))
    return headers


def extract_option_letters_in_text(txt: str) -> set[str]:
    """擷取內文中可能是選項字母的（A）～（D），排除醫學縮寫（如胞嘧啶(C)、V(D)J）。"""
    found: set[str] = set()
    for m in re.finditer(r"[\(（]([A-D])[\)）]", txt):
        pos = m.start()
        prefix = txt[:pos]
        # 位於開頭、換行後或句讀分隔後一定是選項標頭
        if pos == 0 or "\n" in prefix[max(0, pos - 4) :]:
            found.add(m.group(1))
            continue
        before_raw = prefix.rstrip(" \t")
        if before_raw and before_raw[-1] in "；;。、，,：:":
            found.add(m.group(1))
            continue
        before = txt[max(0, pos - 6) : pos]
        after = txt[m.end() : m.end() + 2]
        if NON_OPT_BEFORE_RE.search(before):
            continue
        if after.startswith("J") and before.endswith("V"):
            continue
        found.add(m.group(1))
    return found


def check_question(q: dict[str, Any]) -> list[dict[str, str]]:
    findings: list[dict[str, str]] = []

    def add(rule: str, category: str, severity: str, detail: str) -> None:
        findings.append(
            {"rule": rule, "category": category, "severity": severity, "detail": detail}
        )

    ans_info = parse_answer(q.get("answer"))
    atype = ans_info["type"]
    valid_letters: set[str] = ans_info["letters"]
    orig_letter: str | None = ans_info["orig"]

    stem = (q.get("stem") or "").strip()
    opts = {L: (q.get(f"option_{L.lower()}") or "").strip() for L in "ABCD"}
    cr = (q.get("correct_reason") or "").strip()
    wr = (q.get("wrong_options_reason") or "").strip()
    en = (q.get("extra_notes") or "").strip()
    en_main = en.split("【值得注意的選項")[0].strip()
    exp = (q.get("explanation_text") or "").strip()

    if atype == "unknown":
        add("UNKNOWN_ANSWER_FORMAT", "special", "high", f"無法解析答案格式：{q.get('answer')!r}")
        return findings

    # =========================================================================
    # 0. 結構異常檢查（欄位缺失或切分失敗）
    # =========================================================================
    if not exp:
        add("EXPLANATION_STRUCTURE_ERROR", "letter", "high", "explanation_text 為空")
    if not cr:
        add("EXPLANATION_STRUCTURE_ERROR", "letter", "high", "correct_reason 為空")
    if not wr and atype != "bonus":
        add("EXPLANATION_STRUCTURE_ERROR", "letter", "high", "wrong_options_reason 為空（非送分題）")
    if "其餘選項為何錯" in cr or "正解為何對" in wr:
        add(
            "EXPLANATION_STRUCTURE_ERROR",
            "letter",
            "high",
            "詳解段落切分異常（correct_reason 混入「其餘選項為何錯」或反之）",
        )

    wr_headers = extract_wr_headers(wr)
    wr_header_letters = [h[2] for h in wr_headers]

    # =========================================================================
    # 1. 單一答案與更正答案：字母、結構與極性比對
    # =========================================================================
    if atype in ("single", "corrected"):
        ans = next(iter(valid_letters))

        # 1A. 結論句字母矛盾
        for field_name, txt in (("correct_reason", cr), ("extra_notes", en_main)):
            for pat in CONCL_PATTERNS:
                for m in pat.finditer(txt):
                    letter = m.group(1)
                    if letter == ans:
                        continue
                    ctx_start = max(0, m.start() - 10)
                    ctx_end = min(len(txt), m.end() + 10)
                    ctx = txt[ctx_start:ctx_end]
                    before_near = txt[max(0, m.start() - 6) : m.start()]
                    if re.search(r"原[為給]|原答案|考選部原|原公布", ctx):
                        continue
                    if re.search(r"而非|不是|非|誤選|易選|容易選|極易選擇", before_near):
                        continue
                    add(
                        "CONCLUSION_LETTER_MISMATCH",
                        "letter",
                        "high",
                        f"{field_name} 結論提及 ({letter}) 與答案 {q['answer']} 矛盾：{ctx!r}",
                    )
                    break

        # 1B. correct_reason 開頭選項字母矛盾
        m_lead = re.match(r"^(?:選項\s*)?[\(（]([A-D])[\)）]", cr)
        if not m_lead:
            m_lead = re.match(r"^(?:選項\s*)?([A-D])(?:選項|為|是|正確|錯誤|不正確|敘述|[：:])", cr)
        if m_lead and m_lead.group(1) != ans:
            add(
                "CR_LEADING_LETTER_MISMATCH",
                "letter",
                "high",
                f"correct_reason 開頭為 ({m_lead.group(1)})，答案為 {q['answer']}：{cr[:60]!r}",
            )

        # 1C. correct_reason 出現其他選項字母
        cr_letters = extract_option_letters_in_text(cr)
        other_cr = cr_letters - {ans}
        if other_cr:
            sev = "high" if ans not in cr_letters else "medium"
            add(
                "CR_MENTIONS_OTHER_OPTION",
                "letter",
                sev,
                f"correct_reason 出現其他選項字母 {sorted(other_cr)}（答案 {ans}）：{cr[:90]!r}",
            )

        # 1D. 答案字母出現在 wrong_options_reason 標頭，或補集不符
        if ans in wr_header_letters:
            add(
                "ANS_IN_WR_HEADER",
                "letter",
                "high",
                f"答案 ({ans}) 出現在 wrong_options_reason 條列標頭 {wr_header_letters}",
            )
        wr_header_set = set(wr_header_letters)
        if len(wr_header_set) == 3 and ({"A", "B", "C", "D"} - wr_header_set) != {ans}:
            add(
                "WR_COMPLEMENT_MISMATCH",
                "letter",
                "high",
                f"wrong_options_reason 條列 {sorted(wr_header_set)}，缺漏選項與答案 ({ans}) 不符",
            )

        # 1E. wrong_options_reason 有使用 (X) 標示卻遺漏某個錯誤選項
        if wr and atype == "single":
            wr_all_parens = extract_option_letters_in_text(wr)
            expected_wr = {"A", "B", "C", "D"} - {ans}
            if wr_all_parens:
                missing_wr = sorted(expected_wr - wr_all_parens)
                if missing_wr:
                    add(
                        "WR_MISSING_WRONG_LETTER",
                        "letter",
                        "medium",
                        f"wrong_options_reason 出現 {sorted(wr_all_parens)}，遺漏錯誤選項 {missing_wr}",
                    )
                # 檢查 (ans) 出現在 wr 中且非跨項引用
                if ans in wr_all_parens and ans not in wr_header_letters:
                    for m in re.finditer(rf"[\(（]{ans}[\)）]", wr):
                        before = wr[max(0, m.start() - 14) : m.start()]
                        if NON_OPT_BEFORE_RE.search(before):
                            continue
                        if WR_CROSSREF_BEFORE_RE.search(before):
                            continue
                        after = wr[m.end() : min(len(wr), m.end() + 20)]
                        add(
                            "ANS_IN_WR_BODY",
                            "letter",
                            "medium",
                            f"wrong_options_reason 內文出現 ({ans})：{before!r}({ans}){after!r}",
                        )
                        break

        # 1F. 題幹極性與詳解極性衝突
        is_neg = bool(NEG_STEM_RE.search(stem))
        is_pos = bool(POS_STEM_RE.search(stem)) and not is_neg
        if is_pos:
            if re.search(
                rf"[\(（]{ans}[\)）]\s*(?:為|是|敘述|選項)?\s*(?:錯誤|不正確|不適當|有誤|為誤)",
                cr,
            ):
                add(
                    "POLARITY_CONTRADICTION",
                    "letter",
                    "high",
                    f"正向題幹但 correct_reason 稱 ({ans}) 錯誤：{cr[:80]!r}",
                )
            if re.search(r"(?:亦屬正確|也屬正確|亦為正確|也為正確|亦正確|同樣正確|皆為正確|其實也正確|學理上也正確)", wr):
                add(
                    "POLARITY_CONTRADICTION",
                    "letter",
                    "high",
                    f"正向題幹但 wrong_options_reason 稱他選項亦正確：{wr[:90]!r}",
                )
        elif is_neg:
            if re.search(
                rf"(?:故|因此|所以)?[\(（]{ans}[\)）]\s*(?:為|是)?\s*(?:正確|最適當|最正確)(?!答案|選項|之選|解答)",
                cr,
            ):
                add(
                    "POLARITY_CONTRADICTION",
                    "letter",
                    "high",
                    f"負向題幹但 correct_reason 稱 ({ans}) 正確：{cr[:80]!r}",
                )
            for m in re.finditer(
                r"(?:^|[；;。\n])\s*[\(（]([A-D])[\)）]\s*(?:為|是|亦屬|也屬|亦為|也為|敘述)?\s*(?:錯誤|不正確|有誤|不適當)",
                wr,
            ):
                if m.group(1) != ans:
                    add(
                        "POLARITY_CONTRADICTION",
                        "letter",
                        "high",
                        f"負向題幹但 wrong_options_reason 稱 ({m.group(1)}) 錯誤：{wr[m.start():m.start()+80]!r}",
                    )
                    break

        # =====================================================================
        # 2. 詳解引用之選項內容 vs 四個選項一致性
        # =====================================================================
        # 2A. 圓圈編號組合題（①②③④）
        opt_circled: dict[str, frozenset[str]] = {}
        for L, t in opts.items():
            cs = re.findall(r"[①②③④⑤⑥⑦⑧⑨⑩]", t)
            rem = re.sub(r"[①②③④⑤⑥⑦⑧⑨⑩、，,\s僅只與和及均皆正確錯誤]", "", t)
            if len(cs) >= 1 and len(rem) <= 2:
                opt_circled[L] = frozenset(cs)
        if len(opt_circled) == 4 and len(set(opt_circled.values())) == 4:
            ans_set = opt_circled[ans]
            all_items = set().union(*opt_circled.values())
            non_ans_items = all_items - ans_set
            # CR 結論組合與答案不符
            for m in re.finditer(
                r"(?:故|因此|所以|綜上|僅|為|是|選|包含|包括|答案[為是：:]?|正解[為是：:]?)\s*"
                r"(?:[\(（][A-D][\)）]\s*)?([①②③④⑤⑥⑦⑧⑨⑩](?:[、，,\s與和及]?[①②③④⑤⑥⑦⑧⑨⑩])+)",
                cr,
            ):
                after = cr[m.end() : m.end() + 10]
                if re.search(r"錯|不正確|不當|不符|非|無關|誤", after):
                    continue
                cs = frozenset(re.findall(r"[①②③④⑤⑥⑦⑧⑨⑩]", m.group(1)))
                if cs in opt_circled.values() and cs != ans_set:
                    add(
                        "CIRCLED_COMBO_MISMATCH",
                        "content",
                        "high",
                        f"組合題 correct_reason 組合 {''.join(sorted(cs))} 與答案 {ans}({''.join(sorted(ans_set))}) 不符",
                    )
                    break
            # WR 分句開頭排除屬於答案的項目
            for m in re.finditer(
                r"(?:^|[；;。\n])\s*([①②③④⑤⑥⑦⑧⑨⑩](?:[、，,\s與和及]?[①②③④⑤⑥⑦⑧⑨⑩])*)",
                wr,
            ):
                items = set(re.findall(r"[①②③④⑤⑥⑦⑧⑨⑩]", m.group(1)))
                if frozenset(items) in [v for k, v in opt_circled.items() if k != ans]:
                    continue
                overlap = items & ans_set
                if overlap:
                    add(
                        "CIRCLED_COMBO_MISMATCH",
                        "content",
                        "high",
                        f"組合題 wrong_options_reason 排除答案所含項目 {''.join(sorted(overlap))}（答案 {ans}={''.join(sorted(ans_set))}）：{wr[m.start():m.start()+70]!r}",
                    )
                    break
            # CR 漏掉答案所含項目卻提到非答案項目
            missing_items = sorted(ans_set - set(re.findall(r"[①②③④⑤⑥⑦⑧⑨⑩]", cr)))
            if missing_items and any(i in cr for i in non_ans_items):
                add(
                    "CIRCLED_COMBO_MISMATCH",
                    "content",
                    "high",
                    f"組合題 correct_reason 漏寫答案項目 {''.join(missing_items)} 卻寫入非答案項目：{cr[:90]!r}",
                )

        # 2B. wrong_options_reason 各選項段落內容與對應選項文字比對（偵測錯置／張冠李戴）
        opt_norms = {L: norm_text(opts[L]) for L in "ABCD"}
        opt_bgs = {L: char_bigrams(opts[L]) for L in "ABCD"}
        uniq_bgs = {
            L: opt_bgs[L] - set().union(*(opt_bgs[K] for K in "ABCD" if K != L))
            for L in "ABCD"
        }
        opt_eng = {L: {w.lower() for w in ENG_RE.findall(opts[L])} for L in "ABCD"}
        uniq_eng = {
            L: opt_eng[L] - set().union(*(opt_eng[K] for K in "ABCD" if K != L))
            for L in "ABCD"
        }
        is_all_numeric = all(
            re.fullmatch(
                r"[\d\.\%\-\~～年月日週天時分秒次公分公尺毫克公克毫升度℃mgdlmliu/]+",
                opt_norms[L],
            )
            for L in "ABCD"
        )

        if not is_all_numeric and wr_headers:
            for idx, (s, e, L) in enumerate(wr_headers):
                # 跳過合併標頭如 (A)(B)...
                if re.match(r"\s*[\(（][A-D][\)）]", wr[e:]):
                    continue
                if idx > 0 and wr_headers[idx - 1][1] == s:
                    continue
                end = wr_headers[idx + 1][0] if idx + 1 < len(wr_headers) else len(wr)
                seg = wr[e:end].strip()
                if not seg:
                    continue
                # 切掉「而非／應為／才是」之後的反面修正說明，只看主詞段落
                seg_head = re.split(
                    r"(?:而非|應為|應是|應改為|才是|正確為|實為|其實是|實際上)", seg
                )[0][:40]
                seg_head_n = norm_text(seg_head)
                bg_head = char_bigrams(seg_head)
                bg_full = char_bigrams(seg)

                # 方法一：全 bigram + 段落前段包含他選項關鍵字
                if all(len(opt_norms[X]) >= 3 for X in "ABCD"):
                    sc_l_full = (
                        len(opt_bgs[L] & bg_full) / max(1, min(len(opt_bgs[L]), 12))
                        if opt_bgs[L]
                        else 0.0
                    )
                    best_k, best_sc = None, 0.0
                    for K in "ABCD":
                        if K == L:
                            continue
                        sc = (
                            len(opt_bgs[K] & bg_head) / max(1, min(len(opt_bgs[K]), 12))
                            if opt_bgs[K]
                            else 0.0
                        )
                        if sc > best_sc:
                            best_k, best_sc = K, sc
                    if (
                        best_k
                        and best_sc >= 0.70
                        and sc_l_full <= 0.15
                        and len(opt_norms[best_k]) >= 4
                        and opt_norms[best_k][:5] in seg_head_n[:18]
                    ):
                        add(
                            "WR_OPTION_CONTENT_SWAP",
                            "content",
                            "high",
                            f"WR ({L}) 疑似錯引選項 ({best_k}) 內容：選項({L})={opts[L][:22]!r} vs 選項({best_k})={opts[best_k][:22]!r}；WR={seg[:50]!r}",
                        )
                        continue

                # 方法二：unique bigram 比對
                if all(len(uniq_bgs[X]) >= 2 for X in "ABCD"):
                    l_rec_full = len(uniq_bgs[L] & bg_full) / len(uniq_bgs[L])
                    best_k, best_sc, best_cnt = None, 0.0, 0
                    for K in "ABCD":
                        if K == L:
                            continue
                        ov = len(uniq_bgs[K] & bg_head)
                        sc = ov / min(len(uniq_bgs[K]), 10)
                        if sc > best_sc:
                            best_k, best_sc, best_cnt = K, sc, ov
                    if best_k and best_sc >= 0.65 and best_cnt >= 3 and l_rec_full <= 0.10:
                        add(
                            "WR_OPTION_CONTENT_SWAP",
                            "content",
                            "medium",
                            f"WR ({L}) 內容與選項 ({best_k}) 高度重疊（score={best_sc:.2f}, L_rec={l_rec_full:.2f}）：選項({L})={opts[L][:22]!r} vs 選項({best_k})={opts[best_k][:22]!r}；WR={seg[:45]!r}",
                        )
                        continue

                # 方法三：唯一英文專有名詞錯置（限 option_L 本身有唯一英文詞卻完全未出現，且段落前 15 字直接出現 option_K 的唯一英文詞）
                if uniq_eng[L]:
                    seg_full_eng = {w.lower() for w in ENG_RE.findall(seg)}
                    if not (uniq_eng[L] & seg_full_eng):
                        seg_start_eng = {w.lower() for w in ENG_RE.findall(seg_head[:20])}
                        for K in "ABCD":
                            if K == L:
                                continue
                            hit = uniq_eng[K] & seg_start_eng
                            if hit:
                                add(
                                    "WR_OPTION_CONTENT_SWAP",
                                    "content",
                                    "medium",
                                    f"WR ({L}) 開頭出現 ({K}) 專屬英文詞 {sorted(hit)} 且未提 ({L}) 英文詞 {sorted(uniq_eng[L])}：WR={seg[:50]!r}",
                                )
                                break

        # 2C. correct_reason 內容與他選項高度重疊卻與答案選項幾乎無重疊
        if not is_all_numeric and all(len(uniq_bgs[X]) >= 3 for X in "ABCD") and len(norm_text(cr)) >= 10:
            bg_cr = char_bigrams(cr)
            ans_rec = len(uniq_bgs[ans] & bg_cr) / len(uniq_bgs[ans])
            cr_aff = re.split(r"(?:而非|不是|不同於|非指)", cr)[0]
            bg_aff = char_bigrams(cr_aff)
            best_k, best_sc, best_cnt = None, 0.0, 0
            for K in "ABCD":
                if K == ans:
                    continue
                ov = len(uniq_bgs[K] & bg_aff)
                sc = ov / min(len(uniq_bgs[K]), 10)
                if sc > best_sc:
                    best_k, best_sc, best_cnt = K, sc, ov
            if best_k and best_sc >= 0.70 and best_cnt >= 4 and ans_rec <= 0.05:
                add(
                    "CR_OPTION_CONTENT_SWAP",
                    "content",
                    "high",
                    f"CR 內容高度符合他選項 ({best_k})={opts[best_k][:22]!r} 卻未對應答案 ({ans})={opts[ans][:22]!r}；CR={cr[:60]!r}",
                )

        # 2D. 數值選項比對（正向題幹、四個短數值選項）
        if not is_neg:
            opt_nums: dict[str, str] = {}
            ok_num = True
            for L, t in opts.items():
                if len(t) > 15:
                    ok_num = False
                    break
                ns = NUM_RE.findall(t.replace(",", ""))
                if len(ns) != 1:
                    ok_num = False
                    break
                opt_nums[L] = ns[0]
            if ok_num and len(set(opt_nums.values())) == 4:
                cr_nums = set(NUM_RE.findall(cr.replace(",", "")))
                if opt_nums[ans] not in cr_nums:
                    other_hits = [L for L, n in opt_nums.items() if L != ans and n in cr_nums]
                    if other_hits:
                        add(
                            "NUMERIC_OPTION_MISMATCH",
                            "content",
                            "high",
                            f"數值題 CR 未提答案數值 {opts[ans]}，反而出現他選項 {[opts[L] for L in other_hits]}",
                        )

        # 2E. 單一答案詳解自陳疑義／官方答案衝突／虛構更正
        if atype == "single":
            for field_name, txt in (("correct_reason", cr), ("wrong_options_reason", wr), ("extra_notes", en_main)):
                if re.search(
                    r"送分|一律給分|均給分|皆給分|考選部更正|更正答案|原答案|原為[\(（]?[A-D]|"
                    r"本題[\(（]?[A-D][\)）]?[與或及][\(（]?[A-D][\)）]?皆|本題無解",
                    txt,
                ):
                    if not re.search(r"標準送分點|送分題型|基本送分", txt):
                        add(
                            "SINGLE_ANS_CLAIMS_SPECIAL",
                            "special",
                            "high",
                            f"答案為單選 {ans}，但 {field_name} 提及送分／更正／多答：{txt[:100]!r}",
                        )
                        break
            for field_name, txt in (("correct_reason", cr), ("wrong_options_reason", wr)):
                # 移除常見無害詞彙後檢查是否提到官方／考選部／原題／疑義／原考點／實務考題
                cleaned = HARMLESS_OFFICIAL_RE.sub("", txt)
                if re.search(
                    r"官方(?:標準)?答案|考選部|原題|原考點|實務考題|可能是疑義題|答案標示為|官方解答",
                    cleaned,
                ):
                    add(
                        "EXPLANATION_DISPUTE_OR_DOUBT",
                        "content",
                        "medium",
                        f"單選題 {field_name} 提及官方答案／考選部／疑義（需確認詳解是否自相矛盾）：{txt[:110]!r}",
                    )
                    break

    # =========================================================================
    # 3. 特殊答案（送分、一題多答、更正答案）標示與一致性檢查
    #    （以主詳解 cr + wr + en_main 為準，排除文末【值得注意的選項】附註）
    # =========================================================================
    main_exp = f"{cr}\n{wr}\n{en_main}"

    if atype == "bonus":
        if not re.search(r"送分|一律給分|均給分|皆給分", main_exp):
            add("BONUS_MISSING_MARK", "special", "high", "答案為「送分」，但主詳解未標示送分／一律給分")
        if re.search(r"故選[\(（]?[A-D]|答案[為是][\(（]?[A-D]|故[\(（][A-D][\)）]正確", cr):
            add(
                "BONUS_SINGLE_CONCLUSION",
                "special",
                "high",
                f"答案為「送分」，但 correct_reason 仍下單選結論：{cr[:90]!r}",
            )

    elif atype == "multi":
        ls = sorted(valid_letters)
        in_wr = [L for L in ls if L in wr_header_letters]
        if in_wr:
            add(
                "MULTI_ANS_CONFLICT",
                "special",
                "high",
                f"一題多答 ({q['answer']})，但正解字母 {in_wr} 被列在 wrong_options_reason 標頭",
            )
        missing_in_cr = [
            L
            for L in ls
            if not re.search(rf"[\(（]{L}[\)）]|(?<![A-Za-z]){L}(?![A-Za-z0-9\-])", cr)
        ]
        if missing_in_cr:
            add(
                "MULTI_ANS_MISSING_LETTER_IN_CR",
                "special",
                "medium",
                f"一題多答 ({q['answer']})，correct_reason 未明確寫出選項字母 {missing_in_cr}：{cr[:90]!r}",
            )
        if not re.search(
            r"皆|均|多答|複選|更正|皆可|兩者|兩答|均給分|皆正確|皆為正確|皆錯誤|皆為錯誤|或|均正確|均錯誤|兩個答案|二個答案|以上皆|一題多解|一詞多解|雙解",
            main_exp,
        ):
            add(
                "MULTI_ANS_MISSING_MARK",
                "special",
                "high",
                f"一題多答 ({q['answer']})，主詳解未標示多答／皆給分",
            )

    elif atype == "corrected":
        new_l = next(iter(valid_letters))
        if not re.search(r"更正|原[為給]|原答案|修訂|改為", main_exp):
            add(
                "CORRECTED_ANS_MISSING_MARK",
                "special",
                "high",
                f"更正答案 ({q['answer']})，但主詳解未標示考選部更正／原答案 ({orig_letter})",
            )
        if orig_letter and orig_letter not in wr_header_letters and orig_letter not in re.findall(r"[\(（]([A-D])[\)）]", wr):
            add(
                "CORRECTED_OLD_ANS_NOT_EXPLAINED",
                "special",
                "medium",
                f"更正答案 ({q['answer']})，wrong_options_reason 未交代原答案 ({orig_letter})：{wr[:90]!r}",
            )

    return findings


def load_data(data_dir: Path) -> tuple[dict[int, dict[str, Any]], dict[str, str], list[dict[str, Any]]]:
    meta = json.loads((data_dir / "meta.json").read_text(encoding="utf-8"))
    chapters = {int(c["id"]): c for c in meta.get("chapters", [])}
    subjects = {s["id"]: s["name"] for s in meta.get("subjects", [])}

    questions: list[dict[str, Any]] = []
    for path in sorted(glob.glob(str(data_dir / "papers" / "*.json"))):
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        questions.extend(data.get("questions", []))
    return chapters, subjects, questions


def main() -> int:
    parser = argparse.ArgumentParser(description="C-1 題目答案與詳解一致性機械比對腳本")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR, help="public/content-data 路徑")
    parser.add_argument("--recent-from", type=int, default=111, help="近五年起始民國年（預設 111）")
    parser.add_argument("--recent-only", action="store_true", help="僅輸出近五年候選題")
    parser.add_argument("--json-out", type=Path, default=None, help="另存候選題 JSON 檔路徑")
    parser.add_argument("--verbose", action="store_true", help="印出每題完整摘錄")
    args = parser.parse_args()

    chapters, subjects, questions = load_data(args.data_dir)

    candidates: list[dict[str, Any]] = []
    rule_counts: Counter[str] = Counter()
    cat_counts: Counter[str] = Counter()
    recent_total = 0
    recent_flagged = 0

    for q in questions:
        yr = sitting_year(q["exam_sitting"])
        is_recent = yr >= args.recent_from
        if is_recent:
            recent_total += 1
        findings = check_question(q)
        if not findings:
            continue
        if is_recent:
            recent_flagged += 1
        for f in findings:
            rule_counts[f["rule"]] += 1
            cat_counts[f["category"]] += 1

        ch = chapters.get(int(q.get("primary_chapter_id") or 0), {})
        subj_name = subjects.get(ch.get("subject_id", ""), "")
        ch_title = ch.get("full_title") or ch.get("title") or ""

        candidates.append(
            {
                "id": q["id"],
                "exam_sitting": q["exam_sitting"],
                "year": yr,
                "is_recent": is_recent,
                "exam_group_id": q.get("exam_group_id", ""),
                "subject": subj_name,
                "chapter": ch_title,
                "answer": q.get("answer", ""),
                "max_severity": "high" if any(f["severity"] == "high" for f in findings) else "medium",
                "findings": findings,
                "stem": q.get("stem", ""),
                "options": {L: q.get(f"option_{L.lower()}", "") for L in "ABCD"},
                "correct_reason": q.get("correct_reason", ""),
                "wrong_options_reason": q.get("wrong_options_reason", ""),
                "extra_notes": q.get("extra_notes", ""),
            }
        )

    # 排序：近 5 年優先、嚴重度 high 優先、題號由新到舊
    candidates.sort(
        key=lambda c: (
            0 if c["is_recent"] else 1,
            0 if c["max_severity"] == "high" else 1,
            -c["year"],
            c["id"],
        )
    )

    print("=== C-1 答案與詳解一致性機械比對結果 ===")
    print(f"總題數：{len(questions)}")
    print(f"近 5 年（{args.recent_from}–115 年）題數：{recent_total}")
    print(f"機械標出候選題數（全題庫）：{len(candidates)}")
    print(f"  - 近 5 年（{args.recent_from}–115 年）：{recent_flagged} 題")
    print(f"  - 105–{args.recent_from - 1} 年：{len(candidates) - recent_flagged} 題")
    print(
        f"  - 高信度（high）：{sum(1 for c in candidates if c['max_severity'] == 'high')} 題；"
        f"中信度（medium）：{sum(1 for c in candidates if c['max_severity'] == 'medium')} 題"
    )
    print("\n--- 各規則命中次數 ---")
    for rule, cnt in rule_counts.most_common():
        print(f"  {rule:34s}: {cnt}")

    shown = [c for c in candidates if (not args.recent_only or c["is_recent"])]
    print(f"\n--- 候選題清單（共 {len(shown)} 題）---")
    for c in shown:
        tag = "近5年" if c["is_recent"] else "105-110"
        rules = ",".join(sorted({f["rule"] for f in c["findings"]}))
        print(
            f"[{tag}][{c['max_severity'].upper():6s}] {c['id']:20s} | 答案={c['answer']:11s} | {c['chapter']} | {rules}"
        )
        for f in c["findings"]:
            print(f"    - ({f['rule']}) {f['detail']}")
        if args.verbose:
            print(f"    題幹：{c['stem'][:120]}")
            for L in "ABCD":
                print(f"      ({L}) {c['options'][L][:80]}")
            print(f"    CR：{c['correct_reason'][:160]}")
            print(f"    WR：{c['wrong_options_reason'][:160]}")

    if args.json_out:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        args.json_out.write_text(
            json.dumps(
                {
                    "summary": {
                        "total_questions": len(questions),
                        "recent_from": args.recent_from,
                        "recent_total": recent_total,
                        "flagged_total": len(candidates),
                        "flagged_recent": recent_flagged,
                        "flagged_older": len(candidates) - recent_flagged,
                        "rule_counts": dict(rule_counts),
                    },
                    "candidates": candidates,
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
        print(f"\n已輸出 JSON 至：{args.json_out}")

    return 0


if __name__ == "__main__":
    sys.exit(main())

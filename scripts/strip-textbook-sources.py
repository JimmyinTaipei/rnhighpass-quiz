#!/usr/bin/env python3
"""Remove textbook source citations from content/knowledge/**/*.md body text.

Default mode is dry-run (prints every proposed change). Pass --write to apply.

Rules (per docs/specs/knowledge-remove-textbook-sources.md):
- Never touches frontmatter (--- ... ---).
- Never touches README.md, docs/, or question bank files.
- Never touches unrelated lines (whitespace/punctuation cleanup only runs when
  a textbook citation was actually stripped on that line).
- Preserves guidelines, journals, laws, government docs, hospital leaflets,
  UpToDate, MSD Manual, exam IDs (國考/舊題/110-1_FA_017), 待核對, 新指引,
  "不同書..." prose, {#id}, [[links]], ![[embeds]], ::questions{...}, URLs.
"""

from __future__ import annotations

import argparse
import glob
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KNOWLEDGE_DIR = ROOT / "content" / "knowledge"


def split_frontmatter(text: str) -> tuple[str, str, int]:
    if text.startswith("---\n"):
        idx = text.find("\n---\n", 4)
        if idx != -1:
            fm = text[: idx + 5]
            return fm, text[idx + 5 :], fm.count("\n")
    return "", text, 0


# Detect whether a line has ANY candidate textbook citation marker at all
CANDIDATE_LINE_RE = re.compile(
    r"同書|華杏|蘇麗智|陳靜敏|永大|新文京|《(?:成人)?內外科護理學》|《實用基本護理學》|《基本護理學》|"
    r"《實用兒科護理》|《兒科護理學》|《社區衛生護理學》|《產科護理學》|《精神科護理》|"
    r"成人內外科護理(?:（華杏）|\(華杏\))|內外[上下]冊|基護[上下]冊|兒科課本|社區衛生護理學課本|"
    r"實用基本護理學|課本(?:表|圖|技術|第\s*[0-9一二三四五六七八九十]+\s*章|整理)|"
    r"（表\s*[0-9]+-[0-9]+）|同上表\s*[0-9]+-[0-9]+|同表|"
    r"ICU Book|Robbins Basic|Robbins & Cotran|Robbins\s*第|Guyton and Hall|Williams Obstetrics|OpenStax|Nelson Textbook|Bolognia's Dermatology|Fitzpatrick's Color Atlas|"
    r"技術\s*[0-9]+-[0-9]+|課後題|Box\s*[0-9]+-[0-9]+",
    re.I,
)

# Segment matcher: returns True ONLY if a segment is purely a textbook citation
PURE_TEXTBOOK_SEG_RE = re.compile(
    r"^(?:"
    r"同書(?:(?:表|圖|技術)\s*[0-9]+-[0-9]+(?:[、,]\s*[0-9]+-[0-9]+)*|第\s*[0-9]+\s*章|整理|、表.*)?|"
    r"工作模式見同書.*|"
    r"同上表\s*[0-9]+-[0-9]+|"
    r"同表|"
    r"課後題|"
    r"範例|"
    r"注意事項|"
    r"各頁整理|"
    r"與各節參考值整理|"
    r"Henderson\s*14\s*項見第\s*[0-9]+\s*章|"
    r"Orem\s*三種照顧方式見第\s*[0-9]+\s*章|"
    r"(?:依)?華杏(?:(?:表|圖|技術)\s*[0-9]+-[0-9]+(?:[、,]\s*[0-9]+-[0-9]+)*)?(?:整理|重新整理|兒科|內外[上下]冊)?|"
    r"華杏《(?:成人)?內外科護理學》(?:[上下]冊)?(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?(?:整理)?|"
    r"華杏《(?:實用)?兒科護理(?:學)?》(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?(?:整理)?|"
    r"華杏《社區衛生護理學》(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?(?:整理)?|"
    r"華杏《產科護理學》(?:第\s*[0-9]+\s*章)?(?:整理)?|"
    r"華杏《實用基本護理學》(?:[上下]冊)?(?:第\s*[0-9]+\s*版)?(?:[，,]\s*第\s*[0-9]+\s*章[^；）)]*)?|"
    r"蘇麗智《實用基本護理學》(?:[上下]冊)?(?:第\s*[0-9]+\s*章)?|"
    r"陳靜敏《社區衛生護理學》(?:[，,]\s*華杏[，,]\s*2021[，,]\s*第\s*[0-9]+\s*章)?|"
    r"(?:依)?《(?:成人)?內外科護理學》(?:[上下]冊)?(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+(?:[、,]\s*[0-9]+-[0-9]+)*)?(?:\s*整理|\s*方向重新整理|\s*重新整理)?|"
    r"(?:依)?《(?:實用)?兒科護理(?:學)?》(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?(?:\s*整理)?|"
    r"(?:依)?《實用基本護理學》(?:[上下]冊)?(?:表\s*[0-9]+-[0-9]+)?(?:\s*整理)?|"
    r"《基本護理學》|"
    r"《社區衛生護理學》(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?|"
    r"《產科護理學》(?:第\s*[0-9]+\s*章)?|"
    r"實用基本護理學(?:[上下]冊)?(?:\s*表\s*[0-9]+-[0-9]+)?|"
    r"成人內外科護理(?:（華杏）|\(華杏\))?|"
    r"(?:依)?內外[上下]冊(?:(?:表|圖|Box)\s*[0-9]+-[0-9]+)?(?:與表\s*[0-9]+-[0-9]+)?(?:\s*重新整理|\s*的概念重新整理|\s*實證護理|\s*整理)?|"
    r"基護[上下]冊|"
    r"兒科課本(?:表\s*[0-9]+-[0-9]+)?|"
    r"社區衛生護理學課本(?:第\s*[0-9]+\s*章|表\s*[0-9]+-[0-9]+\s*整理|整理)?|"
    r"(?:依)?課本(?:表|圖|技術)\s*[0-9]+-[0-9]+(?:\s*整理)?(?:\s*（上冊\s*[0-9]+）)?|"
    r"課本第\s*[0-9一二三四五六七八九十]+\s*章(?:\s*整理)?|"
    r"課本整理|"
    r"(?:表|圖|技術)\s*[0-9]+-[0-9]+(?:\s*整理)?|"
    r"[0-9]+-[0-9]+(?:\s*整理)?|"
    r"第\s*[0-9一二三四五六七八九十]+\s*章|"
    r"2021|"
    r"\*?The ICU Book\*?(?:\s*5e)?(?:\s*\(2025\))?(?:\s*(?:Table\s*[0-9]+\.[0-9]+|Ch\.?\s*[0-9]+|第\s*[0-9]+\s*章|pp?\.?\s*[0-9]+(?:[–-][0-9]+)?))*|"
    r"\*?ICU Book\*?(?:\s*5e)?(?:[，,]\s*(?:Ch\.?\s*[0-9]+(?:[、,]\s*Ch\.?\s*[0-9]+)*|Table\s*[0-9]+\.[0-9]+)|\s*Ch\.?\s*[0-9]+|\s*Table\s*[0-9]+\.[0-9]+)?|"
    r"\*?Robbins Basic Pathology\*?(?:[，,]\s*|\s+)?(?:9th(?:\s*ed\.?)?|第\s*9\s*版)?(?:[，,]\s*|\s+)?(?:第\s*[0-9]+\s*章(?:（發炎與修復）)?|Ch\.?\s*[0-9]+)?|"
    r"\*?Robbins & Cotran\*?\s*病理學\s*Ch\.?\s*[0-9]+|"
    r"Robbins\s*第\s*[0-9]+\s*章|"
    r"\*?Guyton and Hall Textbook of Medical Physiology\*?(?:[，,]\s*Transport of Oxygen and Carbon Dioxide)?|"
    r"\*?Guyton and Hall\*?|"
    r"\*?Williams Obstetrics\*?\s*26e|"
    r"\[OpenStax[^\]]*\]\(https?://openstax\.org/[^)]*\)|"
    r"OpenStax(?:\s*\*?(?:Anatomy and Physiology 2e|Microbiology|Medical-Surgical Nursing)\*?)?(?:[，,]\s*|\s+)?(?:Ch\.?\s*[0-9]+|第\s*[0-9]+\s*章|[0-9]+\.[0-9]+)?|"
    r"\*?Nelson Textbook of Pediatrics\*?(?:\s*22e)?|"
    r"數值為教科書常用的約略值|"
    r"參考\s*OpenStax.*$"
    r")$",
    re.I,
)

# Phrases that denote non-textbook sources — NEVER treat whole segment as pure textbook
NON_TEXTBOOK_PROTECT_RE = re.compile(
    r"國考|考選部|舊題|[0-9]{3}-[0-9]-(?:基護|產兒|內外|精神|社區|基醫)|[0-9]{3}-[0-9]_[A-Z]{2}_[0-9]{3}|"
    r"醫療法|護理人員法|條例|辦法|法規|準則|"
    r"AHA|ADA|DAROC|WHO|CDC|ACOG|AAOS|POSNA|AAP|AABB|AUA|SVS|AVF|KDOQI|KDIGO|ATLS|NICE|ICS|BTS|IHI|AASM|ESC|EACTS|ACCF|WAO|AAAAI|ACAAI|AACT|EAPCCT|AACN|ESGE|ASGE|AASLD|BSH|ELN|NHS|StatPearls|UpToDate|MSD|Mayo Clinic|MedlinePlus|GPnotebook|AO Surgery|Endocrine Society|WFH|DOI|"
    r"國健署|疾管署|衛福部|教育部|勞動部|環境部|內政部|消防署|北醫|長庚|高雄市政府|臺南市|北市聯醫|國泰綜合醫院|屏東醫院|血液基金會|NewYork-Presbyterian|"
    r"Nagy|Bibace|Vessey|Landén|Shah|Patel|Ai 2017|Mubarak|Pfeiffer|Bradbury|Taylor 2001|Villa 2016|Dart 2018|Mao 2021|Chuang 2021|Lowry|Birdwhistell|Leamy|Hung|Robertson|Bowlby|Stanhope|Lancaster|"
    r"待核對|各院檢驗手冊|新指引|檢驗手冊|衛教單張|仿單|學會|醫學會|基金會|ATA Guidelines",
)

# Track lines that cite textbook tables for the report's "疑似照課本表格編排" section
SUSPECT_TABLE_RE = re.compile(
    r"(?:同書|華杏|課本|內外[上下]冊|《(?:成人)?內外科護理學》|《實用兒科護理》|《兒科護理學》|《實用基本護理學》|《社區衛生護理學》|《產科護理學》|兒科課本)[^。\n]{0,20}?(?:表|圖|技術)\s*[0-9]+-[0-9]+|"
    r"(?:表|圖|技術)\s*[0-9]+-[0-9]+\s*(?:整理|重新整理)|"
    r"依同書表\s*[0-9]+-[0-9]+|"
    r"同上表\s*[0-9]+-[0-9]+|"
    r"課本整理"
)


def is_pure_textbook_seg(seg: str) -> bool:
    t = seg.strip()
    if not t:
        return True
    if "不同書" in t or "Guyton 模型" in t:
        return False
    # OpenStax URL is a textbook URL — only treat as pure textbook if it's a markdown link ONLY (no surrounding prose!)
    if "openstax.org" in t.lower():
        return bool(re.fullmatch(r"\[OpenStax[^\]]*\]\(https?://openstax\.org/[^)]*\)", t, re.I))
    # Other URLs — keep!
    if "http://" in t or "https://" in t:
        return False
    if NON_TEXTBOOK_PROTECT_RE.search(t):
        return False
    return bool(PURE_TEXTBOOK_SEG_RE.match(t))


def split_protecting(s: str, sep_chars: str = "；;、") -> list[tuple[str, str]]:
    parts: list[tuple[str, str]] = []
    buf: list[str] = []
    dp = db = df = 0
    for ch in s:
        if ch == "[":
            db += 1
        elif ch == "]":
            db = max(0, db - 1)
        elif ch == "(":
            dp += 1
        elif ch == ")":
            dp = max(0, dp - 1)
        elif ch == "（":
            df += 1
        elif ch == "）":
            df = max(0, df - 1)
        elif dp == 0 and db == 0 and df == 0 and ch in sep_chars:
            parts.append(("".join(buf), ch))
            buf = []
            continue
        buf.append(ch)
    if buf or not parts:
        parts.append(("".join(buf), ""))
    return parts


def strip_known_textbook_substrings(s: str) -> str:
    """Remove textbook phrases cleanly while preserving non-textbook content."""
    patterns = [
        r"陳靜敏《社區衛生護理學》，華杏，2021，第\s*[0-9]+\s*章",
        r"\[OpenStax[^\]]*\]\(https?://openstax\.org/[^)]*\)",
        r"OpenStax\s*\*?(?:Anatomy and Physiology 2e|Microbiology|Medical-Surgical Nursing)\*?(?:[，,]\s*|\s+)(?:Ch\.?\s*[0-9]+|第\s*[0-9]+\s*章|[0-9]+\.[0-9]+)",
        r"OpenStax\s*Ch\.?\s*[0-9]+",
        r"\*?The ICU Book\*?\s*5e(?:\s*\(2025\))?(?:[，,]\s*(?:Table\s*[0-9]+\.[0-9]+|Ch\.?\s*[0-9]+)|\s*(?:Table\s*[0-9]+\.[0-9]+|Ch\.?\s*[0-9]+|第\s*[0-9]+\s*章|pp?\.?\s*[0-9]+(?:[–-][0-9]+)?))*",
        r"\*?ICU Book\*?\s*5e[，,]\s*(?:Ch\.?\s*[0-9]+(?:[、,]\s*Ch\.?\s*[0-9]+)*|Table\s*[0-9]+\.[0-9]+)",
        r"\*?ICU Book\*?\s*5e(?:\s*Ch\.?\s*[0-9]+)?",
        r"\*?ICU Book\*?\s*Ch\.?\s*[0-9]+",
        r"\*?Robbins Basic Pathology\*?(?:[，,]\s*|\s+)(?:9th(?:\s*ed\.?)?|第\s*9\s*版)?(?:[，,]\s*|\s+)?(?:第\s*[0-9]+\s*章(?:（發炎與修復）)?|Ch\.?\s*[0-9]+)?",
        r"\*?Robbins & Cotran\*?\s*病理學\s*Ch\.?\s*[0-9]+",
        r"Robbins\s*第\s*[0-9]+\s*章",
        r"\*?Guyton and Hall Textbook of Medical Physiology\*?(?:[，,]\s*Transport of Oxygen and Carbon Dioxide)?",
        r"\*?Guyton and Hall\*?",
        r"\*?Williams Obstetrics\*?\s*26e",
        r"\*?Nelson Textbook of Pediatrics\*?(?:\s*22e)?",
        r"華杏《(?:成人)?內外科護理學》(?:[上下]冊)?(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?",
        r"華杏《(?:實用)?兒科護理(?:學)?》(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?",
        r"華杏《社區衛生護理學》(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?",
        r"華杏《產科護理學》(?:第\s*[0-9]+\s*章)?",
        r"華杏《實用基本護理學》(?:[上下]冊)?(?:第\s*[0-9]+\s*版)?(?:[，,]\s*第\s*[0-9]+\s*章[^；）)]*)?",
        r"蘇麗智《實用基本護理學》(?:[上下]冊)?(?:第\s*[0-9]+\s*章)?",
        r"《基本護理學》",
        r"《實用兒科護理》(?:表\s*[0-9]+-[0-9]+)?(?:\s*整理)?",
        r"《(?:成人)?內外科護理學》(?:[上下]冊)?(?:表\s*[0-9]+-[0-9]+)?(?:\s*整理)?",
        r"華杏內外[上下]冊",
        r"華杏(?:表|圖)\s*[0-9]+-[0-9]+(?:\s*整理)?",
        r"內外[上下]冊(?:(?:表|圖|Box)\s*[0-9]+-[0-9]+)?",
        r"基護[上下]冊",
        r"社區衛生護理學課本(?:第\s*[0-9]+\s*章|表\s*[0-9]+-[0-9]+\s*整理|整理)?",
        r"工作模式見同書表\s*[0-9]+-[0-9]+",
        r"同書表\s*[0-9]+-[0-9]+",
        r"同書(?:第\s*[0-9]+\s*章|技術\s*[0-9]+-[0-9]+(?:[、,]\s*[0-9]+-[0-9]+)*)?",
        r"同上表\s*[0-9]+-[0-9]+",
        r"課本(?:表|圖|技術)\s*[0-9]+-[0-9]+(?:\s*整理)?",
        r"技術\s*[0-9]+-[0-9]+(?:[、,]\s*[0-9]+-[0-9]+)*",
    ]
    for p in patterns:
        s = re.sub(p, "", s, flags=re.I)
    return s


def clean_source_list(content: str) -> str:
    """Clean a source list (after '來源：'), keeping all non-textbook entries."""
    parts = split_protecting(content, sep_chars="；;、")
    kept: list[tuple[str, str]] = []
    for seg, sep in parts:
        st = seg.strip()
        if not st:
            continue
        if is_pure_textbook_seg(st):
            continue
        # If mixed segment (e.g., "華杏《內外科護理學》表 20-15" with "/" or "AUA BPH Guideline 2023／華杏...")
        st2 = re.sub(r"\s*／\s*(?:華杏|《[^》]*護理[^》]*》)[^；）)]*", "", st)
        st2 = re.sub(r"(?:華杏|《[^》]*護理[^》]*》)[^；／）)]*\s*／\s*", "", st2)
        if st2 != st:
            st = st2.strip("；;、，,／/ ")
        else:
            # Only strip known pure textbook substrings if they sit next to non-textbook items
            st3 = strip_known_textbook_substrings(st).strip("；;、，,／/ ")
            if not st3:
                continue
            st = st3
        if st and not re.fullmatch(r"(?:Ch\.?\s*[0-9]+|第\s*[0-9]+\s*章|表\s*[0-9]+-[0-9]+|技術\s*[0-9]+-[0-9]+|p\.?\s*[0-9]+(?:[–-][0-9]+)?)", st, re.I):
            kept.append((st, sep))

    if not kept:
        return ""
    out = []
    for i, (seg, sep) in enumerate(kept):
        out.append(seg)
        if i < len(kept) - 1:
            out.append(sep if sep in ("；", "、") else "；")
    return "".join(out).strip("；;、，,／/ ")


def process_paren_inner(inner: str) -> tuple[str | None, bool]:
    """Return (cleaned_inner_or_None_to_delete, changed)."""
    if not CANDIDATE_LINE_RE.search(inner):
        return inner, False
    if "不同書" in inner or "Guyton 模型" in inner:
        return inner, False

    # Case 1: pure "（來源：...）"
    m_src = re.match(r"^(\s*來源[：:])(.*)$", inner)
    if m_src:
        cleaned = clean_source_list(m_src.group(2))
        if not cleaned:
            return None, True
        new_inner = f"{m_src.group(1)}{cleaned}"
        return new_inner, new_inner != inner

    # Case 2: Whole paren is a pure textbook citation!
    if is_pure_textbook_seg(inner):
        return None, True

    # Case 3: Split by ；; and clean each clause
    clauses = split_protecting(inner, sep_chars="；;")
    kept: list[tuple[str, str]] = []
    changed = False
    for c, sep in clauses:
        cs = c.strip()
        if not cs:
            continue
        m_csrc = re.match(r"^(來源[：:])(.*)$", cs)
        if m_csrc:
            cleaned_rest = clean_source_list(m_csrc.group(2))
            if cleaned_rest != m_csrc.group(2).strip():
                changed = True
            if cleaned_rest:
                kept.append((f"{m_csrc.group(1)}{cleaned_rest}", sep))
            else:
                changed = True
            continue
        if is_pure_textbook_seg(cs):
            changed = True
            continue
        # Handle inline textbook tag inside a prose clause inside parens
        # Only strip when a textbook phrase appears explicitly
        sub = cs
        sub = re.sub(r"[，,]\s*華杏《[^》]+》(?:[上下]冊)?(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?(?:\s*表\s*[0-9]+-[0-9]+)?\s*$", "", sub)
        sub = re.sub(r"華杏《[^》]+》\s*／\s*《[^》]+》", "", sub)
        sub = re.sub(r"[，,]\s*華杏內外[上下]冊\s*", "", sub)
        sub = re.sub(r"[，,]\s*華杏\s*$", "", sub)
        sub = re.sub(r"[，,]\s*\*?(?:The )?ICU Book\*?\s*5e[^；）)]*$", "", sub, flags=re.I)
        sub = re.sub(r"[，,]\s*Robbins[^；）)]*$", "", sub, flags=re.I)
        sub = re.sub(r"[，,]\s*參考\s*OpenStax[^；）)]*$", "", sub, flags=re.I)
        sub = re.sub(r"\s*／\s*華杏《[^》]+》(?:[上下]冊)?(?:第\s*[0-9]+\s*章)?(?:表\s*[0-9]+-[0-9]+)?", "", sub)
        sub = re.sub(r"\s*／\s*《[^》]*護理[^》]*》[^；）)]*", "", sub)
        sub = re.sub(r"[，,]\s*課本(?:表|圖|技術)\s*[0-9]+-[0-9]+\s*$", "", sub)
        sub = re.sub(r"[，,]\s*技術\s*[0-9]+-[0-9]+\s*$", "", sub)
        sub = sub.strip(" ，,、；;／/")
        if sub != cs:
            changed = True
        if sub:
            kept.append((sub, sep))

    if not changed:
        return inner, False
    if not kept:
        return None, True
    res = []
    for idx, (seg, sep) in enumerate(kept):
        res.append(seg)
        if idx < len(kept) - 1:
            res.append(sep if sep in ("；", ";") else "；")
    return "".join(res).strip(" ；;、，,"), True


def process_line(line: str) -> tuple[str | None, bool]:
    orig = line

    # Only touch lines that actually match a textbook candidate!
    if not CANDIDATE_LINE_RE.search(line):
        return orig, False

    # Protect :::table{...} directives — only clean known textbook tags inside title=""
    if line.startswith(":::table{"):
        new_line = re.sub(r"（(?:華杏|課本)(?:表|圖)\s*[0-9]+-[0-9]+(?:\s*整理)?）", "", line)
        new_line = re.sub(r"（課本整理）", "", new_line)
        new_line = re.sub(r"課本的護理指導重點（表\s*[0-9]+-[0-9]+）", "護理指導重點", new_line)
        return new_line, new_line != orig

    # Table header row
    if line.startswith("|") and re.search(r"（(?:華杏|課本)(?:表|圖)\s*[0-9]+-[0-9]+|（課本整理）|課本的護理指導重點（表", line):
        line = re.sub(r"（(?:華杏|課本)(?:表|圖)\s*[0-9]+-[0-9]+(?:\s*整理)?）", "", line)
        line = re.sub(r"（課本整理）", "", line)
        line = re.sub(r"課本的護理指導重點（表\s*[0-9]+-[0-9]+）", "護理指導重點", line)

    # Standalone "- 來源：..." or "來源：..." line
    m_src = re.match(r"^(\s*(?:-\s*)?(?:數值|腦波頻率|病理型比例|比例|囟門關閉時間與胎頭徑線)?來源：)(.*)$", line)
    if m_src:
        prefix, rest = m_src.group(1), m_src.group(2)
        cleaned = clean_source_list(rest)
        if not cleaned:
            return None, True
        if cleaned != rest.strip():
            return f"{prefix}{cleaned}", True
        return orig, False

    # Standalone non-"來源：" citation lines (e.g. "華杏表 1-10 整理；出生平均...", "依內外上冊重新整理", "內外上冊", "華杏表 4-2；Bibace & Walsh 1980")
    stripped = line.strip()
    if is_pure_textbook_seg(stripped):
        return None, True

    # Standalone lines separated by ； starting/ending with pure textbook segments (e.g. "華杏表 1-10 整理；出生平均身長約 50 公分...")
    if not stripped.startswith(("-", "*", "|", "#")) and not re.match(r"^[0-9]+\.", stripped):
        segs = split_protecting(stripped, sep_chars="；;")
        if len(segs) > 1 and any(is_pure_textbook_seg(s.strip()) for s, _ in segs):
            # Make sure we only drop pure textbook segments when line looks like a citation/header line
            kept = []
            dropped = False
            for s, sep in segs:
                if is_pure_textbook_seg(s.strip()):
                    dropped = True
                else:
                    kept.append((s.strip(), sep))
            if dropped:
                if not kept:
                    return None, True
                out = "".join(
                    seg + (sep if i < len(kept) - 1 else "")
                    for i, (seg, sep) in enumerate(kept)
                ).strip("；;、 ")
                if out != stripped:
                    lead = line[: len(line) - len(line.lstrip(" "))]
                    line = lead + out

    # Rewrite balanced （...） and non-link (...) inline
    def rewrite_parens(s: str) -> tuple[str, bool]:
        out: list[str] = []
        changed_any = False
        i = 0
        n = len(s)
        while i < n:
            ch = s[i]
            # Skip markdown links ](...)
            if ch == "(" and i > 0 and s[i - 1] == "]":
                depth = 1
                j = i + 1
                while j < n and depth > 0:
                    if s[j] == "(":
                        depth += 1
                    elif s[j] == ")":
                        depth -= 1
                    j += 1
                out.append(s[i:j])
                i = j
                continue
            if ch in ("（", "("):
                open_ch = ch
                close_ch = "）" if ch == "（" else ")"
                depth = 1
                j = i + 1
                while j < n and depth > 0:
                    if s[j] == open_ch:
                        depth += 1
                    elif s[j] == close_ch:
                        depth -= 1
                    j += 1
                if depth == 0:
                    inner = s[i + 1 : j - 1]
                    cleaned, chg = process_paren_inner(inner)
                    if chg:
                        changed_any = True
                        if cleaned is None:
                            if ch == "(" and out and out[-1].endswith(" "):
                                out[-1] = out[-1][:-1]
                        else:
                            out.append(f"{open_ch}{cleaned}{close_ch}")
                    else:
                        out.append(s[i:j])
                    i = j
                    continue
            out.append(ch)
            i += 1
        return "".join(out), changed_any

    line2, p_chg = rewrite_parens(line)
    if p_chg:
        line = line2
        # Clean stray empty parens / dangling punctuation ONLY on modified lines
        line = re.sub(r"（\s*）|\(\s*\)", "", line)
        line = re.sub(r"[；;、]\s*）", "）", line)
        line = re.sub(r"（\s*[；;、，,]\s*", "（", line)
        line = re.sub(r"[；;、]\s*$", "", line)

    return line, line != orig


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true", help="Write changes to disk")
    parser.add_argument("--suspect-out", help="Write suspected textbook table list to path")
    parser.add_argument("--diff-out", help="Write full dry-run diff to path")
    args = parser.parse_args()

    files = sorted(glob.glob(str(KNOWLEDGE_DIR / "**" / "*.md"), recursive=True))
    changed_files = 0
    modified_lines = 0
    deleted_lines = 0
    diff_lines: list[str] = []
    suspect_lines: list[str] = []

    for fpath in files:
        if os.path.basename(fpath) == "README.md":
            continue
        rel = os.path.relpath(fpath, ROOT)
        text = Path(fpath).read_text(encoding="utf-8")
        fm, body, off = split_frontmatter(text)
        body_lines = body.splitlines()
        new_body_lines: list[str] = []
        file_changed = False

        for idx, line in enumerate(body_lines, start=off + 1):
            if SUSPECT_TABLE_RE.search(line):
                suspect_lines.append(f"{rel}:{idx}: {line}")
            new_line, changed = process_line(line)
            if changed:
                file_changed = True
                if new_line is None:
                    deleted_lines += 1
                    diff_lines.append(f"{rel}:{idx}\n  - {line}\n  + <DELETE LINE>")
                else:
                    modified_lines += 1
                    diff_lines.append(f"{rel}:{idx}\n  - {line}\n  + {new_line}")
                    new_body_lines.append(new_line)
            else:
                new_body_lines.append(line)

        if file_changed:
            changed_files += 1
            if args.write:
                collapsed: list[str] = []
                blank_run = 0
                for bl in new_body_lines:
                    if bl == "":
                        blank_run += 1
                        if blank_run <= 1:
                            collapsed.append(bl)
                    else:
                        blank_run = 0
                        collapsed.append(bl)
                new_text = fm + "\n".join(collapsed) + ("\n" if text.endswith("\n") else "")
                Path(fpath).write_text(new_text, encoding="utf-8")

    summary = (
        f"Mode: {'WRITE' if args.write else 'DRY-RUN'}\n"
        f"Files changed: {changed_files}\n"
        f"Lines modified: {modified_lines}\n"
        f"Lines deleted: {deleted_lines}\n"
        f"Total line edits: {modified_lines + deleted_lines}\n"
        f"Suspected textbook table references logged: {len(suspect_lines)}"
    )
    print(summary)

    if args.diff_out:
        Path(args.diff_out).write_text("\n".join(diff_lines) + "\n", encoding="utf-8")
        print(f"Wrote diff log to {args.diff_out}")
    if args.suspect_out:
        Path(args.suspect_out).write_text("\n".join(suspect_lines) + "\n", encoding="utf-8")
        print(f"Wrote suspect table list to {args.suspect_out}")

    return 0


if __name__ == "__main__":
    sys.exit(main())

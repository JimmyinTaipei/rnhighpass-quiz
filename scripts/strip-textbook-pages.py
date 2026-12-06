#!/usr/bin/env python3
"""移除知識頁中的課本頁碼，保留書名與章節；不動指引與期刊頁碼。

用法：
  python3 scripts/strip-textbook-pages.py           # dry-run，印出每處改前改後
  python3 scripts/strip-textbook-pages.py --write   # 實際寫入
"""
import argparse
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
KNOWLEDGE_DIR = ROOT / "content" / "knowledge"

# 頁碼數字範圍，例如 959–968、902–、141、159–160、522–527（避免誤吞「、15-5 p.413」這類章節／技術編號）
PAGE_NUM = r"\d+(?:\s*[–\-—~～]\s*\d*)?(?:\s*[、,]\s*(?!\d+-\d+\s*p\.)\d+(?:\s*[–\-—~～]\s*\d*)?)*"

# 非課本來源（指引、共識、期刊、網址等）關鍵字：含這些字時不誤刪 p.N
NON_TEXTBOOK_RE = re.compile(
    r"https?://|doi\.org|指引|共識|指南|醫學會|醫學誌|雜誌|期刊|WHO|CDC|ADA|AHA|ACC|ESC|KDIGO|GINA|GOLD|ACOG|ELN|BSH|DAROC|PDF\s*第"
)

# 課本名稱／指代關鍵字
TEXTBOOK_CTX_RE = re.compile(
    r"《[^》]*(?:護理學|護理|解剖|生理|病理|藥理|微生物|免疫)[^》]*》"
    r"|實用基本護理學|成人內外科護理|內外科護理學|兒科護理學|產科護理學|精神科護理學|社區衛生護理學"
    r"|同書|(?<!來源)同上(?!來源)|課本|書頁|內外(?:上|下)冊|實用兒科護理"
)


def clean_spaces_and_punct(s: str) -> str:
    """清理移除頁碼後留下的多餘空白、空括號或孤立標點。"""
    # 移除空括號
    s = re.sub(r"[（(]\s*[）)]", "", s)
    # 括號內開頭或結尾的多餘逗號、頓號、分號、冒號、空白
    s = re.sub(r"([（(])[，、；：,\s]+", r"\1", s)
    s = re.sub(r"[，、；：,\s]+([）)])", r"\1", s)
    # 連續標點清理
    s = re.sub(r"([；;])\s*[，、；;]+", r"\1", s)
    s = re.sub(r"[，、]+\s*([；;])", r"\1", s)
    s = re.sub(r"：\s*([；;])", r"\1", s)
    # 表格儲存格內尾部空白
    s = re.sub(r" {2,}(?=\|)", " ", s)
    # 行尾多餘標點（如「來源：同書、」或「依《內外科護理學》：」）
    s = re.sub(r"[、，；：]\s*$", "", s)
    # 連續兩個以上空白（保留行首縮排）
    m = re.match(r"^(\s*)(.*)$", s)
    if m:
        indent, rest = m.group(1), m.group(2)
        rest = re.sub(r"[ \t]{2,}", " ", rest)
        # 中文／數字標點旁多餘空白
        rest = re.sub(r"([《》「」（），、；：])\s+(?=[一-鿿（《])", r"\1", rest)
        rest = re.sub(r"(?<=[^\s（(])\s+([）），、；：])", r"\1", rest)
        s = indent + rest.rstrip()
    return s


def strip_fm_title(line: str) -> str:
    """處理 frontmatter references 中的 title 行。"""
    if NON_TEXTBOOK_RE.search(line) and "書頁" not in line and "PDF 頁" not in line:
        return line

    # 1. (書頁 959–968) 或 (書頁 733–)
    line = re.sub(rf"[（(]書頁\s*{PAGE_NUM}[）)]", "", line)
    # 2. (書頁 841–853，表 10-18) -> (表 10-18)
    line = re.sub(rf"([（(])書頁\s*{PAGE_NUM}[，、；：]\s*", r"\1", line)
    # 3. (..., PDF 頁 754–756) -> (...)
    line = re.sub(rf"[，、；]?\s*PDF\s*頁\s*{PAGE_NUM}", "", line)
    # 4. 《...》title 中括號內殘留頁碼，如 (子宮肌瘤 800–805)、(立即護理、評估 537、成熟度 543)
    if "《" in line and not NON_TEXTBOOK_RE.search(line):
        # 括號內的「詞 頁碼」去掉頁碼
        def clean_paren(m):
            inner = m.group(1)
            inner = re.sub(rf"(?<=[^\d\-–—])\s+{PAGE_NUM}", "", inner)
            inner = re.sub(rf"^{PAGE_NUM}$", "", inner.strip())
            return f"({inner})" if inner.strip() else ""

        line = re.sub(r"[（(]([^()（）]*)[）)]", clean_paren, line)

        # 冒號後的頁碼清單，如「：石膏 542–551、牽引 552–557」或「：脊柱側彎約 753–758、...」
        if re.search(r"：\s*[^：]+\s+\d+[–\-—]\d*", line):
            prefix, rest = line.split("：", 1)
            rest = re.sub(rf"約?\s*{PAGE_NUM}", "", rest)
            line = f"{prefix}：{rest}"

    return clean_spaces_and_punct(line)


def strip_fm_note(line: str) -> str:
    """處理 frontmatter references 中的 note 行。"""
    if NON_TEXTBOOK_RE.search(line) and "書頁" not in line and "PDF 頁" not in line:
        return line

    # 只處理明確是課本參考的 note
    is_tb_note = any(
        k in line
        for k in ("僅作為撰寫參考", "依此書", "書頁", "PDF 頁", "p.")
    )
    if not is_tb_note:
        return line

    # 1. 「；書頁 = PDF 頁 ...」或「；頁碼依 OCR 換算...」
    line = re.sub(r"[；;]\s*書頁\s*=\s*PDF\s*頁[^；;\n]*", "", line)
    line = re.sub(r"[；;]\s*頁碼依\s*OCR\s*換算[^；;\n]*", "", line)

    # 2. 去掉括號內純頁碼或 p.xxx，如 (p.546)、(1048–1050)、(p.553 表 17-15)
    line = re.sub(rf"[（(]p\.\s*{PAGE_NUM}[）)]", "", line)
    line = re.sub(rf"[（(]p\.\s*{PAGE_NUM}\s+([^()（）]+)[）)]", r"(\1)", line)
    line = re.sub(rf"[（(]{PAGE_NUM}[）)]", "", line)

    # 3. 去掉「依書頁 373–375」→「依此書」或去掉「書頁 373–375」
    line = re.sub(rf"書頁\s*{PAGE_NUM}", "", line)
    # 4. 去掉「p.980 」
    line = re.sub(rf"\bp\.\s*{PAGE_NUM}\s*", "", line)
    # 5. 去掉「依此書 941–947」→「依此書」
    line = re.sub(rf"(依此書)\s*{PAGE_NUM}", r"\1", line)

    # 6. 若「僅作為撰寫參考...；<純章節頁碼清單>」且後面含數字頁碼範圍，移除該頁碼清單（保留「僅作為撰寫參考…」）
    if "僅作為撰寫參考" in line and "；" in line:
        head, tail = line.split("；", 1)
        # 若 tail 還有大量頁碼範圍（如「紅血球過多症 959–960、貧血 961–968」），整段頁碼清單刪掉
        if re.search(r"\d+[–\-—]\d+", tail) or re.search(r"[\u4e00-\u9fff]\s+\d{3,4}", tail):
            # 如果 tail 結尾有「依此書」，其實前面已經寫了「僅作為撰寫參考」
            line = head

    return clean_spaces_and_punct(line)


def strip_body_line(line: str) -> str:
    """處理內文單行中的課本頁碼。"""
    # 若整行沒有任何頁碼特徵，直接跳過
    if not re.search(r"書頁|p\.\s*\d|課本(?:上|下)冊\s*\d", line):
        return line

    # 先保護 Markdown 連結 [...] (...) 避免誤傷 URL
    saved_links = []

    def save_link(m):
        saved_links.append(m.group(0))
        return f"\x00LNK{len(saved_links) - 1}\x00"

    s = re.sub(r"\[[^\]]*\]\([^)]*\)", save_link, line)

    # 1. 處理「（課本上冊 415）」這類只有課本＋頁碼的括號 → 整個刪掉
    s = re.sub(rf"[（(]課本(?:(?:上|下)冊)?\s*{PAGE_NUM}[）)]", "", s)
    s = re.sub(rf"[（(]課本\s*p\.\s*{PAGE_NUM}[）)]", "", s)

    # 2. 處理「（...課本書頁 402）」、「（書頁 1095）」、「（內外上冊書頁 841）」等
    s = re.sub(
        rf"[（(](?:內外(?:上|下)冊|實用兒科護理|兒科護理|產科護理|基本護理|課本)?\s*書頁\s*{PAGE_NUM}[）)]",
        "",
        s,
    )
    # 「（課本書頁 475 整理）」→「（課本整理）」；「（內外下冊書頁 1094 表 21-14 重新整理）」→「（內外下冊表 21-14 重新整理）」
    s = re.sub(rf"書頁\s*{PAGE_NUM}\s*", "", s)

    # 3. 處理《書名》＋（上／下冊）＋ p.N
    # 例：（《內外科護理學》上冊 p.949 仍列席林氏測驗）→（《內外科護理學》仍列席林氏測驗）
    s = re.sub(
        rf"(《[^》]+》)\s*(?:(?:上|下)冊)?\s*p\.\s*{PAGE_NUM}",
        r"\1",
        s,
    )
    # 例：依《內外科護理學》下冊表 19-17(p.817–818)整理
    s = re.sub(
        rf"(《[^》]+》)\s*(?:上|下)冊(?=表\s*\d)",
        r"\1",
        s,
    )

    # 4. 處理其他課本名稱＋（上／下冊）＋ p.N（無書名號）
    s = re.sub(
        rf"(實用基本護理學|成人內外科護理(?:（華杏）)?|內外科護理學|兒科護理學|產科護理學|精神科護理學|社區衛生護理學)\s*(?:(?:上|下)冊)?\s*p\.\s*{PAGE_NUM}",
        r"\1",
        s,
    )

    # 5. 處理「同書」／「同上」＋ p.N，以及「同書表 X-Y p.N」、「第 N 章 p.N」、「技術 X-Y p.N」
    if TEXTBOOK_CTX_RE.search(s):
        # 去掉「同書 p.126–129」、「同上 p.816」中的 p.N
        s = re.sub(rf"\bp\.\s*{PAGE_NUM}(?:\s*、\s*p\.\s*{PAGE_NUM})*", "", s)
        # 去掉「課後題 p.164」或「範例 p.133」等後面的 p.N（上面已覆蓋 \bp\.\s*PAGE_NUM）
    elif re.search(r"課本", s) and not NON_TEXTBOOK_RE.search(s):
        s = re.sub(rf"[（(]?p\.\s*{PAGE_NUM}[）)]?", "", s)
    elif re.search(r"[（(]p\.\s*\d+[–\-—]?\d*[）)]", s) and not NON_TEXTBOOK_RE.search(s):
        # 例如「把水量平均分配到全天(p.823)」：只有純括號 (p.823) 且整行沒有指引／期刊關鍵字
        # 保守起見：只有當括號內只有 p.N 且前面不是英文／連結時才刪
        s = re.sub(rf"(?<!\x00)[（(]p\.\s*{PAGE_NUM}[）)]", "", s)

    # 還原連結
    s = re.sub(r"\x00LNK(\d+)\x00", lambda m: saved_links[int(m.group(1))], s)
    if s == line:
        return line
    return clean_spaces_and_punct(s)


def process_file(path: pathlib.Path) -> tuple[str, list[tuple[int, str, str]]]:
    text = path.read_text(encoding="utf-8")
    lines = text.split("\n")
    out = []
    changes = []

    i = 0
    if lines and lines[0] == "---":
        out.append(lines[0])
        i = 1
        in_refs = False
        while i < len(lines) and lines[i] != "---":
            line = lines[i]
            if re.match(r"^references\s*:", line):
                in_refs = True
            elif re.match(r"^[a-zA-Z_][a-zA-Z0-9_]*\s*:", line):
                in_refs = False

            new_line = line
            if in_refs:
                if re.match(r"^\s*-\s*title\s*:", line):
                    new_line = strip_fm_title(line)
                elif re.match(r"^\s*note\s*:", line):
                    new_line = strip_fm_note(line)
            if new_line != line:
                changes.append((i + 1, line, new_line))
            out.append(new_line)
            i += 1
        if i < len(lines):
            out.append(lines[i])
            i += 1

    in_fence = False
    while i < len(lines):
        line = lines[i]
        if line.lstrip().startswith("```"):
            in_fence = not in_fence
            out.append(line)
            i += 1
            continue
        new_line = line if in_fence else strip_body_line(line)
        if new_line != line:
            changes.append((i + 1, line, new_line))
        out.append(new_line)
        i += 1

    return "\n".join(out), changes


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true", help="寫入檔案（預設 dry-run）")
    args = parser.parse_args()

    files = sorted(KNOWLEDGE_DIR.rglob("*.md"))
    files = [f for f in files if "_templates" not in f.parts and f.name != "README.md"]

    total_files = 0
    total_changes = 0
    for f in files:
        new_text, changes = process_file(f)
        if not changes:
            continue
        total_files += 1
        total_changes += len(changes)
        rel = f.relative_to(ROOT)
        print(f"=== {rel} ({len(changes)} 處) ===")
        for lineno, old, new in changes:
            print(f"  L{lineno}:")
            print(f"    - {old}")
            print(f"    + {new}")
        if args.write:
            f.write_text(new_text, encoding="utf-8")

    mode = "WRITE" if args.write else "DRY-RUN"
    print(f"\n[{mode}] 共 {total_files} 檔、{total_changes} 處修改")


if __name__ == "__main__":
    main()

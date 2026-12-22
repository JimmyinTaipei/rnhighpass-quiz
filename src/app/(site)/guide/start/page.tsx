import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page";
import { Card, FOCUS, LinkButton } from "@/components/ui/primitives";
import { EXAM_GROUP_FULL_NAMES, EXAM_GROUP_ORDER, SUBJECT_DISPLAY_NAMES, subjectGroup } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "怎麼開始",
  description: "第一次使用多保命護理測驗：準備護理師國考、學校期中期末考，或只想查一個東西時，各從哪裡開始",
  alternates: { canonical: "/guide/start" },
};

/** 五考科各包含哪些網站科目；簡稱取代碼底線後的字（生解、病理…），和科目頁的卡片一致 */
const EXAM_SUBJECTS = EXAM_GROUP_ORDER.map((group) => ({
  group,
  name: EXAM_GROUP_FULL_NAMES[group],
  subjects: Object.keys(SUBJECT_DISPLAY_NAMES)
    .filter((code) => subjectGroup({ order_index: Number(code.slice(0, 2)) }) === group)
    .map((code) => code.slice(3))
    .join("、"),
}));

function To({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={cn("rounded-chip text-blue-deep underline underline-offset-2", FOCUS)}>
      {children}
    </Link>
  );
}

function Steps({ items }: { items: { title: ReactNode; text?: ReactNode }[] }) {
  return (
    <ol className="space-y-4">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3">
          <span
            aria-hidden
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-light text-meta font-semibold text-blue-ink tabular-nums"
          >
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-ui font-semibold text-ink-strong">{item.title}</p>
            {item.text && <p className="mt-0.5 text-ui text-ink">{item.text}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

const H2 = "mb-4 text-title font-semibold text-ink-strong";

export default function GettingStartedPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <PageHeader title="怎麼開始" description="先看你在準備哪一種考試，照著走就好" className="mb-4" />

      <div className="space-y-4">
        <Card aria-labelledby="national-h">
          <h2 id="national-h" className={H2}>準備國考</h2>
          <Steps
            items={[
              {
                title: "先寫一份最近的考卷",
                text: <>登入後到<To href="/exams">「歷年考題」</To>選最近一次的梯次，挑一科按「寫整卷」，先知道自己的程度</>,
              },
              { title: "看哪幾章錯最多", text: <><To href="/stats">「做題統計」</To>會列出每一章的正確率</> },
              {
                title: "回到那一章補起來",
                text: <>從<To href="/subjects">「科目」</To>點進那一章，按「讀本章」看重點，再做本章考題</>,
              },
              { title: "複習錯過的題目", text: <><To href="/mistakes">「錯題管理」</To>會自動收好</> },
              { title: "考前計時練習", text: <>用<To href="/mock-exam">「國考模擬」</To>照正式考試的時間寫一次</> },
            ]}
          />
          <div className="mt-5 flex justify-end">
            <LinkButton href="/exams" variant="primary" size="lg">去選考卷</LinkButton>
          </div>

          <div className="mt-6 border-t border-line pt-4">
            <p id="exam-subjects-h" className="mb-2 text-ui text-ink">國考考五科，網站再細分成 11 個科目</p>
            <table aria-labelledby="exam-subjects-h" className="w-full border-collapse text-left text-ui">
              <thead>
                <tr className="border-b border-line text-meta text-ink-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">國考科目</th>
                  <th scope="col" className="py-2 font-medium">網站上的科目</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {EXAM_SUBJECTS.map((row) => (
                  <tr key={row.group}>
                    <th scope="row" className="py-2 pr-4 align-top font-medium text-ink-strong">{row.name}</th>
                    <td className="py-2 align-top text-ink">{row.subjects}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card aria-labelledby="school-h">
          <h2 id="school-h" className={H2}>準備期中、期末考</h2>
          <Steps
            items={[
              { title: <>從<To href="/subjects">「科目」</To>找到這次考的章節</> },
              { title: "按「讀本章」看重點", text: "再做本章的國考題" },
              {
                title: "考很多章時設一個目標",
                text: <>登入後到<To href="/plan">「考試目標」</To>選「學校考試」，勾好章節、填考試日期，就能看到倒數和進度</>,
              },
            ]}
          />
          <div className="mt-5 flex justify-end">
            <LinkButton href="/subjects" variant="soft" size="lg">去選科目</LinkButton>
          </div>
        </Card>

        <Card aria-labelledby="lookup-h">
          <h2 id="lookup-h" className={H2}>只是想查一個東西</h2>
          <ul className="list-disc space-y-2 pl-5 text-ui text-ink">
            <li>知道關鍵字：用<To href="/search">「搜尋」</To>，題目、知識庫和表格一起找</li>
            <li>想看一個疾病或藥物的整理：到<To href="/learn">「知識庫」</To></li>
            <li>分不清楚兩個很像的東西：到<To href="/tables">「比較表」</To></li>
          </ul>
        </Card>

        <Card aria-labelledby="login-h">
          <h2 id="login-h" className="mb-2 text-title font-semibold text-ink-strong">要不要登入？</h2>
          <p className="text-ui text-ink">不登入也能看全部的重點、題目和詳解。登入 Google 後，才會記錄作答、錯題、收藏和進度</p>
        </Card>
      </div>
    </main>
  );
}

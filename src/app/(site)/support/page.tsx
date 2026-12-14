import type { Metadata } from "next";
import { AtSign, Mail, Camera } from "lucide-react";
import { SupportAmountPicker } from "@/components/support/SupportAmountPicker";
import { PageHeader } from "@/components/ui/page";
import { Card, ListCard, ListRow, SectionTitle } from "@/components/ui/primitives";
import { SUPPORT_CONTACT, SUPPORT_COSTS } from "@/lib/support";

export const metadata: Metadata = {
  title: "贊助我們",
  description: "多保命護理測驗所有功能永遠免費。若這些資源對你有幫助，歡迎小額支持，讓我們持續維護與新增內容",
  alternates: { canonical: "/support" },
};

const TH = "border-b border-line px-2 py-1.5 text-left text-meta font-medium text-ink-muted";
const TD = "border-b border-line px-2 py-2 align-top text-ui text-ink";

/**
 * 贊助頁（批次 D 33c）：文案搬自舊站 sponsor.html，另加花費表。未登入也能看。
 * 不放進度條、不設金額目標。
 */
export default function SupportPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8">
      <Card>
        <PageHeader
          title="贊助我們"
          description="若這些資源對您有幫助，歡迎小額支持，讓我們持續維護與新增內容。贊助金額以新台幣（NT$）計，皆為自由心意的單筆贊助"
          className="mb-4"
        />
        <SupportAmountPicker />
      </Card>

      <Card>
        <SectionTitle className="mb-2">永遠免費</SectionTitle>
        <div className="space-y-2 text-ui leading-relaxed text-ink">
          <p className="font-medium text-ink-strong">所有功能（包含多保命測驗）將會永遠保持免費開放</p>
          <p>
            若這些分享或系統有幫助您順利考上護理師，歡迎您在進入臨床、有收入後回來贊助，讓我們能為奮鬥中的學弟妹增加更多資訊與功能
          </p>
          <p>而尚未工作或沒有閒錢的學弟妹，也歡迎貢獻您的知識、口訣，讓這個系統更加完善</p>
        </div>
      </Card>

      <Card>
        <SectionTitle className="mb-1">網站的花費</SectionTitle>
        <p className="mb-3 text-meta text-ink-muted">網站由站長個人維護，沒有廣告。金額是約數，以各服務的帳單為準</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem]">
            <thead>
              <tr>
                <th className={TH}>項目</th>
                <th className={TH}>約多少</th>
                <th className={TH}>什麼時候</th>
              </tr>
            </thead>
            <tbody>
              {SUPPORT_COSTS.map((c) => (
                <tr key={c.item}>
                  <td className={TD}>{c.item}</td>
                  <td className={`${TD} whitespace-nowrap`}>{c.amount}</td>
                  <td className={TD}>{c.when}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <section>
        <SectionTitle className="px-1">聯絡社群</SectionTitle>
        <p className="mb-2 px-1 text-meta text-ink-muted">寄信至 Email，或私訊我們的 Threads、Instagram 都可以</p>
        <ListCard label="聯絡方式">
          <ListRow
            href={`mailto:${SUPPORT_CONTACT.email}`}
            title="Email"
            meta={SUPPORT_CONTACT.email}
            leading={<Mail size={18} aria-hidden />}
          />
          <ListRow
            href={SUPPORT_CONTACT.threads.href}
            title="Threads"
            meta={SUPPORT_CONTACT.threads.label}
            leading={<AtSign size={18} aria-hidden />}
          />
          <ListRow
            href={SUPPORT_CONTACT.instagram.href}
            title="Instagram"
            meta={SUPPORT_CONTACT.instagram.label}
            leading={<Camera size={18} aria-hidden />}
          />
        </ListCard>
        <p className="mt-2 px-1 text-meta text-ink-muted">
          站長個人 Threads：
          <a href={SUPPORT_CONTACT.ownerThreads.href} target="_blank" rel="noopener noreferrer" className="text-blue-deep underline">
            {SUPPORT_CONTACT.ownerThreads.label}
          </a>
        </p>
      </section>
    </main>
  );
}

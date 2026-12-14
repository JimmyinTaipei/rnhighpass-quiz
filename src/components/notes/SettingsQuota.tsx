import { Card, LinkButton, SectionTitle } from "@/components/ui/primitives";
import { canUseAnyNotes } from "@/lib/notes/access";
import { getNoteUsage } from "@/lib/notes/actions";
import { ArchivedData } from "./ArchivedData";
import { AISettings } from "./AISettings";
import { QuotaDetails } from "./SpaceManager";
import { Quota } from "./Quota";

export async function SettingsQuota() {
  if (!(await canUseAnyNotes())) return <ArchivedData />;
  const summary = await getNoteUsage().catch(() => null);
  if (summary && !summary.ok) return null;
  return (
    <>
      <section className="mb-6">
        <SectionTitle className="px-1">筆記額度</SectionTitle>
        <Card as="div" padding="sm">
          {summary ? <Quota usage={summary.usage} /> : <p role="alert">讀不到筆記額度，請重新整理</p>}
          {summary && <QuotaDetails owner={summary.owner} />}
          <LinkButton href="/favorites?tab=notes" className="mt-2" variant="plain">
            到收藏本管理筆記
          </LinkButton>
        </Card>
      </section>
      <AISettings />
    </>
  );
}

import { Badge, type Tone } from "@/components/ui/primitives";
import { REPORT_STATUS_LABELS, type ReportStatus } from "@/lib/report-fields";

const TONES: Record<ReportStatus, Tone> = {
  new: "warning",
  resolved: "correct",
  wontfix: "neutral",
  withdrawn: "neutral",
};

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return (
    <Badge tone={TONES[status]} className="shrink-0">
      {REPORT_STATUS_LABELS[status]}
    </Badge>
  );
}

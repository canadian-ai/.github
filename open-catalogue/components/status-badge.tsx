import { Badge } from "@/components/ui/badge";
import type { Lang, Status } from "@/lib/catalogue";
import { statuses } from "@/lib/copy";

const look: Record<Status, string> = {
  available: "border-transparent bg-[var(--cai-color-surface-primary-weak)] text-[var(--cai-color-surface-action-pressed)] dark:bg-[var(--cai-color-surface-action)] dark:text-white",
  "in-review": "border-[var(--cai-color-border-neutral-medium)]",
  planned: "border-dashed border-[var(--cai-color-border-neutral-medium)] text-muted-foreground",
};

export function StatusBadge({ status, lang }: { status: Status; lang: Lang }) {
  return <Badge variant="outline" className={`rounded-none ${look[status]}`}>{statuses[status].label[lang]}</Badge>;
}

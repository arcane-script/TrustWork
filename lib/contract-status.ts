import type { Status } from "@/components/ui/StatusBadge";

export function contractStatusLabel(status: string | null | undefined): Status {
  const s = (status || "").toLowerCase();
  if (s === "in_review") return "In Review";
  if (s === "completed") return "Completed";
  if (s === "disputed") return "Disputed";
  if (s === "pending") return "Pending";
  return "Active";
}

export function statusDotClass(status: string | null | undefined): string {
  const label = contractStatusLabel(status);
  switch (label) {
    case "In Review":
      return "bg-[#f0b429]";
    case "Completed":
      return "bg-[#8b949e]";
    case "Disputed":
      return "bg-[#f87171]";
    case "Pending":
      return "bg-[#4a5568]";
    default:
      return "bg-[#00d4aa]";
  }
}

import { formatINR } from "@/lib/utils";

type ClientContractActivityRow = {
  title?: string | null;
  status: string | null | undefined;
  freelancer_name?: string | null;
  amount?: number | null;
};

/** Activity copy for the client dashboard when notifications are empty. */
export function clientActivityMessageFromContract(
  row: ClientContractActivityRow
): string {
  const name = row.freelancer_name?.trim() || "freelancer";
  const amt = Number(row.amount ?? 0);
  const s = (row.status ?? "").toLowerCase();

  if (s === "completed") {
    return `Funds released — ${formatINR(amt)}`;
  }
  if (s === "in_review") {
    return `Work submitted by ${name}`;
  }
  if (s === "active") {
    return `Contract accepted by ${name}`;
  }
  if (s === "pending_accept" || s === "pending") {
    return `Contract sent to ${name}`;
  }
  return `“${row.title ?? "Contract"}” — updated`;
}

type FreelancerContractActivityRow = {
  title?: string | null;
  status: string | null | undefined;
  client_name?: string | null;
  amount?: number | null;
};

/** Activity copy for the freelancer dashboard when notifications are empty. */
export function freelancerActivityMessageFromContract(
  row: FreelancerContractActivityRow
): string {
  const name = row.client_name?.trim() || "client";
  const amt = Number(row.amount ?? 0);
  const s = (row.status ?? "").toLowerCase();

  if (s === "completed") {
    return `Funds released — ${formatINR(amt)}`;
  }
  if (s === "in_review") {
    return `Work submitted — awaiting review from ${name}`;
  }
  if (s === "active") {
    return `Contract accepted — working with ${name}`;
  }
  if (s === "pending_accept" || s === "pending") {
    return `Contract offer from ${name}`;
  }
  return `“${row.title ?? "Contract"}” — updated`;
}

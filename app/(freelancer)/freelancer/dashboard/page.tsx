"use client";

import { useEffect, useState, useMemo } from "react";
import type { Variants } from "framer-motion";
import { motion } from "framer-motion";
import {
  FileText,
  Lock,
  Clock,
  IndianRupee,
  ChevronRight,
  ArrowRight,
  CheckCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { formatINR } from "@/lib/utils";
import { contractStatusLabel, statusDotClass } from "@/lib/contract-status";
import {
  freelancerActivityMessageFromContract,
} from "@/lib/activity-messages";

const MotionLink = motion(Link);

function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const now = Date.now();
  const sec = Math.floor((now - then) / 1000);
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  if (sec < 604800) return `${Math.floor(sec / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-IN");
}

function notificationText(n: Record<string, unknown>): string {
  const msg =
    (typeof n.message === "string" && n.message) ||
    (typeof n.title === "string" && n.title) ||
    (typeof n.body === "string" && n.body) ||
    (typeof n.content === "string" && n.content);
  if (msg) return msg;
  if (typeof n.type === "string") return n.type.replace(/_/g, " ");
  return "Notification";
}

function StatValueSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-[#1e2d26] rounded-[4px] ${className}`}
      aria-hidden
    />
  );
}

type RecentContractRow = {
  id: string;
  title: string;
  client_name: string | null;
  status: string;
  amount: number;
};

type ActivityRow = { text: string; time: string; dot: string };

export default function FreelancerDashboard() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [activeContracts, setActiveContracts] = useState(0);
  const [inEscrow, setInEscrow] = useState(0);
  const [pendingApproval, setPendingApproval] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);
  const [recentContracts, setRecentContracts] = useState<RecentContractRow[]>(
    []
  );
  const [activity, setActivity] = useState<ActivityRow[]>([]);

  const containerVars = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  } satisfies Variants;

  const itemVars = {
    hidden: { opacity: 0, y: 20 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" as const },
    },
  } satisfies Variants;

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) {
        if (!cancelled) setLoading(false);
        return;
      }

      const uid = user.id;

      const [activeRes, pendingRes, idsRes, recentRes, notifsRes] =
        await Promise.all([
          supabase
            .from("contracts")
            .select("*", { count: "exact", head: true })
            .eq("freelancer_id", uid)
            .in("status", ["active", "in_review"]),
          supabase
            .from("contracts")
            .select("*", { count: "exact", head: true })
            .eq("freelancer_id", uid)
            .eq("status", "in_review"),
          supabase.from("contracts").select("id").eq("freelancer_id", uid),
          supabase
            .from("contracts")
            .select(
              `
            id,
            title,
            status,
            amount,
            client:users!client_id ( name )
          `
            )
            .eq("freelancer_id", uid)
            .order("created_at", { ascending: false })
            .limit(3),
          supabase
            .from("notifications")
            .select("*")
            .eq("user_id", uid)
            .order("created_at", { ascending: false })
            .limit(5),
        ]);

      const freelancerContractIds =
        idsRes.data?.map((r) => r.id).filter(Boolean) ?? [];

      let heldTotal = 0;
      let earnedTotal = 0;
      if (freelancerContractIds.length > 0) {
        const [{ data: heldRows }, { data: releasedRows }] = await Promise.all([
          supabase
            .from("escrow_transactions")
            .select("amount")
            .eq("status", "held")
            .in("contract_id", freelancerContractIds),
          supabase
            .from("escrow_transactions")
            .select("amount")
            .eq("status", "released")
            .in("contract_id", freelancerContractIds),
        ]);
        heldTotal =
          heldRows?.reduce((s, r) => s + Number(r.amount ?? 0), 0) ?? 0;
        earnedTotal =
          releasedRows?.reduce((s, r) => s + Number(r.amount ?? 0), 0) ?? 0;
      }

      type RecentDb = {
        id: string;
        title: string | null;
        status: string | null;
        amount: number | null;
        client: { name: string | null } | null;
      };
      const recentRaw = (recentRes.data as RecentDb[] | null) ?? [];
      const rows: RecentContractRow[] = recentRaw.map((c) => ({
        id: c.id,
        title: c.title ?? "Untitled",
        client_name: c.client?.name ?? null,
        status: c.status ?? "active",
        amount: Number(c.amount ?? 0),
      }));

      let activityRows: ActivityRow[] = [];
      const notifError = notifsRes.error;
      const notifs = notifsRes.data as Record<string, unknown>[] | null;

      if (!notifError && notifs && notifs.length > 0) {
        activityRows = notifs.map((n) => {
          const created =
            (typeof n.created_at === "string" && n.created_at) || "";
          return {
            text: notificationText(n),
            time: formatRelativeTime(created),
            dot: "bg-[#00d4aa]",
          };
        });
      } else {
        const { data: fallback } = await supabase
          .from("contracts")
          .select(
            `
            title,
            status,
            updated_at,
            amount,
            client:users!client_id ( name )
          `
          )
          .eq("freelancer_id", uid)
          .order("updated_at", { ascending: false })
          .limit(5);
        type FallbackRow = {
          title: string | null;
          status: string | null;
          updated_at: string | null;
          amount: number | null;
          client: { name: string | null } | { name: string | null }[] | null;
        };
        const relName = (rel: FallbackRow["client"]): string | null => {
          if (!rel) return null;
          if (Array.isArray(rel)) return rel[0]?.name ?? null;
          return rel.name ?? null;
        };
        activityRows = ((fallback ?? []) as unknown as FallbackRow[]).map(
          (c) => ({
            text: freelancerActivityMessageFromContract({
              title: c.title,
              status: c.status,
              amount: c.amount != null ? Number(c.amount) : 0,
              client_name: relName(c.client),
            }),
            time: formatRelativeTime(String(c.updated_at ?? "")),
            dot: statusDotClass(c.status),
          })
        );
      }

      if (cancelled) return;

      setActiveContracts(activeRes.count ?? 0);
      setInEscrow(heldTotal);
      setPendingApproval(pendingRes.count ?? 0);
      setTotalEarned(earnedTotal);
      setRecentContracts(rows);
      setActivity(activityRows);
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const stats = useMemo(
    () => [
      {
        title: "Active Contracts",
        value: String(activeContracts),
        icon: FileText,
        iconBg: "bg-[#0f2620]",
        iconColor: "text-[#00d4aa]",
        footer: "Active & in review",
        footerColor: "text-[#8b949e]",
      },
      {
        title: "In Escrow",
        value: formatINR(inEscrow),
        icon: Lock,
        iconBg: "bg-[#0f2620]",
        iconColor: "text-[#00d4aa]",
        footer: "Protected by TrustWork",
        footerColor: "text-[#8b949e]",
      },
      {
        title: "Pending Approval",
        value: String(pendingApproval),
        icon: Clock,
        iconBg: "bg-[#2d1f00]",
        iconColor: "text-[#f0b429]",
        footer:
          pendingApproval > 0 ? "Waiting on client" : "Nothing in review",
        footerColor: "text-[#f0b429]",
      },
      {
        title: "Total Earned",
        value: formatINR(totalEarned),
        icon: IndianRupee,
        iconBg: "bg-[#0f2620]",
        iconColor: "text-[#00d4aa]",
        footer: "Released to you",
        footerColor: "text-[#4a5568]",
      },
    ],
    [activeContracts, inEscrow, pendingApproval, totalEarned]
  );

  return (
    <div className="w-full space-y-8 pb-10">
      <motion.div
        variants={containerVars}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {stats.map((stat, i) => (
          <motion.div
            key={i}
            variants={itemVars}
            className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-5 flex flex-col hover:border-[#30363d]/80 transition-colors"
          >
            <div className="flex justify-between items-start mb-4">
              <span className="text-[#8b949e] text-[13px] font-semibold tracking-wide">
                {stat.title}
              </span>
              {loading ? (
                <div
                  className="w-8 h-8 rounded-full animate-pulse bg-[#1e2d26] shrink-0"
                  aria-hidden
                />
              ) : (
                <div
                  className={`w-8 h-8 rounded-full ${stat.iconBg} ${stat.iconColor} flex items-center justify-center shrink-0`}
                >
                  <stat.icon size={16} />
                </div>
              )}
            </div>
            {loading ? (
              <>
                <StatValueSkeleton className="h-7 w-[min(100%,8rem)] mb-2" />
                <StatValueSkeleton className="h-3 w-40" />
              </>
            ) : (
              <>
                <div className="text-white text-[24px] font-[700] mb-2 font-headline">
                  {stat.value}
                </div>
                <div className={`text-[12px] font-medium ${stat.footerColor}`}>
                  {stat.footer}
                </div>
              </>
            )}
          </motion.div>
        ))}
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="w-full lg:w-[65%] space-y-8">
          <section>
            <div className="flex justify-between items-center mb-4 px-1">
              <h2 className="text-white text-[16px] font-[600]">
                Recent Contracts
              </h2>
              <Link
                href="/freelancer/contracts"
                className="text-[#00d4aa] text-sm font-semibold hover:underline flex items-center gap-1"
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>

            <motion.div
              variants={containerVars}
              initial="hidden"
              animate="show"
              className="space-y-3"
            >
              {loading ? (
                [0, 1, 2].map((j) => (
                  <div
                    key={j}
                    className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-5"
                  >
                    <div className="animate-pulse bg-[#1e2d26] rounded-[4px] h-14 w-full" />
                  </div>
                ))
              ) : recentContracts.length === 0 ? (
                <p className="text-[#8b949e] text-sm py-6 text-center border border-[#30363d] rounded-[8px]">
                  No contracts yet.
                </p>
              ) : (
                recentContracts.map((contract) => (
                  <MotionLink
                    href={`/freelancer/contracts/${contract.id}`}
                    key={contract.id}
                    variants={itemVars}
                    className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:border-[#00d4aa]/40 transition-colors cursor-pointer block"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div
                        className={`w-2 h-2 rounded-full ${statusDotClass(contract.status)} shrink-0`}
                      />
                      <div className="flex flex-col">
                        <span className="text-white text-[15px] font-[500]">
                          {contract.title}
                        </span>
                        <span className="text-[#8b949e] text-[13px]">
                          {contract.client_name || "Client"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 justify-between sm:justify-end w-full sm:w-auto">
                      <div className="w-24 flex justify-start sm:justify-center">
                        <StatusBadge
                          status={contractStatusLabel(contract.status)}
                        />
                      </div>
                      <span className="text-white text-[16px] font-[600] w-24 text-right">
                        {formatINR(contract.amount)}
                      </span>
                      <ChevronRight
                        size={16}
                        className="text-[#4a5568] group-hover:text-[#00d4aa] transition-colors"
                      />
                    </div>
                  </MotionLink>
                ))
              )}
            </motion.div>
          </section>

          <section>
            <h2 className="text-white text-[16px] font-[600] mb-4 px-1">
              Quick Actions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                href="/freelancer/offers"
                className="bg-[#00d4aa]/10 border border-[#00d4aa]/30 text-[#00d4aa] hover:bg-[#00d4aa]/20 transition-colors rounded-[8px] p-4 flex flex-col items-center justify-center gap-2 text-center group"
              >
                <CheckCircle
                  size={24}
                  className="group-hover:scale-110 transition-transform"
                />
                <span className="text-sm font-semibold">
                  View Contract Offers
                </span>
              </Link>
              <Link
                href="/freelancer/contracts"
                className="bg-transparent border border-[#f0b429]/30 text-[#f0b429] hover:bg-[#f0b429]/10 transition-colors rounded-[8px] p-4 flex flex-col items-center justify-center gap-2 text-center group"
              >
                <Clock
                  size={24}
                  className="group-hover:scale-110 transition-transform"
                />
                <span className="text-sm font-semibold">
                  Submit Milestone Work
                </span>
              </Link>
            </div>
          </section>
        </div>

        <div className="w-full lg:w-[35%] space-y-6">
          <section className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-6 h-full min-h-[400px]">
            <h2 className="text-white text-[16px] font-[600] mb-6">
              Recent Activity
            </h2>
            {loading ? (
              <div className="space-y-4 ml-3 border-l border-[#30363d] pl-6">
                {[0, 1, 2, 3].map((k) => (
                  <div
                    key={k}
                    className="animate-pulse bg-[#1e2d26] rounded-[4px] h-12 w-full"
                  />
                ))}
              </div>
            ) : activity.length === 0 ? (
              <p className="text-[#8b949e] text-sm">No recent activity.</p>
            ) : (
              <div className="relative border-l border-[#30363d] ml-3 space-y-8">
                {activity.map((act, i) => (
                  <div key={i} className="relative pl-6">
                    <div
                      className={`absolute -left-[5px] top-1.5 w-[9px] h-[9px] rounded-full ${act.dot} ring-4 ring-[#161b22]`}
                    />
                    <div className="flex flex-col gap-1">
                      <span className="text-[#dfe2eb] text-[14px] leading-snug">
                        {act.text}
                      </span>
                      <span className="text-[#8b949e] text-[12px]">
                        {act.time}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              className="w-full mt-8 py-2 text-[#8b949e] text-[13px] font-semibold hover:text-white transition-colors border border-[#30363d] rounded-[4px] hover:bg-[#0d1117]"
            >
              View All Activity
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

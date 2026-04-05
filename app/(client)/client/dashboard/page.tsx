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
  Plus,
  MessageSquare,
  ArrowRight,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { formatINR } from "@/lib/utils";
import { contractStatusLabel, statusDotClass } from "@/lib/contract-status";
import {
  clientActivityMessageFromContract,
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
  freelancer_name: string | null;
  status: string;
  amount: number;
};

type ActivityRow = { text: string; time: string; dot: string };

export default function ClientDashboard() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [activeContracts, setActiveContracts] = useState(0);
  const [fundsEscrow, setFundsEscrow] = useState(0);
  const [pendingApproval, setPendingApproval] = useState(0);
  const [totalReleased, setTotalReleased] = useState(0);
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

      const [
        activeRes,
        pendingRes,
        contractsForEscrowRes,
        recentContractsRes,
        notifsRes,
      ] = await Promise.all([
        supabase
          .from("contracts")
          .select("*", { count: "exact", head: true })
          .eq("client_id", uid)
          .in("status", ["active", "in_review"]),
        supabase
          .from("contracts")
          .select("*", { count: "exact", head: true })
          .eq("client_id", uid)
          .eq("status", "in_review"),
        supabase.from("contracts").select("id").eq("client_id", uid),
        supabase
          .from("contracts")
          .select(
            `
            id,
            title,
            status,
            amount,
            freelancer:users!freelancer_id ( name )
          `
          )
          .eq("client_id", uid)
          .order("created_at", { ascending: false })
          .limit(3),
        supabase
          .from("notifications")
          .select("*")
          .eq("user_id", uid)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      const contractIds = (contractsForEscrowRes.data || []).map((r) => r.id);

      let heldTotal = 0;
      let releasedTotal = 0;

      if (contractIds.length > 0) {
        const { data: heldRows } = await supabase
          .from("escrow_transactions")
          .select("amount")
          .eq("status", "held")
          .in("contract_id", contractIds);
        heldTotal =
          heldRows?.reduce((s, r) => s + Number(r.amount ?? 0), 0) ?? 0;

        const { data: releasedRows } = await supabase
          .from("escrow_transactions")
          .select("amount")
          .eq("status", "released")
          .in("contract_id", contractIds);
        releasedTotal =
          releasedRows?.reduce((s, r) => s + Number(r.amount ?? 0), 0) ?? 0;
      }

      type RecentDb = {
        id: string;
        title: string | null;
        status: string | null;
        amount: number | null;
        freelancer: { name: string | null } | null;
      };
      const recentRaw = (recentContractsRes.data as RecentDb[] | null) ?? [];
      const rows: RecentContractRow[] = recentRaw.map((c) => ({
        id: c.id,
        title: c.title ?? "Untitled",
        freelancer_name: c.freelancer?.name ?? null,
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
            freelancer:users!freelancer_id ( name )
          `
          )
          .eq("client_id", uid)
          .order("updated_at", { ascending: false })
          .limit(5);
        type FallbackRow = {
          title: string | null;
          status: string | null;
          updated_at: string | null;
          amount: number | null;
          freelancer:
            | { name: string | null }
            | { name: string | null }[]
            | null;
        };
        const relName = (
          rel: FallbackRow["freelancer"]
        ): string | null => {
          if (!rel) return null;
          if (Array.isArray(rel)) return rel[0]?.name ?? null;
          return rel.name ?? null;
        };
        activityRows = ((fallback ?? []) as unknown as FallbackRow[]).map(
          (c) => ({
            text: clientActivityMessageFromContract({
              title: c.title,
              status: c.status,
              amount: c.amount != null ? Number(c.amount) : 0,
              freelancer_name: relName(c.freelancer),
            }),
            time: formatRelativeTime(String(c.updated_at ?? "")),
            dot: statusDotClass(c.status),
          })
        );
      }

      if (cancelled) return;

      setActiveContracts(activeRes.count ?? 0);
      setFundsEscrow(heldTotal);
      setPendingApproval(pendingRes.count ?? 0);
      setTotalReleased(releasedTotal);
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
        value: formatINR(fundsEscrow),
        icon: Lock,
        iconBg: "bg-[#0f2620]",
        iconColor: "text-[#00d4aa]",
        footer: "Held for your contracts",
        footerColor: "text-[#8b949e]",
      },
      {
        title: "Pending Approval",
        value: String(pendingApproval),
        icon: Clock,
        iconBg: "bg-[#2d1f00]",
        iconColor: "text-[#f0b429]",
        footer:
          pendingApproval > 0 ? "Needs your review" : "Nothing pending",
        footerColor: "text-[#f0b429]",
      },
      {
        title: "Total Released",
        value: formatINR(totalReleased),
        icon: IndianRupee,
        iconBg: "bg-[#0f2620]",
        iconColor: "text-[#00d4aa]",
        footer: "Total spent (released)",
        footerColor: "text-[#4a5568]",
      },
    ],
    [activeContracts, fundsEscrow, pendingApproval, totalReleased]
  );

  return (
    <div className="w-full space-y-8 pb-10">
      <motion.div
        variants={containerVars}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {stats.map((stat, idx) => (
          <motion.div
            key={idx}
            variants={itemVars}
            className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-6 hover:-translate-y-[2px] transition-transform duration-200"
          >
            <div className="flex items-center gap-4 mb-4">
              {loading ? (
                <div
                  className="w-10 h-10 rounded-full animate-pulse bg-[#1e2d26] shrink-0"
                  aria-hidden
                />
              ) : (
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${stat.iconBg}`}
                >
                  <stat.icon className={stat.iconColor} size={20} />
                </div>
              )}
            </div>
            {loading ? (
              <>
                <StatValueSkeleton className="h-[38px] w-[min(100%,9rem)] mb-1" />
                <div className="text-[#8b949e] text-[13px] font-semibold mb-4">
                  {stat.title}
                </div>
                <StatValueSkeleton className="h-3 w-28" />
              </>
            ) : (
              <>
                <div className="text-white text-[32px] font-[700] tracking-tight leading-none mb-1">
                  {stat.value}
                </div>
                <div className="text-[#8b949e] text-[13px] font-semibold mb-4">
                  {stat.title}
                </div>
                <div
                  className={`${stat.footerColor} text-[12px] font-semibold font-label uppercase tracking-widest`}
                >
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
                href="/client/contracts"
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
                [0, 1, 2].map((i) => (
                  <div
                    key={i}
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
                    href={`/client/contracts/${contract.id}`}
                    key={contract.id}
                    variants={itemVars}
                    className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:border-[#00d4aa]/40 transition-colors cursor-pointer"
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
                          {contract.freelancer_name || "Freelancer"}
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link
                href="/client/contracts/new"
                className="bg-[#00d4aa]/10 border border-[#00d4aa]/30 text-[#00d4aa] hover:bg-[#00d4aa]/20 transition-colors rounded-[8px] p-4 flex flex-col items-center justify-center gap-2 text-center group"
              >
                <Plus
                  size={24}
                  className="group-hover:scale-110 transition-transform"
                />
                <span className="text-sm font-semibold">
                  Create New Contract
                </span>
              </Link>
              <Link
                href="/client/contracts"
                className="bg-transparent border border-[#f0b429]/30 text-[#f0b429] hover:bg-[#f0b429]/10 transition-colors rounded-[8px] p-4 flex flex-col items-center justify-center gap-2 text-center group"
              >
                <Clock
                  size={24}
                  className="group-hover:scale-110 transition-transform"
                />
                <span className="text-sm font-semibold">
                  Review Pending Work
                </span>
              </Link>
              <button
                type="button"
                className="bg-transparent border border-[#f87171]/30 text-[#f87171] hover:bg-[#f87171]/10 transition-colors rounded-[8px] p-4 flex flex-col items-center justify-center gap-2 text-center group relative"
              >
                <MessageSquare
                  size={24}
                  className="group-hover:scale-110 transition-transform"
                />
                <span className="text-sm font-semibold">Open Disputes</span>
                <span className="absolute top-2 right-2 text-[10px] font-bold bg-[#f87171]/20 px-2 py-0.5 rounded text-[#f87171]">
                  0 open
                </span>
              </button>
            </div>
          </section>
        </div>

        <div className="w-full lg:w-[35%]">
          <section className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-6 h-full">
            <h2 className="text-white text-[16px] font-[600] mb-6">
              Recent Activity
            </h2>

            {loading ? (
              <div className="space-y-4 pl-3">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse bg-[#1e2d26] rounded-[4px] h-12 w-full" />
                ))}
              </div>
            ) : activity.length === 0 ? (
              <p className="text-[#8b949e] text-sm">No recent activity.</p>
            ) : (
              <div className="relative pl-3 space-y-8 before:absolute before:inset-y-0 before:left-[15px] before:w-[1px] before:bg-[#30363d]">
                {activity.map((act, i) => (
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.5,
                      delay: i * 0.1,
                      ease: "easeOut" as const,
                    }}
                    key={i}
                    className="relative flex gap-4"
                  >
                    <div
                      className={`absolute -left-[17px] w-[9px] h-[9px] rounded-full ring-4 ring-[#161b22] ${act.dot} top-1.5 z-10`}
                    />
                    <div className="flex flex-col gap-1 ml-4">
                      <p className="text-[#8b949e] text-[13px] leading-snug">
                        {act.text}
                      </p>
                      <span className="text-[#4a5568] text-[12px] font-semibold tracking-wider uppercase font-label">
                        {act.time}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

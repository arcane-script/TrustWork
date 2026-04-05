"use client";

import { useEffect, useState } from "react";
import type { Variants } from "framer-motion";
import { motion } from "framer-motion";
import {
  IndianRupee,
  Building2,
  CreditCard,
  ChevronRight,
  ArrowRight,
  ShieldCheck,
  DownloadCloud,
} from "lucide-react";
import { createClient } from "@/lib/supabase";
import { formatINR } from "@/lib/utils";

function AmountSkeleton() {
  return (
    <div className="animate-pulse bg-[#1e2d26] rounded-[4px] h-8 w-36 mb-1" />
  );
}

type TxRow = {
  id: string;
  amount: number;
  status: string;
  released_at: string | null;
  contract_title: string;
  client_name: string | null;
};

export default function EarningsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(0);
  const [inEscrow, setInEscrow] = useState(0);
  const [inReview, setInReview] = useState(0);
  const [transactions, setTransactions] = useState<TxRow[]>([]);

  const containerVars = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } },
  } satisfies Variants;

  const itemVars = {
    hidden: { opacity: 0, y: 20 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" as const },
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

      const [{ data: allMine }, { data: inReviewContracts }] = await Promise.all([
        supabase.from("contracts").select("id").eq("freelancer_id", uid),
        supabase
          .from("contracts")
          .select("id")
          .eq("freelancer_id", uid)
          .eq("status", "in_review"),
      ]);

      const allIds = allMine?.map((r) => r.id).filter(Boolean) ?? [];
      const reviewIds =
        inReviewContracts?.map((r) => r.id).filter(Boolean) ?? [];

      let releasedTotal = 0;
      let heldTotal = 0;
      let reviewHeldTotal = 0;

      if (allIds.length > 0) {
        const [{ data: releasedRows }, { data: heldRows }] = await Promise.all([
          supabase
            .from("escrow_transactions")
            .select("amount")
            .eq("status", "released")
            .in("contract_id", allIds),
          supabase
            .from("escrow_transactions")
            .select("amount")
            .eq("status", "held")
            .in("contract_id", allIds),
        ]);
        releasedTotal =
          releasedRows?.reduce((s, r) => s + Number(r.amount ?? 0), 0) ?? 0;
        heldTotal =
          heldRows?.reduce((s, r) => s + Number(r.amount ?? 0), 0) ?? 0;
      }

      if (reviewIds.length > 0) {
        const { data: reviewHeldRows } = await supabase
          .from("escrow_transactions")
          .select("amount")
          .eq("status", "held")
          .in("contract_id", reviewIds);
        reviewHeldTotal =
          reviewHeldRows?.reduce((s, r) => s + Number(r.amount ?? 0), 0) ?? 0;
      }

      let txList: TxRow[] = [];
      if (allIds.length > 0) {
        const { data: rawTx } = await supabase
          .from("escrow_transactions")
          .select(
            `
            id,
            amount,
            status,
            released_at,
            contracts (
              title,
              client:users!client_id ( name )
            ),
            milestones ( title )
          `
          )
          .in("contract_id", allIds)
          .order("released_at", { ascending: false, nullsFirst: false })
          .limit(10);

        type TxDb = {
          id: string;
          amount: number | null;
          status: string | null;
          released_at: string | null;
          contracts: {
            title: string | null;
            client: { name: string | null } | null;
          } | null;
          milestones: { title: string | null } | null;
        };
        txList = ((rawTx as TxDb[] | null) ?? []).map((row) => ({
          id: row.id,
          amount: Number(row.amount ?? 0),
          status: row.status ?? "",
          released_at: row.released_at ?? null,
          contract_title: `${row.contracts?.title ?? "Contract"} — ${row.milestones?.title ?? "Milestone"}`,
          client_name: row.contracts?.client?.name ?? null,
        }));
      }

      if (cancelled) return;

      setAvailable(releasedTotal);
      setInEscrow(heldTotal);
      setInReview(reviewHeldTotal);
      setTransactions(txList);
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  return (
    <div className="w-full flex flex-col gap-8 pb-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-[24px] font-[700] text-white font-headline tracking-tight">
          Earnings
        </h1>
        <p className="text-[#8b949e] text-[14px]">
          Manage your balance, review payout history, and configure your bank
          details.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <motion.div
          variants={containerVars}
          initial="hidden"
          animate="show"
          className="w-full lg:w-[65%] space-y-6"
        >
          <motion.div
            variants={itemVars}
            className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden"
          >
            <div className="absolute -right-16 -top-16 w-64 h-64 bg-[#00d4aa]/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col gap-2 relative z-10">
              <span className="text-[#8b949e] text-[12px] font-bold tracking-widest uppercase font-label">
                Available Balance
              </span>
              {loading ? (
                <div className="animate-pulse bg-[#1e2d26] rounded-[4px] h-14 w-48 mt-1" />
              ) : (
                <div className="text-white text-[48px] font-[800] font-headline tracking-tighter">
                  {formatINR(available)}
                </div>
              )}
              <div className="flex items-center gap-2 mt-2">
                <span className="w-2 h-2 rounded-full bg-[#00d4aa]" />
                <span className="text-[#00d4aa] text-[13px] font-medium">
                  Ready to withdraw
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3 w-full md:w-auto relative z-10">
              <button
                type="button"
                className="bg-[#00d4aa] text-[#0d1117] font-[700] px-6 py-3 rounded-[4px] text-[15px] hover:shadow-[0_0_20px_rgba(0,212,170,0.25)] hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 w-full md:w-48"
              >
                <IndianRupee size={16} />
                Withdraw Funds
              </button>
              <button
                type="button"
                className="border border-[#30363d] text-[#8b949e] hover:text-white hover:border-[#8b949e] px-6 py-3 rounded-[4px] text-[15px] font-[600] transition-colors w-full md:w-48"
              >
                View History
              </button>
            </div>
          </motion.div>

          <motion.div variants={itemVars} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-6 flex flex-col gap-2">
              <span className="text-[#8b949e] text-[12px] font-bold tracking-widest uppercase font-label">
                In Escrow
              </span>
              {loading ? (
                <AmountSkeleton />
              ) : (
                <>
                  <div className="text-white text-[24px] font-[700] font-headline">
                    {formatINR(inEscrow)}
                  </div>
                  <span className="text-[#4a5568] text-[13px]">
                    Locked safely for active contracts
                  </span>
                </>
              )}
            </div>
            <div className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-6 flex flex-col gap-2">
              <span className="text-[#8b949e] text-[12px] font-bold tracking-widest uppercase font-label">
                In Review
              </span>
              {loading ? (
                <AmountSkeleton />
              ) : (
                <>
                  <div className="text-white text-[24px] font-[700] font-headline">
                    {formatINR(inReview)}
                  </div>
                  <span className="text-[#4a5568] text-[13px]">
                    Awaiting client approval (1-3 days)
                  </span>
                </>
              )}
            </div>
          </motion.div>

          <motion.div
            variants={itemVars}
            className="bg-[#161b22] border border-[#30363d] rounded-[8px] overflow-hidden"
          >
            <div className="p-6 border-b border-[#30363d] flex justify-between items-center">
              <h3 className="text-white text-[16px] font-[600]">
                Recent Transactions
              </h3>
              <button
                type="button"
                className="text-[#00d4aa] text-[13px] font-semibold hover:underline flex items-center gap-1"
              >
                Download CSV <DownloadCloud size={14} />
              </button>
            </div>

            <div className="divide-y divide-[#30363d]">
              {loading ? (
                [0, 1, 2].map((i) => (
                  <div key={i} className="p-4 px-6">
                    <div className="animate-pulse bg-[#1e2d26] rounded-[4px] h-14 w-full" />
                  </div>
                ))
              ) : transactions.length === 0 ? (
                <div className="p-6 text-[#8b949e] text-sm text-center">
                  No transactions yet.
                </div>
              ) : (
                transactions.map((payout) => (
                  <div
                    key={payout.id}
                    className="p-4 px-6 flex items-center justify-between hover:bg-[#0d1117] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#0f2620] text-[#00d4aa] flex items-center justify-center shrink-0">
                        <Building2 size={16} />
                      </div>
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-white text-[14px] font-[500] truncate">
                          {payout.contract_title}
                        </span>
                        <span className="text-[#8b949e] text-[12px] truncate">
                          {payout.client_name || "Client"} · {payout.status}
                          {payout.released_at
                            ? ` · ${new Date(payout.released_at).toLocaleDateString("en-IN")}`
                            : ""}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 shrink-0">
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-white text-[15px] font-[600]">
                          {formatINR(payout.amount)}
                        </span>
                        <span className="text-[12px] font-medium text-[#00d4aa]">
                          {payout.status === "released"
                            ? "Released"
                            : payout.status}
                        </span>
                      </div>
                      <ChevronRight
                        size={16}
                        className="text-[#4a5568] group-hover:text-white transition-colors"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{
            duration: 0.5,
            delay: 0.2,
            ease: "easeOut" as const,
          }}
          className="w-full lg:w-[35%] space-y-6"
        >
          <div className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-[4px] bg-[#0f2620] border border-[#00d4aa]/30 flex items-center justify-center text-[#00d4aa]">
                <CreditCard size={16} />
              </div>
              <h2 className="text-white text-[16px] font-[600]">Payout Methods</h2>
            </div>

            <div className="flex flex-col gap-4 mb-6">
              <div className="border border-[#00d4aa] bg-[#00d4aa]/5 rounded-[6px] p-4 flex items-center justify-between relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-[#00d4aa]" />
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#0d1117] border border-[#30363d] flex items-center justify-center text-[#8b949e]">
                    <Building2 size={14} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-white text-[14px] font-[500]">
                      HDFC Bank
                    </span>
                    <span className="text-[#8b949e] text-[12px]">•••• 4242</span>
                  </div>
                </div>
                <span className="text-[#00d4aa] text-[11px] font-bold uppercase tracking-wider font-label bg-[#0f2620] px-2 py-1 rounded-[4px]">
                  Active
                </span>
              </div>
            </div>

            <button
              type="button"
              className="w-full h-[44px] bg-[#161b22] border border-[#30363d] text-[#8b949e] font-[600] rounded-[4px] text-[14px] hover:border-[#00d4aa] hover:text-[#ffffff] transition-colors flex items-center justify-center gap-2"
            >
              Manage with Stripe
              <ArrowRight size={14} />
            </button>

            <div className="flex items-center gap-2 mt-4 text-[#8b949e] justify-center">
              <ShieldCheck size={14} />
              <span className="text-[12px]">
                Payments securely processed by Stripe
              </span>
            </div>
          </div>

          <div className="bg-[#0d1117] border border-[#30363d] rounded-[8px] p-6 text-center">
            <span className="text-[#8b949e] text-[11px] font-bold uppercase tracking-wider font-label mb-2 block">
              Platform Fees
            </span>
            <div className="text-white text-[32px] font-[800] font-headline mb-1">
              4%
            </div>
            <p className="text-[#8b949e] text-[13px] leading-relaxed">
              We charge a flat 4% fee on all completed contracts. No hidden
              charges.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

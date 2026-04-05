"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Search, Plus, ChevronRight } from "lucide-react";
import { StatusBadge, Status } from "@/components/ui/StatusBadge";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { formatINR } from "@/lib/utils";
import { contractStatusLabel, statusDotClass } from "@/lib/contract-status";

type MilestoneRow = { id: string; status: string };

type ContractRow = {
  id: string;
  title: string;
  freelancer_name: string | null;
  total_milestones: number;
  completed_milestones: number;
  amount: number;
  status: string;
};

type FilterKey = "all" | "active" | "in_review" | "completed" | "disputed";

function dbStatusToFilterKey(status: string): FilterKey {
  const s = (status || "").toLowerCase();
  if (s === "in_review") return "in_review";
  if (s === "completed") return "completed";
  if (s === "disputed") return "disputed";
  if (s === "active" || s === "pending") return "active";
  return "active";
}

export default function ContractsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");

  const containerVars = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.06 } },
  };

  const itemVars = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
  };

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

      const { data, error } = await supabase
        .from("contracts")
        .select(
          `
          id,
          title,
          status,
          amount,
          freelancer:users!freelancer_id ( name ),
          milestones ( id, status )
        `
        )
        .eq("client_id", user.id)
        .order("created_at", { ascending: false });

      if (error || cancelled) {
        if (!cancelled) setLoading(false);
        return;
      }

      type Row = {
        id: string;
        title: string | null;
        status: string | null;
        amount: number | null;
        freelancer: { name: string | null } | { name: string | null }[] | null;
        milestones: MilestoneRow[] | null;
      };

      const rawRows = (data as unknown as Row[] | null | undefined) ?? [];

      const freelancerName = (
        f: Row["freelancer"]
      ): string | null => {
        if (!f) return null;
        if (Array.isArray(f)) return f[0]?.name ?? null;
        return f.name ?? null;
      };

      const rows: ContractRow[] = rawRows.map((c) => {
        const milestones: MilestoneRow[] = Array.isArray(c.milestones)
          ? c.milestones
          : [];
        const total_milestones = milestones.length;
        const completed_milestones = milestones.filter(
          (m) => m.status === "completed"
        ).length;
        return {
          id: c.id,
          title: c.title ?? "Untitled",
          freelancer_name: freelancerName(c.freelancer),
          total_milestones,
          completed_milestones,
          amount: Number(c.amount ?? 0),
          status: (c.status ?? "active").toLowerCase(),
        };
      });

      setContracts(rows);
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const counts = useMemo(() => {
    const c = {
      all: contracts.length,
      active: 0,
      in_review: 0,
      completed: 0,
      disputed: 0,
    };
    for (const row of contracts) {
      const k = dbStatusToFilterKey(row.status);
      if (k === "active") c.active += 1;
      else if (k === "in_review") c.in_review += 1;
      else if (k === "completed") c.completed += 1;
      else if (k === "disputed") c.disputed += 1;
    }
    return c;
  }, [contracts]);

  const filterLabels: { key: FilterKey; label: string }[] = [
    { key: "all", label: `All (${counts.all})` },
    { key: "active", label: `Active (${counts.active})` },
    { key: "in_review", label: `In Review (${counts.in_review})` },
    { key: "completed", label: `Completed (${counts.completed})` },
    { key: "disputed", label: `Disputed (${counts.disputed})` },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((row) => {
      if (activeFilter !== "all") {
        const rowKey = dbStatusToFilterKey(row.status);
        if (rowKey !== activeFilter) return false;
      }
      if (q) {
        const title = row.title.toLowerCase();
        const fl = (row.freelancer_name || "").toLowerCase();
        if (!title.includes(q) && !fl.includes(q)) return false;
      }
      return true;
    });
  }, [contracts, activeFilter, search]);

  return (
    <div className="w-full flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-2">
        <div className="flex flex-wrap items-center gap-2">
          {filterLabels.map(({ key, label }) => {
            const isActive = activeFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFilter(key)}
                className={`px-4 py-1.5 rounded-[4px] text-[13px] font-semibold font-label transition-colors ${
                  isActive
                    ? "bg-[#0f2620] border-2 border-[#00d4aa] text-[#00d4aa]"
                    : "bg-[#161b22] border-2 border-[#30363d] text-[#8b949e] hover:text-white"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-[240px]">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4a5568]"
            />
            <input
              type="text"
              placeholder="Search contracts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] py-2 pl-9 pr-4 text-sm text-white focus:outline-none focus:border-[#00d4aa] transition-colors"
            />
          </div>
          <Link
            href="/client/contracts/new"
            className="flex items-center gap-2 bg-[#00d4aa] text-[#0d1117] font-semibold px-4 py-2 rounded-[4px] text-sm hover:brightness-110 active:scale-95 transition-all whitespace-nowrap"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">New Contract</span>
          </Link>
        </div>
      </div>

      <motion.div
        variants={containerVars}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-3"
      >
        {loading ? (
          [0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-5 lg:px-6 lg:py-5"
            >
              <div className="animate-pulse bg-[#1e2d26] rounded-[4px] h-16 w-full" />
            </div>
          ))
        ) : filtered.length === 0 ? (
          <p className="text-[#8b949e] text-sm text-center py-12 border border-[#30363d] rounded-[8px]">
            No contracts match your filters.
          </p>
        ) : (
          filtered.map((contract) => {
            const badgeStatus = contractStatusLabel(
              contract.status
            ) as Status;
            const total = contract.total_milestones;
            const current = contract.completed_milestones;
            const pct =
              total > 0 ? Math.min(100, (current / total) * 100) : 0;
            return (
              <motion.div key={contract.id} variants={itemVars}>
                <Link
                  href={`/client/contracts/${contract.id}`}
                  className="group bg-[#161b22] border border-[#30363d] rounded-[8px] p-5 lg:px-6 lg:py-5 flex flex-col md:flex-row md:items-center gap-4 hover:border-[#00d4aa]/40 transition-all cursor-pointer hover:-translate-y-[2px]"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div
                      className={`w-2 h-2 rounded-full ${statusDotClass(contract.status)} shrink-0`}
                    />
                    <div className="flex flex-col gap-0.5">
                      <span className="text-white text-[15px] font-[500] leading-snug">
                        {contract.title}
                      </span>
                      <span className="text-[#8b949e] text-[13px]">
                        {contract.freelancer_name || "Freelancer"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap md:flex-nowrap items-center justify-between md:justify-end gap-x-6 gap-y-4 w-full md:w-auto">
                    <div className="flex flex-col items-end w-[160px] shrink-0">
                      <span className="text-[#8b949e] text-[12px] mb-1.5">
                        {current}/{contract.total_milestones} milestones
                      </span>
                      <div className="w-[120px] h-1 bg-[#30363d] rounded-full overflow-hidden flex justify-end">
                        <div
                          className="h-full bg-[#00d4aa] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-white text-[16px] font-[600] w-[100px] text-right shrink-0">
                      {formatINR(contract.amount)}
                    </div>

                    <div className="w-[110px] flex justify-center shrink-0">
                      <StatusBadge status={badgeStatus} />
                    </div>

                    <div className="hidden md:flex shrink-0">
                      <ChevronRight
                        size={16}
                        className="text-[#4a5568] group-hover:text-[#00d4aa] transition-colors"
                      />
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })
        )}
      </motion.div>
    </div>
  );
}

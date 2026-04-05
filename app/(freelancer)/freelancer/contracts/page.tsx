"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { createClient } from "@/lib/supabase";
import { formatINR } from "@/lib/utils";

function contractStatusLabel(status: string): "Active" | "In Review" | "Completed" {
  if (status === "in_review") return "In Review";
  if (status === "completed") return "Completed";
  return "Active";
}

export default function FreelancerContractsPage() {
  const [contracts, setContracts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const { data: contractsData } = await supabase
          .from("contracts")
          .select(`
            *,
            client:users!client_id(name, email),
            milestones(*)
          `)
          .eq("freelancer_id", user.id)
          .in("status", ["active", "in_review", "completed"]);

        if (contractsData) setContracts(contractsData);
      }
      setLoading(false);
    };
    load();
  }, [supabase]);

  if (loading) {
    return (
      <div className="w-full flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-[#00d4aa] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-8 pb-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-[24px] font-[700] text-white font-headline tracking-tight">Active Contracts</h1>
        <p className="text-[#8b949e] text-[14px]">
          Open a contract to view milestones, submit work, and message your client.
        </p>
      </div>

      {contracts.length === 0 ? (
        <div className="text-center text-[#8b949e] py-10">No active contracts found.</div>
      ) : (
        <div className="flex flex-col gap-4 w-full">
          {contracts.map((contract) => {
            const activeMilestone =
              contract.milestones?.find(
                (m: any) => m.status === "in_progress" || m.status === "pending"
              ) || contract.milestones?.[contract.milestones.length - 1];

            return (
              <Link
                key={contract.id}
                href={`/freelancer/contracts/${contract.id}`}
                className="block bg-[#161b22] border border-[#30363d] rounded-[8px] p-6 cursor-pointer transition-colors hover:border-[#00d4aa40]"
              >
                <div className="flex justify-between items-start gap-4 mb-3">
                  <span className="text-[#8b949e] text-[13px] font-medium">
                    {contract.client?.name || contract.client?.email || "Client"}
                  </span>
                  <StatusBadge status={contractStatusLabel(contract.status)} />
                </div>

                <h2 className="text-white text-[18px] font-[600] leading-snug mb-4">{contract.title}</h2>

                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px]">
                  <span className="text-white font-medium">
                    Total: {formatINR(Number(contract.amount))}
                  </span>
                  <span className="text-[#4a5568]">ID: #{contract.id.substring(0, 8)}</span>
                </div>

                {activeMilestone && (
                  <p className="text-[#00d4aa] text-[13px] font-medium mt-3">
                    Current Milestone: {activeMilestone.title} —{" "}
                    {formatINR(Number(activeMilestone.amount))}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

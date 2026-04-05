"use client";

import { motion } from "framer-motion";
import { Sparkles, X, ShieldCheck, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";

export default function CreateContractPage() {
  const [title, setTitle] = useState("E-commerce Website Redesign");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("85000");
  const [freelancerEmail, setFreelancerEmail] = useState("");
  const [deadline, setDeadline] = useState("2024-11-30");
  
  const [milestones, setMilestones] = useState([
    { title: "Initial Design Mockups", amount: "30000", dueDate: "2024-11-10" },
    { title: "Final Delivery", amount: "50000", dueDate: "2024-11-30" }
  ]);
  
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  const handleAddMilestone = () => {
    setMilestones([...milestones, { title: "", amount: "", dueDate: "" }]);
  };

  const handleRemoveMilestone = (index: number) => {
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  const handleMilestoneChange = (index: number, field: string, value: string) => {
    const newMilestones = [...milestones];
    newMilestones[index] = { ...newMilestones[index], [field]: value };
    setMilestones(newMilestones);
  };

  const handleSubmit = async () => {
    setError("");
    setIsSubmitting(true);

    try {
      // 1. Look up freelancer by email
      const { data: freelancerData, error: freelancerError } = await supabase
        .from("users")
        .select("id")
        .eq("email", freelancerEmail)
        .single();

      if (freelancerError || !freelancerData) {
        setError("No freelancer found with this email");
        setIsSubmitting(false);
        return;
      }

      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;

      if (!userId) {
        setError("You must be logged in to create a contract");
        setIsSubmitting(false);
        return;
      }

      // 3. INSERT into public.contracts
      const { data: newContract, error: contractError } = await supabase
        .from("contracts")
        .insert({
          title,
          description,
          amount: parseFloat(amount),
          status: 'pending_accept',
          client_id: userId,
          freelancer_id: freelancerData.id
        })
        .select()
        .single();

      if (contractError) throw contractError;

      // 4. INSERT milestones
      const milestonesToInsert = milestones.map(m => ({
        contract_id: newContract.id,
        title: m.title,
        amount: parseFloat(m.amount),
        due_date: m.dueDate,
        status: 'pending'
      }));

      const { error: milestonesError } = await supabase
        .from("milestones")
        .insert(milestonesToInsert);

      if (milestonesError) throw milestonesError;

      // 5. Redirect to new contract
      router.push(`/client/contracts/${newContract.id}`);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while creating the contract");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }}
      className="w-full flex flex-col lg:flex-row gap-8 lg:gap-12"
    >
      
      {/* LEFT PANEL (60%) */}
      <div className="w-full lg:w-[60%] flex flex-col gap-8">
        
        {/* AI Generator */}
        <section className="flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <span className="text-[#00d4aa] text-[11px] font-bold tracking-[0.1em] uppercase font-label">
              AI Contract Generator
            </span>
            <div className="flex items-center gap-1.5 opacity-80">
              <Sparkles size={12} className="text-[#4a5568]" />
              <span className="text-[#4a5568] text-[11px] font-semibold tracking-wider font-label uppercase">
                Powered by Claude AI
              </span>
            </div>
          </div>
          
          <textarea 
            className="w-full min-h-[120px] bg-[#0d1117] border border-[#30363d] rounded-[8px] p-4 text-white text-sm placeholder:text-[#4a5568] focus:outline-none focus:border-[#00d4aa] focus:shadow-[0_0_0_3px_rgba(0,212,170,0.15)] transition-all resize-none"
            placeholder={"Describe your project... e.g. I need a React developer to build a dashboard with 5 pages, deadline 30 days, budget ₹80,000"}
          />
          
          <button className="w-full h-[44px] bg-[#0f2620] border border-[#00d4aa]/40 text-[#00d4aa] font-[600] rounded-[4px] hover:bg-[#0f2620] hover:border-[#00d4aa] transition-colors flex items-center justify-center gap-2">
            Generate Contract with AI <span className="textlg leading-none mb-1">→</span>
          </button>
        </section>

        {/* Divider */}
        <div className="flex items-center gap-4 my-2">
          <div className="h-[1px] flex-1 bg-[#30363d]"></div>
          <span className="text-[#4a5568] text-[12px] font-medium tracking-wide">— or fill manually —</span>
          <div className="h-[1px] flex-1 bg-[#30363d]"></div>
        </div>

        {/* Manual Form */}
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label ml-1">Contract Title</label>
            <input 
              value={title} onChange={e => setTitle(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] h-[44px] px-4 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label ml-1">Project Description</label>
            <textarea 
              rows={4}
              value={description} onChange={e => setDescription(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] p-4 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors resize-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label ml-1">Freelancer Email</label>
            <input 
              value={freelancerEmail} onChange={e => setFreelancerEmail(e.target.value)}
              placeholder="freelancer@example.com"
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] h-[44px] px-4 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors"
            />
            <span className="text-[#4a5568] text-[12px] ml-1">We'll send them an invite to review and accept</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label ml-1">Total Amount (₹)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b949e]">₹</span>
                <input 
                  value={amount} onChange={e => setAmount(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] h-[44px] pl-8 pr-4 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label ml-1">Project Deadline</label>
              <input 
                type="date"
                value={deadline} onChange={e => setDeadline(e.target.value)}
                className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] h-[44px] px-4 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors cursor-pointer dark:[color-scheme:dark]"
              />
            </div>
          </div>
        </section>

        {/* Milestones Sections */}
        <section className="flex flex-col gap-3 mt-4">
          <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.1em] uppercase font-label ml-1">Escrow Milestones</label>
          
          {milestones.map((milestone, index) => (
            <div key={index} className="bg-[#0d1117] border border-[#30363d] rounded-[8px] p-4 relative group">
              <button onClick={() => handleRemoveMilestone(index)} className="absolute top-4 right-4 text-[#4a5568] hover:text-[#f87171] transition-colors"><X size={16} /></button>
              <div className="flex flex-col gap-4">
                <input value={milestone.title} onChange={e => handleMilestoneChange(index, 'title', e.target.value)} className="w-[90%] bg-transparent border-b border-[#30363d] pb-1 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors" placeholder="Milestone Title" />
                <div className="flex gap-4">
                  <div className="relative w-1/2">
                    <span className="absolute left-0 top-1 text-[#8b949e] text-sm">₹</span>
                    <input value={milestone.amount} onChange={e => handleMilestoneChange(index, 'amount', e.target.value)} className="w-full bg-transparent border-b border-[#30363d] pb-1 pl-4 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors" placeholder="Amount" />
                  </div>
                  <input type="date" value={milestone.dueDate} onChange={e => handleMilestoneChange(index, 'dueDate', e.target.value)} className="w-1/2 bg-transparent border-b border-[#30363d] pb-1 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors dark:[color-scheme:dark]" />
                </div>
              </div>
            </div>
          ))}

          <button onClick={handleAddMilestone} className="w-full h-[44px] border border-dashed border-[#30363d] rounded-[4px] text-[#8b949e] font-semibold text-sm hover:border-[#00d4aa] hover:text-[#00d4aa] transition-colors mt-2">
            + Add Milestone
          </button>
        </section>

        {/* Submit */}
        <section className="flex flex-col items-center gap-4 mt-8 pt-8 border-t border-[#30363d]">
          {error && <div className="text-red-500 text-sm font-semibold">{error}</div>}
          <button onClick={handleSubmit} disabled={isSubmitting} className="w-full h-[52px] bg-[#00d4aa] text-[#0d1117] font-[700] rounded-[4px] text-[15px] hover:shadow-[0_0_20px_rgba(0,212,170,0.25)] hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50">
            {isSubmitting ? "Sending..." : "Send Contract to Freelancer"}
          </button>
          <div className="flex items-center gap-1.5 text-[#4a5568]">
            <ShieldCheck size={14} />
            <span className="text-[12px] font-medium">Funds will only be charged after freelancer accepts</span>
          </div>
        </section>

      </div>

      {/* RIGHT PANEL (40% Sticky) */}
      <div className="w-full lg:w-[40%] flex flex-col gap-6 relative">
        <div className="sticky top-8 flex flex-col gap-6">
          
          {/* Main Preview Card */}
          <div className="bg-[#161b22] border border-[#30363d] rounded-[12px] p-6 lg:p-8">
            <div className="text-[#8b949e] text-[11px] font-bold tracking-[0.1em] uppercase font-label mb-4">
              Contract Preview
            </div>
            
            <div className="w-full h-[1px] bg-[#30363d] mb-6"></div>

            <h3 className="text-white text-[18px] font-[600] leading-tight mb-1">{title || "Untitled"}</h3>
            <p className="text-[#8b949e] text-[13px] mb-6">→ {freelancerEmail || "freelancer@example.com"}</p>

            <div className="text-[#00d4aa] text-[28px] font-[700] tracking-tight mb-6">
              ₹{Number(amount || 0).toLocaleString('en-IN')}
            </div>

            <div className="w-full h-[1px] bg-[#30363d] mb-6"></div>

            {/* Preview Breakdown */}
            <div className="flex flex-col gap-4 mb-6">
              {milestones.map((m, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[#8b949e] text-[13px] font-medium">{m.title || `Milestone ${i+1}`}</span>
                    <span className="text-white text-[14px] font-[600]">₹{Number(m.amount || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="w-full h-1 bg-[#30363d] rounded-full overflow-hidden">
                    <div className="h-full bg-[#00d4aa] rounded-full" style={{ width: `${(Number(m.amount || 0) / Number(amount || 1)) * 100}%` }}></div>
                  </div>
                </div>
              ))}
            </div>

            <div className="w-full h-[1px] bg-[#30363d] mb-4"></div>

            <div className="flex flex-col gap-2">
              <span className="text-[#00d4aa] text-[11px] font-bold tracking-[0.1em] uppercase font-label">Escrow Protection</span>
              <div className="flex items-start gap-2">
                <ShieldCheck size={16} className="text-[#8b949e] shrink-0 mt-0.5" />
                <span className="text-[#8b949e] text-[13px] leading-relaxed">Funds held safely until your approval</span>
              </div>
            </div>
          </div>

          {/* AI Badge Card */}
          <div className="bg-[#0f2620] border border-[#00d4aa]/30 rounded-[8px] p-5">
            <div className="flex justify-between items-center mb-4">
              <span className="text-[#00d4aa] text-[11px] font-bold tracking-[0.1em] uppercase font-label">AI Risk Analysis</span>
              <span className="bg-[#00d4aa] text-[#0d1117] font-[700] rounded-[4px] px-3 py-1 text-[13px]">LOW RISK</span>
            </div>
            
            <ul className="flex flex-col gap-3">
              <li className="flex gap-2 items-start">
                <CheckCircle2 size={16} className="text-[#00d4aa] shrink-0 mt-0.5" />
                <span className="text-[#8b949e] text-[13px]">Clear milestone structure detected</span>
              </li>
              <li className="flex gap-2 items-start">
                <CheckCircle2 size={16} className="text-[#00d4aa] shrink-0 mt-0.5" />
                <span className="text-[#8b949e] text-[13px]">Reasonable timeline for scope</span>
              </li>
              <li className="flex gap-2 items-start">
                <CheckCircle2 size={16} className="text-[#00d4aa] shrink-0 mt-0.5" />
                <span className="text-[#8b949e] text-[13px]">Amount aligns with market rates</span>
              </li>
            </ul>
          </div>
          
        </div>
      </div>

    </motion.div>
  );
}

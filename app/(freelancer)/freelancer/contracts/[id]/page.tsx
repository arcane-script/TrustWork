"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Play,
  UploadCloud,
  MessageSquare,
  SendHorizontal,
  X,
  Loader2,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { createClient } from "@/lib/supabase";
import { formatINR } from "@/lib/utils";

function contractStatusLabel(status: string): "Active" | "In Review" | "Completed" {
  if (status === "in_review") return "In Review";
  if (status === "completed") return "Completed";
  return "Active";
}

function milestoneBorderClass(status: string) {
  switch (status) {
    case "pending":
      return "border-l-[#30363d]";
    case "in_progress":
      return "border-l-[#f0b429]";
    case "submitted":
      return "border-l-[#00d4aa]";
    case "completed":
      return "border-l-[#8b949e]";
    default:
      return "border-l-[#30363d]";
  }
}

function milestoneBadgeLabel(status: string) {
  switch (status) {
    case "pending":
      return "Pending";
    case "in_progress":
      return "Active";
    case "submitted":
      return "Submitted";
    case "completed":
      return "Completed";
    default:
      return status;
  }
}

function milestoneBadgeClass(status: string) {
  switch (status) {
    case "pending":
      return "bg-[#161b22] text-[#8b949e] border-[#30363d]";
    case "in_progress":
      return "bg-[#2d1f00] text-[#f0b429] border-[#f0b429]/30";
    case "submitted":
      return "bg-[#0f2620] text-[#00d4aa] border-[#00d4aa]/30";
    case "completed":
      return "bg-[#161b22] text-[#8b949e] border-[#30363d]";
    default:
      return "bg-[#161b22] text-[#8b949e] border-[#30363d]";
  }
}

export default function FreelancerContractDetailPage() {
  const params = useParams();
  const router = useRouter();
  const contractId = params.id as string;
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [contract, setContract] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [newMessage, setNewMessage] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [link, setLink] = useState("");
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  };

  const fetchContract = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return null;
    }
    setCurrentUserId(user.id);

    const { data: row, error } = await supabase
      .from("contracts")
      .select(
        `
        *,
        client:users!client_id(name, email),
        milestones(*)
      `
      )
      .eq("id", contractId)
      .single();

    if (error || !row || row.freelancer_id !== user.id) {
      router.push("/freelancer/contracts");
      return null;
    }

    const milestones = [...(row.milestones || [])].sort((a: any, b: any) => {
      const amtA = Number(a.amount) || 0;
      const amtB = Number(b.amount) || 0;
      return amtA - amtB || String(a.id).localeCompare(String(b.id));
    });
    return { ...row, milestones };
  }, [contractId, router, supabase]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      const data = await fetchContract();
      if (cancelled) return;
      if (data) setContract(data);
      setLoading(false);
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [fetchContract]);

  useEffect(() => {
    if (!contractId) return;

    let active = true;

    const loadMessages = async () => {
      setMessagesLoading(true);
      const { data: messagesData } = await supabase
        .from("messages")
        .select("*, sender:users!sender_id(name)")
        .eq("contract_id", contractId)
        .order("created_at", { ascending: true });

      if (active) {
        setMessages(messagesData || []);
        setMessagesLoading(false);
      }
    };

    loadMessages();

    const channel = supabase
      .channel(`messages:${contractId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `contract_id=eq.${contractId}`,
        },
        (payload) => {
          const row = payload.new as { id?: string };
          setMessages((prev) => {
            if (row.id && prev.some((m) => m.id === row.id)) return prev;
            return [...prev, payload.new];
          });
          scrollToBottom();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [contractId, supabase]);

  useEffect(() => {
    if (!messagesLoading) scrollToBottom();
  }, [messages, messagesLoading]);

  const submittableMilestones = useMemo(() => {
    if (!contract?.milestones) return [];
    return contract.milestones.filter(
      (m: any) => m.status === "pending" || m.status === "in_progress"
    );
  }, [contract]);

  useEffect(() => {
    if (!selectedMilestoneId && submittableMilestones.length > 0) {
      setSelectedMilestoneId(submittableMilestones[0].id);
    }
  }, [submittableMilestones, selectedMilestoneId]);

  const selectedMilestone = submittableMilestones.find(
    (m: any) => m.id === selectedMilestoneId
  );

  const showSubmitPanel =
    contract && (contract.status === "active" || contract.status === "in_review");

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.split(" ");
    return parts.length > 1
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase();
  };

  const handleChatSend = async () => {
    const trimmed = newMessage.trim();
    if (!trimmed) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setNewMessage("");

    const { error } = await supabase.from("messages").insert({
      contract_id: contractId,
      sender_id: user.id,
      content: trimmed,
    });

    if (error) {
      console.error("Failed to send message", error);
      setNewMessage(trimmed);
      return;
    }

    scrollToBottom();
  };

  const handleSubmitWork = async () => {
    if (!selectedMilestone) return;

    setSubmitError("");
    setSubmitSuccess(false);
    setIsSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      let fileUrl: string | null = null;

      if (file) {
        const filePath = `${contractId}/${selectedMilestone.id}/${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from("deliverables")
          .upload(filePath, file, { upsert: true });

        if (uploadError) throw uploadError;
        fileUrl = filePath;
      }

      const { error: milestoneError } = await supabase
        .from("milestones")
        .update({
          status: "submitted",
          deliverable_url: fileUrl || link.trim() || null,
        })
        .eq("id", selectedMilestone.id);

      if (milestoneError) throw milestoneError;

      const { error: contractError } = await supabase
        .from("contracts")
        .update({ status: "in_review" })
        .eq("id", contractId);

      if (contractError) throw contractError;

      const milestoneName = selectedMilestone.title || "Work";
      await supabase.from("messages").insert({
        contract_id: contractId,
        sender_id: user.id,
        content: `Work submitted for milestone: ${milestoneName}. ${description}`,
      });

      setSubmitSuccess(true);
      setFile(null);
      setDescription("");
      setLink("");
      if (fileInputRef.current) fileInputRef.current.value = "";

      const refreshed = await fetchContract();
      if (refreshed) {
        setContract(refreshed);
        const next = refreshed.milestones.filter(
          (m: any) => m.status === "pending" || m.status === "in_progress"
        );
        setSelectedMilestoneId(next[0]?.id || "");
      }

      setTimeout(() => setSubmitSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      setSubmitError(err.message || "Failed to submit work");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading || !contract) {
    return (
      <div className="w-full flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-[#00d4aa] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const client = contract.client;

  return (
    <div className="w-full flex flex-col gap-8 pb-10">
      <Link
        href="/freelancer/contracts"
        className="inline-flex items-center gap-2 text-[#8b949e] hover:text-white transition-colors text-[14px] font-medium w-fit"
      >
        <ArrowLeft size={18} />
        Active Contracts
      </Link>

      <div className="flex flex-col lg:flex-row gap-8 lg:items-start">
        {/* LEFT — 60% */}
        <div className="w-full lg:w-[60%] flex flex-col gap-8 min-w-0">
          <header className="flex flex-col gap-3">
            <h1 className="text-white text-[24px] font-[700] tracking-tight leading-tight">
              {contract.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[#8b949e] text-[14px]">
                Client: {client?.name || client?.email || "—"}
              </span>
              <StatusBadge status={contractStatusLabel(contract.status)} />
            </div>
            <p className="text-[#00d4aa] text-[20px] font-[600]">
              Total: {formatINR(Number(contract.amount))}
            </p>
          </header>

          <section>
            <h2 className="text-[#8b949e] text-[12px] font-bold tracking-[0.1em] uppercase font-label mb-4">
              MILESTONES
            </h2>
            <div className="flex flex-col gap-3">
              {contract.milestones.map((m: any) => (
                <div
                  key={m.id}
                  className={`bg-[#161b22] border border-[#30363d] border-l-2 rounded-[8px] p-5 ${milestoneBorderClass(
                    m.status
                  )}`}
                >
                  <div className="flex flex-wrap justify-between items-start gap-3 mb-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <h3 className="text-white text-[15px] font-[500]">{m.title}</h3>
                      <span
                        className={`inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border rounded-[4px] ${milestoneBadgeClass(
                          m.status
                        )}`}
                      >
                        {milestoneBadgeLabel(m.status)}
                      </span>
                    </div>
                    <span className="text-[#00d4aa] text-[16px] font-[600] shrink-0">
                      {formatINR(Number(m.amount))}
                    </span>
                  </div>
                  <p className="text-[#4a5568] text-[12px]">
                    Due {m.due_date ? new Date(m.due_date).toLocaleDateString() : "TBD"}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {showSubmitPanel && (
            <section className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-9 h-9 rounded-full bg-[#0f2620] text-[#00d4aa] flex items-center justify-center shrink-0">
                  <Play size={16} className="fill-current" />
                </div>
                <h2 className="text-[#00d4aa] text-[12px] font-bold tracking-[0.1em] uppercase font-label">
                  SUBMIT MILESTONE WORK
                </h2>
              </div>

              {!selectedMilestone ? (
                <p className="text-[#8b949e] text-[14px] text-center py-6">
                  No milestones available to submit right now.
                </p>
              ) : (
                <div className="flex flex-col gap-5">
                  {submittableMilestones.length > 1 && (
                    <div className="flex flex-col gap-2">
                      <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label">
                        Milestone
                      </label>
                      <select
                        value={selectedMilestoneId}
                        onChange={(e) => setSelectedMilestoneId(e.target.value)}
                        className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] h-[44px] px-3 text-white text-[14px] focus:outline-none focus:border-[#00d4aa]"
                      >
                        {submittableMilestones.map((m: any) => (
                          <option key={m.id} value={m.id}>
                            {m.title} — {formatINR(Number(m.amount))}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {submittableMilestones.length === 1 && (
                    <div className="flex flex-col gap-1">
                      <span className="text-white text-[15px] font-[500]">{selectedMilestone.title}</span>
                      <span className="text-[#00d4aa] text-[14px] font-[600]">
                        {formatINR(Number(selectedMilestone.amount))}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label">
                      WORK DESCRIPTION
                    </label>
                    <textarea
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe the work completed for this milestone..."
                      className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] p-3 text-white text-[14px] focus:outline-none focus:border-[#00d4aa] transition-colors resize-none"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label">
                      UPLOAD DELIVERABLES
                    </label>
                    {!file ? (
                      <div
                        className="relative border-2 border-dashed border-[#30363d] rounded-[8px] bg-[#0d1117] py-8 px-6 flex flex-col items-center justify-center text-center transition-colors hover:border-[#00d4aa]"
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const f = e.dataTransfer.files?.[0];
                          if (f) setFile(f);
                        }}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <UploadCloud size={28} className="text-[#8b949e] mb-2 pointer-events-none" />
                        <span className="text-[#8b949e] text-[14px] font-medium pointer-events-none">
                          Click or drag file to upload
                        </span>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-[#30363d] rounded-[8px] bg-[#0d1117] py-6 px-4 flex flex-wrap items-center justify-center gap-3">
                        <span className="text-white text-[14px] font-medium truncate max-w-[min(100%,220px)]">
                          {file.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = "";
                          }}
                          className="p-1.5 rounded text-[#8b949e] hover:text-white border border-[#30363d] hover:border-[#00d4aa] transition-colors"
                          aria-label="Remove file"
                        >
                          <X size={18} />
                        </button>
                        <label className="text-[#00d4aa] text-[13px] font-semibold cursor-pointer hover:underline">
                          Replace
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label">
                      EXTERNAL LINK (OPTIONAL)
                    </label>
                    <input
                      type="url"
                      value={link}
                      onChange={(e) => setLink(e.target.value)}
                      placeholder="Figma, GitHub, Google Drive link"
                      className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] h-[44px] px-3 text-white text-[14px] placeholder:text-[#4a5568] focus:outline-none focus:border-[#00d4aa]"
                    />
                  </div>

                  {submitError && (
                    <div className="text-red-400 text-sm font-semibold">{submitError}</div>
                  )}
                  {submitSuccess && (
                    <div className="text-[#00d4aa] text-sm font-semibold">Work submitted for review.</div>
                  )}

                  <button
                    type="button"
                    onClick={handleSubmitWork}
                    disabled={isSubmitting || (!file && !link.trim())}
                    className="w-full h-[48px] bg-[#00d4aa] text-[#0d1117] font-[700] rounded-[4px] text-[15px] hover:shadow-[0_0_20px_rgba(0,212,170,0.25)] transition-shadow flex items-center justify-center gap-2 disabled:opacity-50 disabled:hover:shadow-none"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        Submitting...
                      </>
                    ) : (
                      "Submit for Review"
                    )}
                  </button>
                </div>
              )}
            </section>
          )}
        </div>

        {/* RIGHT — 40% sticky chat */}
        <div className="w-full lg:w-[40%] shrink-0">
          <div className="lg:sticky lg:top-8">
            <div className="bg-[#161b22] border border-[#30363d] rounded-[12px] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#30363d]">
                <h2 className="text-[#8b949e] text-[12px] font-bold tracking-[0.1em] uppercase font-label">
                  MESSAGES
                </h2>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00d4aa] opacity-40" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00d4aa]" />
                </span>
              </div>

              <div
                className="bg-[#0d1117] px-4 py-4 flex flex-col gap-3 overflow-y-auto min-h-[300px] h-[calc(100vh-400px)] [scrollbar-width:thin] [scrollbar-color:#484f58_#30363d] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-[#30363d] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#484f58]"
              >
                {messagesLoading ? (
                  <div className="flex flex-1 items-center justify-center min-h-[240px]">
                    <div className="w-8 h-8 border-2 border-[#00d4aa] border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center min-h-[240px] px-4">
                    <MessageSquare className="text-[#4a5568]" size={32} strokeWidth={1.25} />
                    <p className="text-[#4a5568] text-[14px]">No messages yet</p>
                    <p className="text-[#4a5568] text-[12px]">Start the conversation below</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.sender_id === currentUserId;
                    const otherName =
                      msg.sender?.name || client?.name || client?.email || "Client";
                    return (
                      <div
                        key={msg.id}
                        className={`flex gap-2 max-w-[92%] ${isMe ? "self-end" : ""}`}
                      >
                        {!isMe && (
                          <div className="w-8 h-8 rounded-full bg-[#0f2620] text-[#00d4aa] flex items-center justify-center text-[11px] font-bold shrink-0 mt-4">
                            {getInitials(
                              msg.sender?.name || client?.name || client?.email || "C"
                            )}
                          </div>
                        )}
                        <div
                          className={`flex flex-col gap-1 min-w-0 ${isMe ? "items-end" : "items-start"}`}
                        >
                          {!isMe && (
                            <span className="text-[#8b949e] text-[11px] font-medium px-0.5">
                              {otherName}
                            </span>
                          )}
                          <div
                            className={`text-white text-[14px] leading-[1.5] px-[14px] py-2.5 ${
                              isMe
                                ? "bg-[#0f2620] border border-[#00d4aa20] rounded-[8px_0_8px_8px]"
                                : "bg-[#161b22] border border-[#30363d] rounded-[0_8px_8px_8px]"
                            }`}
                          >
                            {msg.content}
                          </div>
                          <span
                            className={`text-[#4a5568] text-[11px] ${isMe ? "text-right" : ""}`}
                          >
                            {new Date(msg.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="bg-[#161b22] border-t border-[#30363d] py-3 px-4 flex flex-row items-center gap-2">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleChatSend();
                    }
                  }}
                  className="flex-1 min-h-[40px] min-w-0 bg-[#0d1117] border border-[#30363d] rounded-[4px] px-3 text-white text-[14px] placeholder:text-[#4a5568] focus:outline-none focus:border-[#00d4aa]"
                />
                <button
                  type="button"
                  onClick={handleChatSend}
                  className="bg-[#00d4aa] text-[#0d1117] rounded-[4px] px-4 py-2 font-semibold text-[14px] shrink-0 inline-flex items-center gap-1.5 hover:shadow-[0_0_12px_rgba(0,212,170,0.25)] transition-shadow"
                >
                  <SendHorizontal size={18} strokeWidth={2} />
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Calendar, Paperclip, Info, Lock, Shield, CheckCircle, MessageCircle, AlertTriangle } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { createClient } from "@/lib/supabase";
import { formatINR } from "@/lib/utils";
import { useParams, useRouter } from "next/navigation";

// Initialize explicit stripe client side
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

function CheckoutForm({ onSuccess, contractId, amount }: { onSuccess: () => void, contractId: string, amount: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [errorMSG, setErrorMSG] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    // Use confirmPayment
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required', // Prevents full page URL flush
    });

    if (error) {
      console.error("Stripe confirmPayment error:", error);
      setErrorMSG(error.message || "");
    } else if (paymentIntent && (paymentIntent.status === "requires_capture" || paymentIntent.status === "succeeded")) {
      onSuccess();
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-4 bg-[#0d1117] border border-[#30363d] p-4 rounded-[6px]">
      <PaymentElement />
      {errorMSG && <div className="text-red-500 text-xs font-semibold uppercase">{errorMSG}</div>}
      <button disabled={!stripe || loading} className="w-full bg-[#00d4aa] text-[#0d1117] font-[700] rounded-[4px] h-[40px] mt-2 disabled:opacity-50 transition-all hover:brightness-110 text-sm tracking-wide">
        {loading ? "Processing..." : `Verify & Deposit ${formatINR(Number(amount))}`}
      </button>
    </form>
  )
}

function InlineDepositForm({ contractId, milestone, onSuccess }: { contractId: string, milestone: any, onSuccess: () => void }) {
  const [clientSecret, setClientSecret] = useState("");
  const [errorMSG, setErrorMSG] = useState("");

  useEffect(() => {
    fetch("/api/stripe/create-payment-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contractId, milestoneId: milestone.id, amount: milestone.amount })
    }).then(r => r.json()).then(data => {
      if (data.clientSecret) setClientSecret(data.clientSecret);
      else setErrorMSG(data.error);
    }).catch(e => setErrorMSG(e.message));
  }, [contractId, milestone.id, milestone.amount]);

  if (errorMSG) return <div className="text-red-500 text-xs font-semibold uppercase mt-4 block">{errorMSG}</div>;
  if (!clientSecret) return <div className="text-[#8b949e] text-[13px] font-semibold tracking-wider uppercase mt-4 block">Loading deposit form...</div>;

  return (
    <div className="mt-4 border-t border-[#30363d] pt-4">
      <div className="text-[#00d4aa] text-[12px] font-[700] tracking-[0.1em] uppercase font-label mb-3">DEPOSIT {formatINR(Number(milestone.amount))} FOR THIS MILESTONE</div>
      <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'night' } }}>
        <CheckoutForm onSuccess={onSuccess} contractId={contractId} amount={milestone.amount} />
      </Elements>
    </div>
  );
}

export default function ContractDetailPage() {
  const params = useParams();
  const router = useRouter();
  const contractId = params.id as string;
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [contract, setContract] = useState<any>(null);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [freelancer, setFreelancer] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [walletHeld, setWalletHeld] = useState<number>(0);
  
  const [escrowFunded, setEscrowFunded] = useState(false);
  const [escrowTransactions, setEscrowTransactions] = useState<any[]>([]);
  const [toastMessage, setToastMessage] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [depositingMilestoneId, setDepositingMilestoneId] = useState<string | null>(null);
  const [milestonesError, setMilestonesError] = useState<any>(null);
  const [escrowError, setEscrowError] = useState<any>(null);
  const [loadingIntent, setLoadingIntent] = useState<string | null>(null);
  const [intentError, setIntentError] = useState("");

  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [releaseError, setReleaseError] = useState("");

  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  useEffect(() => {
    let active = true;

    const fetchContractData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }
      setCurrentUser(user);

      // Fetch Contract
      const { data: contractData, error: contractError } = await supabase
        .from('contracts')
        .select('*')
        .eq('id', contractId)
        .single();

      if (contractError || !contractData || contractData.client_id !== user.id) {
        // Not found or not authorized (only client sees this page version)
        router.push('/client/contracts');
        return;
      }
      
      // Fetch Milestones
      const { data: milestonesData, error: mError } = await supabase
        .from('milestones')
        .select('*')
        .eq('contract_id', contractId)
        .order('amount', { ascending: true });
        
      console.log('milestones data:', milestonesData);
      console.log('milestones error:', mError);

      // Fetch Freelancer
      const { data: freelancerData } = await supabase
        .from('users')
        .select('name, email')
        .eq('id', contractData.freelancer_id)
        .single();

      // Fetch Escrow via API to bypass RLS
      const res = await fetch(`/api/escrow/${contractId}`);
      let escrowData = null;
      let eError = null;
      if (res.ok) {
        escrowData = await res.json();
      } else {
        const errorData = await res.json();
        eError = { message: errorData.error || "Failed to fetch escrow data" };
      }

      console.log('escrow data:', escrowData);
      console.log('escrow error:', eError);

      const { data: { session } } = await supabase.auth.getSession();
      const walletRes = await fetch('/api/escrow/wallet', {
        headers: { Authorization: `Bearer ${session?.access_token}` }
      });
      let fetchedWalletHeld = 0;
      if (walletRes.ok) {
        const walletData = await walletRes.json();
        fetchedWalletHeld = walletData.totalHeld || 0;
      }

      if (active) {
        setMilestonesError(mError);
        setEscrowError(eError);
        setContract(contractData);
        setMilestones(milestonesData || []);
        setFreelancer(freelancerData);
        setWalletHeld(fetchedWalletHeld);
        if (escrowData && escrowData.length > 0) {
          setEscrowFunded(true);
          setEscrowTransactions(escrowData);
        } else {
          setEscrowTransactions([]);
        }
        setLoading(false);
      }

      if (!active) return;

      setMessagesLoading(true);
      const { data: messagesData } = await supabase
        .from('messages')
        .select('*, sender:users!sender_id(name)')
        .eq('contract_id', contractId)
        .order('created_at', { ascending: true });

      if (active) {
        setMessages(messagesData || []);
        setMessagesLoading(false);
      }
    };

    fetchContractData();

    // Subscribe to messages
    const channel = supabase.channel(`messages:${contractId}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages', 
        filter: `contract_id=eq.${contractId}` 
      }, (payload) => {
        const row = payload.new as { id?: string };
        setMessages((prev) => {
          if (row.id && prev.some((m) => m.id === row.id)) return prev;
          return [...prev, payload.new];
        });
        scrollToBottom();
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [contractId, router, supabase]);

  useEffect(() => {
    if (!messagesLoading) scrollToBottom();
  }, [messages, messagesLoading]);

  const handleSendMessage = async () => {
    const trimmed = newMessage.trim();
    if (!trimmed) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setNewMessage("");

    const { error } = await supabase
      .from('messages')
      .insert({
        contract_id: contractId,
        sender_id: user.id,
        content: trimmed
      });

    if (error) {
      console.error("Failed to send message", error);
      setNewMessage(trimmed);
      return;
    }

    scrollToBottom();
  };

  const handleDepositInitiation = async (milestoneId: string, amount: number) => {
    setLoadingIntent(milestoneId);
    setIntentError("");
    setDepositingMilestoneId(milestoneId);
    try {
      const res = await fetch("/api/stripe/create-payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractId: contractId,
          milestoneId: milestoneId,
          amount: amount,
        })
      });
      const data = await res.json();
      
      if (res.ok && data.clientSecret) {
        setClientSecret(data.clientSecret);
      } else {
        setIntentError(data.error || "Failed to negotiate secure escrow session");
        setDepositingMilestoneId(null);
      }
    } catch(e: any) {
      console.error("Stripe Deposit Network Error:", e);
      setIntentError(e.message || "Network exception captured");
      setDepositingMilestoneId(null);
    }
    setLoadingIntent(null);
  };

  const handleRelease = async (milestoneId: string) => {
    console.log('handleRelease called', { escrowTransactions });
    setReleasingId(milestoneId);
    setReleaseError("");

    if (!escrowTransactions || escrowTransactions.length === 0) {
       setReleaseError('No escrow transaction found. Please contact support.');
       setReleasingId(null);
       return;
    }

    try {
      const escrowTx = escrowTransactions.find(t => t.status === 'held' && t.milestone_id === milestoneId);

      if (!escrowTx) {
         setReleaseError("No held escrow transaction found.");
         setReleasingId(null);
         return;
      }

      const response = await fetch('/api/stripe/release-funds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          escrowTransactionId: escrowTx.id 
        })
      });

      const result = await response.json();
      console.log('release result:', result);

      if (!response.ok) {
        setReleaseError(result.error || 'Release failed');
        setReleasingId(null);
        return;
      }

      // UPDATE milestone status to completed locally and in DB
      const { error: milestoneError } = await supabase
        .from('milestones')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('id', milestoneId);

      if (!milestoneError) {
        setMilestones((prev) => 
          prev.map((m) => m.id === milestoneId ? { ...m, status: "completed" } : m)
        );

        // Check if all milestones are now completed
        const updatedMilestones = milestones.map((m) => m.id === milestoneId ? { ...m, status: "completed" } : m);
        const allCompleted = updatedMilestones.every(m => m.status === 'completed');
        
        if (allCompleted) {
           await supabase.from('contracts').update({ status: 'completed' }).eq('id', contractId);
           setContract({...contract, status: 'completed'});
        }

        // Re-fetch data to reflect any server side triggers/events perfectly
        const { data: newMilestones } = await supabase.from('milestones').select('*').eq('contract_id', contractId).order('amount', { ascending: true });
        const resEscrow = await fetch(`/api/escrow/${contractId}`);
        if (newMilestones) setMilestones(newMilestones);
        if (resEscrow.ok) {
          const newEscrow = await resEscrow.json();
          setEscrowTransactions(newEscrow);
        }

        const { data: { session } } = await supabase.auth.getSession();
        const walletRes = await fetch('/api/escrow/wallet', {
          headers: { Authorization: `Bearer ${session?.access_token}` }
        });
        if (walletRes.ok) {
          const walletData = await walletRes.json();
          setWalletHeld(walletData.totalHeld || 0);
        }
        
        setToastMessage("Funds released successfully!");
        setTimeout(() => setToastMessage(""), 3000);
      }
    } catch(e) {
       setReleaseError("Network error captured");
    }

    setReleasingId(null);
  };

  if (loading) {
    return (
      <div className="w-full flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-[#00d4aa] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.split(" ");
    return parts.length > 1 ? (parts[0][0] + parts[parts.length-1][0]).toUpperCase() : name.substring(0,2).toUpperCase();
  };

  const getPublicUrl = (path: string) => {
    if (!path) return "";
    const { data } = supabase.storage.from('deliverables').getPublicUrl(path);
    return data.publicUrl;
  };

  const hasHeldEscrow = escrowTransactions?.some(tx => tx.status === 'held') || false;
  const hasReleasedEscrow = escrowTransactions?.some(tx => tx.status === 'released') || false;
  const heldAmount = escrowTransactions?.filter(tx => tx.status === 'held').reduce((sum, tx) => sum + Number(tx.amount), 0) || 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" as const }}
      className="w-full flex flex-col pb-10"
    >
      {/* Back Link */}
      <Link href="/client/contracts" className="inline-flex items-center gap-1.5 text-[#8b949e] hover:text-white transition-colors text-[13px] font-medium mb-6 group w-fit">
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        My Contracts
      </Link>

      {/* Header */}
      <div className="flex flex-col mb-8 gap-3">
        <h1 className="text-white text-[28px] font-[700] tracking-tight leading-tight">{contract.title}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={contract.status === 'pending_accept' ? 'Pending' : contract.status === 'in_review' ? 'In Review' : contract.status === 'completed' ? 'Completed' : 'Active'} />
          <span className="text-[#8b949e] text-sm font-medium">with {freelancer?.name || freelancer?.email}</span>
          <span className="w-1 h-1 rounded-full bg-[#30363d]" />
          <span className="text-[#4a5568] text-sm font-medium">Created {new Date(contract.created_at).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Main Two Columns */}
      <div className="flex flex-col lg:flex-row gap-8">
        
        {/* LEFT COLUMN (65%) */}
        <div className="w-full lg:w-[65%] flex flex-col gap-8">
          
          {/* Milestones Sections */}
          <section>
            <h2 className="text-[#8b949e] text-[12px] font-bold tracking-[0.1em] uppercase font-label mb-4">Contract Milestones</h2>
            {milestonesError && (
              <p className="text-red-400 text-sm mb-4">
                Milestone error: {milestonesError.message}
              </p>
            )}
            
            <div className="flex flex-col gap-3">
              {milestones.map((milestone) => {
                const milestoneHeld = escrowTransactions?.find(tx => tx.milestone_id === milestone.id && tx.status === 'held');
                const milestoneReleased = escrowTransactions?.find(tx => tx.milestone_id === milestone.id && tx.status === 'released');
                const isDepositing = depositingMilestoneId === milestone.id;

                return (
                <div key={milestone.id} className={`bg-[#161b22] border border-[#30363d] rounded-[8px] p-5 border-l-2 ${!milestoneHeld && !milestoneReleased ? 'unfunded-milestone' : ''}
                  ${milestone.status === 'completed' ? 'border-l-[#10b981] opacity-70' : 
                    milestone.status === 'submitted' ? 'border-l-[#00d4aa]' : 
                      milestone.status === 'active' ? 'border-l-[#f0b429] opacity-90' : 'border-l-[#30363d] opacity-60'}
                `}>
                  <div className="flex justify-between items-start mb-3 gap-4">
                    <div className="flex items-center gap-3">
                      <h3 className="text-white text-[15px] font-[500]">{milestone.title}</h3>
                      
                      {milestone.status === 'completed' && <span className="bg-[#0f2620] text-[#10b981] border border-[#10b981]/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[4px]">Released</span>}
                      {milestone.status === 'submitted' && <span className="bg-[#0f2620] text-[#00d4aa] border border-[#00d4aa]/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[4px]">Submitted</span>}
                      {milestone.status === 'active' && <span className="bg-[#2d1f00] text-[#f0b429] border border-[#f0b429]/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[4px]">Active</span>}
                      {milestone.status === 'pending' && <span className="bg-[#161b22] text-[#8b949e] border border-[#30363d] text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[4px]">Pending</span>}
                    </div>
                    <span className="text-[#00d4aa] text-[16px] font-[600] shrink-0">
                      {formatINR(Number(milestone.amount))}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-4">
                    <Calendar size={14} className="text-[#4a5568]" />
                    <span className="text-[#4a5568] text-[12px] font-semibold tracking-wide">Due {milestone.due_date ? new Date(milestone.due_date).toLocaleDateString() : "TBD"}</span>
                  </div>

                  {milestone.status === 'completed' && (
                    <div className="flex items-center gap-2 text-[#10b981] pt-2">
                       <CheckCircle size={16} />
                       <span className="text-[13px] font-medium font-label">Released on {new Date(milestone.updated_at || milestone.created_at).toLocaleDateString()}</span>
                    </div>
                  )}

                  {milestone.status === 'submitted' && (
                    <div className="flex flex-col gap-4 mt-2 mb-2 p-4 bg-[#0d1117] border border-[#30363d] rounded-[6px]">
                      <div className="text-[#00d4aa] text-[12px] font-[700] tracking-[0.1em] uppercase font-label">Work Submitted</div>
                      {milestone.deliverable_description && (
                         <div className="text-white text-[14px] leading-relaxed break-words whitespace-pre-wrap">
                           {milestone.deliverable_description}
                         </div>
                      )}
                      
                      {milestone.deliverable_url && (
                        <a href={getPublicUrl(milestone.deliverable_url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-[#161b22] border border-[#30363d] rounded-[4px] px-3 py-2 hover:bg-[#10141a] transition-colors cursor-pointer w-fit">
                          <Paperclip size={14} className="text-[#8b949e]" />
                          <span className="text-[#8b949e] text-[13px] font-medium">Download Deliverable</span>
                        </a>
                      )}

                      {milestoneHeld ? (
                        <div className="flex flex-col gap-2 mt-2">
                          <button 
                            disabled={releasingId === milestone.id}
                            onClick={() => handleRelease(milestone.id)}
                            className="w-full bg-[#00d4aa] text-[#0d1117] font-[700] rounded-[4px] h-[40px] text-[14px] hover:brightness-110 active:scale-95 transition-all disabled:opacity-50"
                          >
                            {releasingId === milestone.id
                              ? "Processing..."
                              : `Approve & Release ${formatINR(Number(milestone.amount))}`}
                          </button>
                          <button 
                            onClick={() => {
                               setToastMessage("Dispute feature coming soon");
                               setTimeout(() => setToastMessage(""), 3000);
                            }}
                            className="w-full bg-transparent border-2 border-[#ef4444] text-[#ef4444] font-[600] rounded-[4px] h-[40px] text-[14px] hover:bg-[#ef4444]/10 active:scale-95 transition-all"
                          >
                            Raise Dispute
                          </button>
                        </div>
                      ) : null}
                      {releasingId === milestone.id && releaseError && (
                          <div className="text-red-500 text-xs font-semibold mt-1">{releaseError}</div>
                      )}
                    </div>
                  )}

                  {milestone.status === 'active' && (
                    <div className="flex items-center gap-1.5 text-[#4a5568]">
                      <Info size={14} />
                      <span className="text-[13px] font-medium">Waiting for freelancer submission</span>
                    </div>
                  )}
                  {milestone.status === 'pending' && (
                    <div className="flex items-center gap-1.5 text-[#4a5568]">
                      <Lock size={14} />
                      <span className="text-[13px] font-medium">Locked until previous milestone completes</span>
                    </div>
                  )}

                  {!milestoneHeld && (milestone.status === 'active' || milestone.status === 'pending' || milestone.status === 'submitted') && (
                     <InlineDepositForm 
                       contractId={contractId} 
                       milestone={milestone} 
                       onSuccess={() => window.location.reload()} 
                     />
                  )}

                  {milestoneHeld && (milestone.status === 'active' || milestone.status === 'pending') && (
                     <div className="mt-4 border-t border-[#30363d] pt-4 block">
                       <span className="bg-[#0f2620] border border-[#00d4aa]/30 text-[#00d4aa] font-[700] text-[11px] tracking-wider uppercase font-label px-3 py-1.5 rounded-[4px] inline-flex items-center gap-1.5">
                          <Shield size={14} className="text-[#00d4aa]" />
                          LOCKED {formatINR(Number(milestone.amount))}
                       </span>
                     </div>
                  )}
                </div>
              )})}
            </div>
          </section>

          {/* Messages Section */}
          <section>
            <h2 className="text-[#8b949e] text-[12px] font-bold tracking-[0.1em] uppercase font-label mb-4">Messages</h2>
            
            <div className="flex flex-col rounded-[8px] overflow-hidden border border-[#30363d]">
              {/* Chat Scroll Container */}
              <div className="h-[320px] overflow-y-scroll bg-[#0d1117] p-4 flex flex-col gap-3">
                {messagesLoading ? (
                  <div className="flex flex-1 items-center justify-center">
                    <div className="w-8 h-8 border-2 border-[#00d4aa] border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 text-[#4a5568] text-[14px]">
                    <MessageCircle size={40} strokeWidth={1.25} className="opacity-80" />
                    <span>No messages yet. Start the conversation.</span>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.sender_id === currentUser?.id;
                    const senderLabel = isMe
                      ? "You"
                      : (msg.sender?.name || freelancer?.name || freelancer?.email || "Freelancer");
                    return (
                      <div key={msg.id} className={`flex gap-3 max-w-[90%] ${isMe ? "self-end" : ""}`}>
                        {!isMe && (
                          <div className="w-9 h-9 rounded-full bg-[#0f2620] text-[#00d4aa] flex items-center justify-center font-bold text-[13px] shrink-0 mt-5">
                            {getInitials(msg.sender?.name || freelancer?.name || freelancer?.email || "F")}
                          </div>
                        )}
                        <div className={`flex flex-col gap-1 min-w-0 ${isMe ? "items-end" : "items-start"}`}>
                          <span className="text-[#4a5568] text-[11px] font-medium font-label px-0.5">{senderLabel}</span>
                          <div
                            className={`py-3 px-4 text-white text-[14px] leading-relaxed ${
                              isMe
                                ? "bg-[#0f2620] border border-[#00d4aa20] rounded-[8px_0_8px_8px]"
                                : "bg-[#161b22] border border-[#30363d] rounded-[0_8px_8px_8px]"
                            }`}
                          >
                            {msg.content}
                          </div>
                          <span className="text-[#4a5568] text-[11px] font-medium font-label">
                            {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Bar */}
              <div className="bg-[#161b22] border-t border-[#30363d] py-3 px-4 flex flex-row items-center gap-2">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  className="flex-1 min-w-0 bg-[#0d1117] border border-[#30363d] rounded-[4px] h-[40px] px-3 text-white text-[14px] placeholder:text-[#4a5568] focus:outline-none focus:border-[#00d4aa] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => handleSendMessage()}
                  className="bg-[#00d4aa] text-[#0d1117] rounded-[4px] px-4 py-2 font-semibold text-[14px] shrink-0 hover:shadow-[0_0_12px_rgba(0,212,170,0.25)] transition-shadow"
                >
                  Send
                </button>
              </div>

            </div>
          </section>

        </div>

        {/* RIGHT COLUMN (35%) */}
        <div className="w-full lg:w-[35%] flex flex-col gap-4">
          
          {/* Escrow Status Card */}
          <div className="bg-[#161b22] border border-[#30363d] rounded-[12px] p-6 lg:p-8">
            <h3 className="text-[#00d4aa] text-[11px] font-bold tracking-[0.1em] uppercase font-label mb-2">ESCROW WALLET</h3>
            {escrowError && (
              <p className="text-red-400 text-sm mb-4">
                Escrow error: {escrowError.message}
              </p>
            )}
            <div className="flex flex-col gap-6 mt-4">
               <div>
                  <div className="flex flex-col gap-0.5">
                     <span className="text-[#8b949e] text-[12px] font-bold tracking-widest uppercase font-label">Total Held</span>
                     <span className="text-[#4a5568] text-[11px] font-label">Across all contracts</span>
                  </div>
                  <div className="text-white text-[32px] font-[700] tracking-tight mt-1">{formatINR(walletHeld)}</div>
               </div>
               <div>
                  <div className="flex flex-col gap-0.5">
                     <span className="text-[#8b949e] text-[12px] font-bold tracking-widest uppercase font-label">Released This Contract</span>
                     <span className="text-[#4a5568] text-[11px] font-label">This contract only</span>
                  </div>
                  <div className="text-[#10b981] text-[24px] font-[700] tracking-tight mt-1">{formatINR(escrowTransactions?.filter(tx => tx.status === 'released').reduce((sum, tx) => sum + Number(tx.amount), 0) || 0)}</div>
               </div>
               {milestones.some(m => !escrowTransactions?.some(tx => tx.milestone_id === m.id)) ? (
                  <button onClick={() => { document.querySelector('.unfunded-milestone')?.scrollIntoView({behavior: 'smooth'}) }} className="w-full bg-[#00d4aa] text-[#0d1117] font-[700] rounded-[4px] h-[40px] text-[14px] hover:brightness-110 active:scale-95 transition-all mt-2">Fund Next Milestone →</button>
               ) : (
                  <div className="inline-flex items-center gap-1.5 bg-[#0f2620] border border-[#00d4aa]/30 px-3 py-1.5 rounded-[4px] w-fit mt-2">
                    <Shield size={14} className="text-[#00d4aa]" />
                    <span className="text-[#00d4aa] font-[700] text-[11px] tracking-wider uppercase font-label">FUNDS LOCKED</span>
                  </div>
               )}
            </div>
          </div>

          {/* Contract Details Card */}
          <div className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-5">
            <h3 className="text-[#8b949e] text-[11px] font-bold tracking-[0.1em] uppercase font-label mb-5">Contract Details</h3>
            
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <span className="text-[#4a5568] text-[13px] font-medium">Contract ID</span>
                <span className="text-white text-[13px] font-semibold tracking-wider">#{contract.id.substring(0,8)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#4a5568] text-[13px] font-medium">Created</span>
                <span className="text-white text-[13px] font-medium">{new Date(contract.created_at).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#4a5568] text-[13px] font-medium">Total Value</span>
                <span className="text-white text-[13px] font-medium">
                  {formatINR(Number(contract.amount))}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#4a5568] text-[13px] font-medium">Status</span>
                <StatusBadge status={contract.status === 'pending_accept' ? 'Pending' : contract.status === 'in_review' ? 'In Review' : contract.status === 'completed' ? 'Completed' : 'Active'} className="px-2 py-0.5 text-[10px]" />
              </div>
            </div>
          </div>

        </div>
      </div>
      
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5">
           <div className="bg-[#0f2620] border border-[#00d4aa] text-[#00d4aa] px-6 py-3 rounded-[6px] shadow-lg font-bold text-[14px]">
             {toastMessage}
           </div>
        </div>
      )}
    </motion.div>
  );
}

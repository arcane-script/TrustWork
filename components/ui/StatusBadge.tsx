export type Status = "Active" | "In Review" | "Completed" | "Disputed" | "Pending";

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

export function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  let styleClasses = "";

  switch (status) {
    case "Active":
      styleClasses = "bg-[#0f2620] text-[#00d4aa] border-[#00d4aa]/30";
      break;
    case "In Review":
      styleClasses = "bg-[#2d1f00] text-[#f0b429] border-[#f0b429]/30";
      break;
    case "Completed":
      styleClasses = "bg-[#161b22] text-[#8b949e] border-[#30363d]";
      break;
    case "Disputed":
      styleClasses = "bg-[#2d0f0f] text-[#f87171] border-[#f87171]/30";
      break;
    case "Pending":
      styleClasses = "bg-[#161b22] text-[#4a5568] border-[#30363d]";
      break;
  }

  return (
    <span
      className={`inline-flex items-center justify-center px-3 py-1 text-[11px] font-bold uppercase tracking-wider border rounded-[4px] ${styleClasses} ${className}`}
    >
      {status}
    </span>
  );
}

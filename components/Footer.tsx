"use client";

export default function Footer() {
  return (
    <footer className="w-full px-8 py-12 flex flex-col gap-6 items-start md:items-center bg-[#0a0e14] border-t border-[#3b4a44]/15">
      <div className="text-sm font-bold text-secondary font-headline">TRUSTWORK</div>
      <div className="flex flex-wrap gap-6 justify-center">
        <a className="font-label text-xs uppercase tracking-widest text-slate-500 hover:text-primary transition-all" href="#">Security</a>
        <a className="font-label text-xs uppercase tracking-widest text-slate-500 hover:text-primary transition-all" href="#">Terms</a>
        <a className="font-label text-xs uppercase tracking-widest text-slate-500 hover:text-primary transition-all" href="#">API</a>
        <a className="font-label text-xs uppercase tracking-widest text-slate-500 hover:text-primary transition-all" href="#">Status</a>
      </div>
      <div className="font-label text-[10px] uppercase tracking-widest text-slate-600 mt-4 text-center">
        &copy; {new Date().getFullYear()} TRUSTWORK. SOVEREIGN LEDGER PRECISION.
      </div>
    </footer>
  );
}

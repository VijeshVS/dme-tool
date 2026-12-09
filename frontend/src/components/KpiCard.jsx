export default function KpiCard({ label, value, sub, badge }) {
  return (
    <div className="rounded-2xl border border-line bg-panel px-4 py-3.5">
      <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="font-mono text-[22px] font-bold leading-none text-slate-50">{value}</span>
        {badge}
      </div>
      {sub ? <div className="mt-1.5 text-xs leading-snug text-slate-400">{sub}</div> : null}
    </div>
  )
}

export const verdictStyle = (verdict = '') =>
  verdict.startsWith('PASS')
    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
    : verdict.startsWith('MARGINAL')
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
      : verdict.startsWith('FAIL')
        ? 'bg-red-500/15 text-red-300 border-red-500/40'
        : 'bg-slate-500/15 text-slate-300 border-slate-500/40'

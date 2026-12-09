import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'

const axisTick = { fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }
const tooltipStyle = {
  backgroundColor: '#161e29', border: '1px solid #232d3b', borderRadius: 10,
  color: '#e2e8f0', fontSize: 12,
}

function ChartCard({ title, children, height = 220 }) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-200">{title}</h3>
      <div style={{ height }}>{children}</div>
    </div>
  )
}

export function StressChart({ profiles }) {
  if (!profiles) return null
  const data = profiles.z.map((z, i) => ({
    z: +z.toFixed(2),
    peak: profiles.vm_max_Pa[i] / 1e6,
    mean: profiles.vm_mean_Pa[i] / 1e6,
  }))
  return (
    <ChartCard title="Von Mises stress along shaft">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="#232d3b" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="z" tick={axisTick} stroke="#334155" label={{ value: 'z (m)', position: 'insideBottomRight', fill: '#64748b', fontSize: 11 }} />
          <YAxis tick={axisTick} stroke="#334155" width={52} tickFormatter={(v) => v.toFixed(1)} label={{ value: 'MPa', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [`${v.toFixed(2)} MPa`, n === 'peak' ? 'Peak in slice' : 'Mean']} labelFormatter={(l) => `z = ${l} m`} />
          <Legend formatter={(v) => (v === 'peak' ? 'Peak' : 'Mean')} wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
          <Area type="monotone" dataKey="peak" stroke="#f5a524" strokeWidth={2} fill="#f5a524" fillOpacity={0.18} />
          <Line type="monotone" dataKey="mean" stroke="#22d3ee" strokeWidth={1.5} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function DisplacementChart({ profiles }) {
  if (!profiles) return null
  const data = profiles.z.map((z, i) => ({
    z: +z.toFixed(2),
    disp: profiles.disp_max_m[i] * 1000,
  }))
  return (
    <ChartCard title="Max displacement along shaft">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="#232d3b" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="z" tick={axisTick} stroke="#334155" label={{ value: 'z (m)', position: 'insideBottomRight', fill: '#64748b', fontSize: 11 }} />
          <YAxis tick={axisTick} stroke="#334155" width={52} tickFormatter={(v) => v.toFixed(2)} label={{ value: 'mm', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v.toFixed(3)} mm`, 'Displacement']} labelFormatter={(l) => `z = ${l} m`} />
          <Area type="monotone" dataKey="disp" stroke="#22d3ee" strokeWidth={2} fill="#22d3ee" fillOpacity={0.16} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function HistogramChart({ histogram }) {
  if (!histogram) return null
  const { edges_Pa: edges, counts } = histogram
  const data = counts.map((c, i) => ({
    label: `${(edges[i] / 1e6).toFixed(1)}`,
    count: c,
  }))
  return (
    <ChartCard title="Stress distribution (nodes per MPa bin)">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="#232d3b" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={axisTick} stroke="#334155" label={{ value: 'von Mises (MPa)', position: 'insideBottomRight', fill: '#64748b', fontSize: 11 }} />
          <YAxis tick={axisTick} stroke="#334155" width={44} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'nodes']} labelFormatter={(l) => `${l} MPa bin`} cursor={{ fill: '#ffffff10' }} />
          <Bar dataKey="count" fill="#f5a524" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

import { MESH_SIZES, PRESETS } from '../presets.js'

function SectionTitle({ children }) {
  return <h2 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">{children}</h2>
}

export function SliderField({ label, value, onChange, min, max, step, format, unit, disabled }) {
  const num = (e) => {
    const v = parseFloat(e.target.value)
    if (!Number.isNaN(v)) onChange(v)
  }
  return (
    <div className={disabled ? 'opacity-40' : ''}>
      <div className="mb-1 flex items-center justify-between">
        <label className="text-[13px] font-medium text-slate-300">{label}</label>
        <div className="flex items-center gap-1">
          <input
            type="number" value={value} step={step} min={min} max={max} disabled={disabled}
            onChange={num}
            style={{ width: `${Math.max(7, String(value).length + 2)}ch` }}
            className="rounded-md border border-line bg-panel2 px-1.5 py-1 text-right font-mono text-[13px] text-slate-100 outline-none focus:border-accent"
          />
          <span className="w-6 text-xs text-slate-500">{unit}</span>
        </div>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full" />
      {format ? <div className="mt-0.5 text-right font-mono text-[11px] text-slate-500">{format(value)}</div> : null}
    </div>
  )
}

const LOAD_DEFS = [
  { key: 'axial', label: 'Axial load', unit: 'N', min: -300000, max: 300000, step: 1000, hint: 'Tension + / Compression −' },
  { key: 'bending', label: 'Bending load', unit: 'N', min: 0, max: 20000, step: 100, hint: 'Transverse force at free end' },
  { key: 'torsion', label: 'Torsion', unit: 'Nm', min: -3000, max: 3000, step: 10, hint: 'Twisting torque' },
]

export default function ControlPanel({ params, setParams, materials, activePreset, onPreset, disabled, showPresets = true }) {
  const set = (patch) => setParams((p) => ({ ...p, ...patch }))
  const setLoad = (key, patch) =>
    setParams((p) => ({ ...p, loads: { ...p.loads, [key]: { ...p.loads[key], ...patch } } }))

  const material = materials[params.materialName]
  const onMaterial = (name) => {
    const m = materials[name]
    setParams((p) => ({
      ...p,
      materialName: name,
      ...(m ? { E: m.E, nu: m.nu, yieldStrength: m.yield_strength } : {}),
    }))
  }

  return (
    <div className="space-y-6">
      {/* Presets */}
      {showPresets ? (
      <section>
        <SectionTitle>Ready-made scenarios</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              disabled={disabled}
              onClick={() => onPreset(preset)}
              className={`rounded-xl border px-3 py-2.5 text-left transition ${
                activePreset === preset.id
                  ? 'border-accent bg-accent/10'
                  : 'border-line bg-panel2 hover:border-slate-500'
              }`}
            >
              <div className={`text-[13px] font-semibold ${activePreset === preset.id ? 'text-accent' : 'text-slate-100'}`}>
                {preset.name}
              </div>
              <div className="mt-0.5 text-[11px] leading-tight text-slate-500">{preset.desc}</div>
            </button>
          ))}
        </div>
      </section>
      ) : null}

      {/* Geometry */}
      <section>
        <SectionTitle>Geometry</SectionTitle>
        <div className="space-y-4">
          <SliderField label="Shaft length" unit="m" min={0.3} max={3} step={0.05}
            value={params.length} onChange={(v) => set({ length: v })} disabled={disabled} />
          <SliderField label="Shaft radius" unit="m" min={0.02} max={0.15} step={0.005}
            value={params.radius} onChange={(v) => set({ radius: v })} disabled={disabled}
            format={(v) => `Ø ${(v * 2000).toFixed(0)} mm`} />
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-slate-300">Mesh resolution</label>
            <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-line">
              {MESH_SIZES.map((m) => (
                <button
                  key={m.label}
                  disabled={disabled}
                  onClick={() => set({ elementSize: m.value })}
                  className={`px-2 py-2 text-center transition ${
                    params.elementSize === m.value ? 'bg-accent font-semibold text-black' : 'bg-panel2 text-slate-300 hover:bg-slate-700/60'
                  }`}
                >
                  <div className="text-[12px] leading-tight">{m.label}</div>
                  <div className={`text-[10px] leading-tight ${params.elementSize === m.value ? 'text-black/70' : 'text-slate-500'}`}>{m.note}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Material */}
      <section>
        <SectionTitle>Material</SectionTitle>
        <select
          value={params.materialName}
          disabled={disabled}
          onChange={(e) => onMaterial(e.target.value)}
          className="w-full rounded-lg border border-line bg-panel2 px-2.5 py-2 text-sm text-slate-100 outline-none focus:border-accent"
        >
          {Object.keys(materials).map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
          <option value="Custom">Custom (edit E / ν below)</option>
        </select>
        {material ? (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-slate-400">
            <span>E = {(material.E / 1e9).toFixed(0)} GPa</span>
            <span>ν = {material.nu}</span>
            <span className="text-amber-300">Yield = {(material.yield_strength / 1e6).toFixed(0)} MPa</span>
          </div>
        ) : null}
        <div className="mt-3 space-y-4">
          <SliderField label="Young's modulus E" unit="Pa" min={50e9} max={250e9} step={5e9}
            value={params.E} onChange={(v) => set({ E: v })} disabled={disabled}
            format={(v) => `${(v / 1e9).toFixed(0)} GPa`} />
          <SliderField label="Poisson's ratio ν" unit="" min={0.1} max={0.45} step={0.01}
            value={params.nu} onChange={(v) => set({ nu: v })} disabled={disabled} />
        </div>
      </section>

      {/* Loads */}
      <section>
        <SectionTitle>Loads — enable at least one</SectionTitle>
        <div className="space-y-2.5">
          {LOAD_DEFS.map(({ key, label, unit, min, max, step, hint }) => {
            const load = params.loads[key]
            return (
              <div key={key} className={`rounded-xl border p-3 transition ${load.on ? 'border-accent/60 bg-panel2' : 'border-line bg-panel'}`}>
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-[13px] font-semibold text-slate-100">{label}</span>
                  <span className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${load.on ? 'bg-accent' : 'bg-slate-600'}`}>
                    <input type="checkbox" className="sr-only" checked={load.on} disabled={disabled}
                      onChange={(e) => setLoad(key, { on: e.target.checked })} />
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${load.on ? 'translate-x-[18px]' : 'translate-x-[2px]'}`} />
                  </span>
                </label>
                {load.on ? (
                  <div className="mt-3">
                    <SliderField label="" unit={unit} min={min} max={max} step={step}
                      value={load.value} onChange={(v) => setLoad(key, { value: v })} disabled={disabled}
                      format={(v) => (unit === 'N' ? `${(v / 1000).toFixed(1)} kN` : `${v.toFixed(0)} Nm`)} />
                    <div className="mt-1 text-[11px] text-slate-500">{hint}</div>
                    {key === 'bending' ? (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="mb-1 block text-[11px] text-slate-400">Load X position (m)</span>
                          <input type="number" step="0.005" value={params.bendingX} disabled={disabled}
                            onChange={(e) => set({ bendingX: parseFloat(e.target.value) || 0 })}
                            className="w-full rounded-md border border-line bg-ink px-2 py-1.5 font-mono text-[13px] text-slate-100 outline-none focus:border-accent" />
                        </label>
                        <label className="block">
                          <span className="mb-1 block text-[11px] text-slate-400">Load Y position (m)</span>
                          <input type="number" step="0.005" value={params.bendingY} disabled={disabled}
                            onChange={(e) => set({ bendingY: parseFloat(e.target.value) || 0 })}
                            className="w-full rounded-md border border-line bg-ink px-2 py-1.5 font-mono text-[13px] text-slate-100 outline-none focus:border-accent" />
                        </label>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

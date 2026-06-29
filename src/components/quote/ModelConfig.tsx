import { Label } from '@/components/ui/label'

export interface ModelOptions {
  color: string
  infillPercent: number
  layerHeight: number
}

interface ModelConfigProps {
  value: ModelOptions
  onChange: (options: ModelOptions) => void
}

const PLA_COLORS = [
  { name: 'White', hex: '#f4f4f5' },
  { name: 'Black', hex: '#18181b' },
  { name: 'Grey', hex: '#71717a' },
  { name: 'Red', hex: '#ef4444' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Purple', hex: '#8b5cf6' },
]

const INFILL_OPTIONS = [
  { label: '15% — Lightweight', value: 15 },
  { label: '20% — Standard', value: 20 },
  { label: '30% — Strong', value: 30 },
]

const LAYER_OPTIONS = [
  { label: '0.2mm — Standard', value: 0.2 },
  { label: '0.1mm — Fine', value: 0.1 },
]

export function ModelConfig({ value, onChange }: ModelConfigProps) {
  return (
    <div className="space-y-6 p-6 rounded-xl border border-zinc-800 bg-zinc-900/50">
      <div>
        <Label className="text-zinc-300 text-sm font-medium mb-3 block">PLA Color</Label>
        <div className="flex flex-wrap gap-2">
          {PLA_COLORS.map(({ name, hex }) => (
            <button
              key={name}
              title={name}
              onClick={() => onChange({ ...value, color: name })}
              className={`w-8 h-8 rounded-full border-2 transition-all ${
                value.color === name ? 'border-brand-500 scale-110' : 'border-zinc-700 hover:border-zinc-500'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
        <p className="text-zinc-500 text-xs mt-2">Selected: {value.color}</p>
      </div>
      <div>
        <Label className="text-zinc-300 text-sm font-medium mb-3 block">Infill Density</Label>
        <div className="space-y-2">
          {INFILL_OPTIONS.map(({ label, value: v }) => (
            <label key={v} className="flex items-center gap-3 cursor-pointer group">
              <input type="radio" name="infill" value={v} checked={value.infillPercent === v} onChange={() => onChange({ ...value, infillPercent: v })} className="accent-brand-500" />
              <span className="text-sm text-zinc-300 group-hover:text-zinc-100 transition-colors">{label}</span>
            </label>
          ))}
        </div>
      </div>
      <div>
        <Label className="text-zinc-300 text-sm font-medium mb-3 block">Layer Height</Label>
        <div className="space-y-2">
          {LAYER_OPTIONS.map(({ label, value: v }) => (
            <label key={v} className="flex items-center gap-3 cursor-pointer group">
              <input type="radio" name="layer" value={v} checked={value.layerHeight === v} onChange={() => onChange({ ...value, layerHeight: v })} className="accent-brand-500" />
              <span className="text-sm text-zinc-300 group-hover:text-zinc-100 transition-colors">{label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}

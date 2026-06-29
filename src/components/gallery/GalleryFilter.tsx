import type { GalleryCategory } from '@/data/gallery-items'

type FilterValue = GalleryCategory | 'all'

interface GalleryFilterProps {
  value: FilterValue
  onChange: (value: FilterValue) => void
}

const FILTERS: { label: string; value: FilterValue }[] = [
  { label: 'All', value: 'all' },
  { label: 'Functional', value: 'functional' },
  { label: 'Decorative', value: 'decorative' },
  { label: 'Miniature', value: 'miniature' },
  { label: 'Other', value: 'other' },
]

export function GalleryFilter({ value, onChange }: GalleryFilterProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map(f => (
        <button key={f.value} onClick={() => onChange(f.value)}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            value === f.value ? 'bg-brand-600 text-white' : 'bg-zinc-900 border border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  )
}

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, AlertCircle, Loader2 } from 'lucide-react'
import { parseModelFile, type ParsedModel } from '@/lib/stl-parser'

interface FileDropzoneProps {
  onFileParsed: (model: ParsedModel, file: File) => void
}

const ACCEPTED_TYPES = { 'model/stl': ['.stl'], 'model/obj': ['.obj'], 'model/3mf': ['.3mf'] }
const MAX_SIZE_BYTES = 50 * 1024 * 1024

export function FileDropzone({ onFileParsed }: FileDropzoneProps) {
  const [status, setStatus] = useState<'idle' | 'parsing' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const isParsing = status === 'parsing'

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return
    setStatus('parsing')
    setErrorMessage('')
    try {
      const model = await parseModelFile(file)
      onFileParsed(model, file)
    } catch (err) {
      setStatus('error')
      setErrorMessage((err as Error).message)
    }
  }, [onFileParsed])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxFiles: 1,
    maxSize: MAX_SIZE_BYTES,
    disabled: isParsing,
  })

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        {...getRootProps()}
        className={`relative min-h-[240px] rounded-2xl border-2 border-dashed text-center transition-all duration-200 ${
          isParsing
            ? 'border-brand-500 bg-brand-900/20 pointer-events-none opacity-60'
            : 'cursor-pointer ' + (isDragActive ? 'border-brand-500 bg-brand-900/20' : 'border-zinc-700 bg-zinc-900/50 hover:border-zinc-500 hover:bg-zinc-900')
        }`}
      >
        <input {...getInputProps()} />
        <AnimatePresence>
          {isParsing ? (
            <motion.div key="parsing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-12 h-12 text-brand-500 animate-spin" />
              <p className="text-zinc-300 font-medium">Analysing your model…</p>
            </motion.div>
          ) : (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center gap-4">
              <Upload className={`w-12 h-12 ${isDragActive ? 'text-brand-500' : 'text-zinc-500'}`} />
              <div>
                <p className="text-zinc-200 font-semibold text-lg mb-1">
                  {isDragActive ? 'Drop your file here' : 'Drag & drop your 3D file'}
                </p>
                <p className="text-zinc-500 text-sm">or click to browse</p>
              </div>
              <div className="flex gap-2 mt-2">
                {['.stl', '.obj', '.3mf'].map(ext => (
                  <span key={ext} className="px-2 py-1 rounded text-xs font-mono bg-zinc-800 text-zinc-400 border border-zinc-700">{ext}</span>
                ))}
              </div>
              <p className="text-zinc-600 text-xs">Max file size: 50 MB</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {status === 'error' && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 flex items-start gap-3 p-4 rounded-lg bg-red-950/40 border border-red-800/60 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

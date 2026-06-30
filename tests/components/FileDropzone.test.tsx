import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FileDropzone } from '@/components/quote/FileDropzone'

vi.mock('@/lib/stl-parser', () => ({
  parseModelFile: vi.fn(),
}))

describe('FileDropzone', () => {
  it('renders the upload area', () => {
    render(<FileDropzone onFileParsed={vi.fn()} />)
    expect(screen.getByText(/drag & drop your 3d file/i)).toBeDefined()
  })
})

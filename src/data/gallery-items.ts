export type GalleryCategory = 'functional' | 'decorative' | 'miniature' | 'other'

export interface GalleryItem {
  id: string
  name: string
  description: string
  imageUrl: string
  material: string
  category: GalleryCategory
  shopeeUrl?: string
  carousellUrl?: string
}

export const galleryItems: GalleryItem[] = []

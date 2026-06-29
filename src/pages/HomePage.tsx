import { HeroSection } from '@/components/sections/HeroSection'
import { MarketplaceBadges } from '@/components/sections/MarketplaceBadges'
import { HowItWorks } from '@/components/sections/HowItWorks'
import { FeaturedPrints } from '@/components/sections/FeaturedPrints'
import { TestimonialsPlaceholder } from '@/components/sections/TestimonialsPlaceholder'

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <MarketplaceBadges />
      <HowItWorks />
      <FeaturedPrints />
      <TestimonialsPlaceholder />
    </main>
  )
}

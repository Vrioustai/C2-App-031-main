import { Navbar } from '@/components/Home/Navbar'
import { HeroSection } from '@/components/Home/HeroSection'
import { SearchSection } from '@/components/Home/SearchSection'
import { DestinationsSection } from '@/components/Home/DestinationsSection'
import { FeaturedRoomsSection } from '@/components/Home/FeaturedRoomsSection'
import { AiCtaSection } from '@/components/Home/AiCtaSection'
import { Footer } from '@/components/Home/Footer'

export default function HomePage() {
  return (
    <>
      <Navbar />
      {/* Không cần pt-16 vì navbar transparent nằm chồng lên hero */}
      <main>
        <HeroSection />
        <SearchSection />
        <DestinationsSection />
        <FeaturedRoomsSection />
        <AiCtaSection />
        <Footer />
      </main>
    </>
  )
}

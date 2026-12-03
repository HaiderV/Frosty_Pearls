import HeroSection from '../../components/public/HeroSection';
import Announcement from '../../components/public/Announcement';
import MenuSection from '../../components/public/MenuSection';
import StorySection from '../../components/public/StorySection';
import ShopImageSection from '../../components/public/ShopImageSection';  
import ReviewsSection from "../../components/public/ReviewsSection";
import BulkOrderSection from '../../components/public/BulkOrderSection';

/**
 * Public homepage.
 *
 * The hero is full-bleed for the homepage only: HeroSection cancels the
 * layout padding with negative margins, so it reaches the edges of the
 * content column without affecting any other page.
 */
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <Announcement />
      <MenuSection className="mt-14 sm:mt-16 md:mt-20" />
      <StorySection className="mt-14 sm:mt-16 md:mt-20" />
      <ShopImageSection />
      <ReviewsSection />
      <BulkOrderSection />
      {/* Any existing homepage sections continue below the hero, unchanged. */}
    </>
  );
}
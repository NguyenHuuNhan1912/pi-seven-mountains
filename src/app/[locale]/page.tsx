import { Footer } from "@/components/layout/Footer";
import { Culture } from "@/components/sections/Culture";
import { Discover } from "@/components/sections/Discover";
import { Final } from "@/components/sections/Final";
import { Gallery } from "@/components/sections/Gallery";
import { Hero } from "@/components/sections/Hero";
import { Journey } from "@/components/sections/Journey";
import { MapSection } from "@/components/sections/MapSection";
import { Mountains } from "@/components/sections/Mountains";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Mountains />
      <MapSection />
      <Journey />
      <Culture />
      <Discover />
      <Gallery />
      <Final />
      <Footer />
    </>
  );
}

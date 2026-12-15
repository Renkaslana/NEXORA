import type { Metadata } from "next";
import { CinematicHero } from "@/components/story/cinematic-hero";
import { NoiseChapter } from "@/components/story/noise-chapter";
import { StoryHeader } from "@/components/story/story-header";
import { getCinematicStory } from "@/lib/api";

// Prototipe Milestone 1 redesign sinematik (docs/redesign/BLUEPRINT_REVIEW.md §5).
// Landing lama di `/` tidak disentuh sampai prototipe disetujui.
export const metadata: Metadata = {
  title: "Prototipe landing sinematik · SPECO",
  robots: { index: false, follow: false },
};

export default function PrototypePage() {
  const story = getCinematicStory();
  return (
    <div className="bg-stage">
      <StoryHeader />
      <main>
        <CinematicHero lines={story.heroLines} />
        <NoiseChapter questions={story.noise.questions} resolution={story.noise.resolution} />
        <section className="flex min-h-[60svh] items-center justify-center bg-stage px-6 text-center">
          <p className="font-mono text-xs tracking-[0.25em] text-chalk-muted uppercase">
            02 — Kamu siapa? · bab berikutnya dibangun setelah prototipe disetujui
          </p>
        </section>
      </main>
    </div>
  );
}

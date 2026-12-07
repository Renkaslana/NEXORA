import type { Metadata } from "next";
import { StitchLanding } from "@/components/landing/stitch-landing";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return <StitchLanding />;
}

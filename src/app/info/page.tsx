import type { Metadata } from "next";
import { InfoWorkspace } from "@/components/profile/InfoWorkspace";

export const metadata: Metadata = {
  title: "Info, Nur Fathur Rachman",
  description:
    "Profile details, background, stack, and security notes for Nur Fathur Rachman's wall.",
};

export default function InfoPage() {
  return <InfoWorkspace />;
}

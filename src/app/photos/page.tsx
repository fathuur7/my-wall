import type { Metadata } from "next";
import { PhotosGallery } from "@/components/feed/PhotosGallery";

export const metadata: Metadata = {
  title: "Photos, Nur Fathur Rachman",
  description: "Photos attached to notes on Nur Fathur Rachman's personal wall.",
};

export default function PhotosPage() {
  return <PhotosGallery />;
}

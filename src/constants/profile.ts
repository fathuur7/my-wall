import type { WallProfileInfo } from "@/types/wall";

export const PROFILE_INFO: WallProfileInfo = {
  fullName: "Nur Fathur Rachman",
  subtitle: "Wall",
  statusLine: "is shipping Next.js and Supabase apps from Surabaya.",
  photoPath: "/images/profile-workspace.jpg",
  photoAlt: "Minimalist developer desk with laptop, coffee mug, and notebook",
  photoWidth: 864,
  photoHeight: 1152,
  githubUrl: "https://github.com/fathuur7",
  details: [
    {
      label: "Networks",
      value: "Universitas Trunojoyo Madura",
    },
    {
      label: "Current City",
      value: "Surabaya, East Java",
    },
    {
      label: "Focus",
      value: "Full-Stack Web & Systems",
    },
    {
      label: "GitHub",
      value: "github.com/fathuur7",
      href: "https://github.com/fathuur7",
    },
  ],
  bio: [
    "I am Nur Fathur Rachman, a software engineer based in Surabaya working on full-stack web applications and backend systems.",
    "I studied at Universitas Trunojoyo Madura and spend most days building practical web tools, clean relational schemas, and fast browser interfaces.",
    "This page is an open personal wall modeled on early profile feeds. Visitors can leave a short note, share a snapshot, and read entries in plain reverse-chronological order.",
  ],
  stack: [
    "TypeScript",
    "React & Next.js",
    "PostgreSQL",
    "Supabase",
    "Node.js",
    "Tailwind CSS",
    "Linux & Git",
  ],
} as const;

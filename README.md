# My Wall

A personal social wall modeled on 2008 profile feeds, built with Next.js 16, React 19, TypeScript, Motion, Tailwind CSS v4, and Supabase (PostgreSQL, Realtime, Storage, and Anonymous Auth).

**Live Production App:** [https://my-wall-fathur.vercel.app](https://my-wall-fathur.vercel.app)

## Demo Preview

[![My Wall live Realtime demo preview](docs/media/demo-preview.gif)](docs/media/demo-my-wall-realtime.mp4)

[Watch the full HD demo video (MP4, 1280x720, 31.5s)](docs/media/demo-my-wall-realtime.mp4) showing live search, Recent Visitors filtering, the `/photos` lightbox, `/info`, and two independent browser sessions synchronizing posts, likes, and own-post deletes over Supabase Realtime without reloading.

## Key Features

### Core Wall Experience
- **Reverse-chronological wall feed:** Public notes with relative timestamps, monogram avatars, optional photos, and direct post permalinks.
- **280-character composer with live meter:** Name input (up to 60 characters), message textarea with real-time progress bar and remaining-character counter, plus `Ctrl+Enter` / `Cmd+Enter` publishing.
- **Photo attachments via Supabase Storage:** Drag-and-drop or file picker upload to the `wall-photos` public bucket with client and storage-policy validation (JPG, PNG, WebP, GIF, up to 5 MB) and instant local preview.

### Realtime Sync, Ownership, and Security
- **Supabase Realtime WebSocket sync:** Subscribes to `postgres_changes` for `INSERT`, `UPDATE`, and `DELETE` events on `public.posts` and `UPDATE` events on `public.wall_meta` (pokes), updating all open tabs immediately with zero reloads.
- **Silent Supabase Anonymous Auth (`auth.uid()`):** Every visitor receives an authenticated anonymous session automatically on first visit with zero login friction, displayed in the topbar session chip.
- **Own-post 2-step delete:** Authors see an inline `Delete` -> `Confirm delete` control only on notes owned by their `auth.uid()`. Deletion is enforced server-side in `public.delete_wall_post(uuid)` checking `owner_id = auth.uid()`.
- **Database-enforced likes:** One like per session per post tracked in `public.post_likes (post_id, user_id)` and updated atomically through `public.toggle_wall_post_like(uuid)`.
- **Strict Row Level Security:** Public tables (`posts`, `wall_meta`) expose select-only policies to clients. All writes (`create_wall_post`, `toggle_wall_post_like`, `delete_wall_post`, `poke_wall`) run through validated `SECURITY DEFINER` PostgreSQL RPC functions.

### Navigation and Discovery
- **Search and author filters:** Recessed topbar search (`/?q=...`), sidebar `Recent Visitors` filter tiles (`/?author=...`), and feed tabs (`All posts`, `With photos`, `Notes only`).
- **Optional mood tags:** Tag notes with `Coffee`, `Shipping`, `Campus`, `Listening`, or `Idea`.
- **Dedicated views:** Wall feed (`/`), photo gallery with native `<dialog>` lightbox and `Escape` dismissal (`/photos`), and profile background with stack and security summary (`/info`).

## Screenshots

### Desktop Wall (1440x900)
![Desktop wall top view](docs/media/01-wall-desktop-top.png)

### Two-Session Realtime Sync and Ownership (1280x720)
Left: Session A publishes a note and sees its own `Delete` control. Right: Session B receives the note live over WebSocket with zero reload and no `Delete` button.

![Two-session Realtime sync comparison](docs/media/03-wall-two-tabs-realtime.png)

### Full Wall Feed (1280x800)
![Full desktop wall feed](docs/media/02-wall-desktop-full.png)

### Photos Archive and Native Lightbox (1280x800)
![Photos page with lightbox open](docs/media/04-photos-lightbox-desktop.png)

### Profile Info and Security Summary (1280x800)
![Info page](docs/media/05-info-desktop.png)

### Mobile Responsive Layout (375x812)
![Mobile 375px layout](docs/media/06-wall-mobile-375.png)

## Tech Stack

- **Framework:** Next.js 16.5 (App Router, Turbopack), React 19, TypeScript 5
- **Styling and Motion:** Custom CSS design tokens with Tailwind CSS v4, Lucide React icons, Motion (`motion/react`)
- **Backend:** Supabase PostgreSQL, Row Level Security + `SECURITY DEFINER` RPCs, Supabase Realtime, Supabase Storage, Supabase Anonymous Auth
- **Hosting:** Vercel Production

## Project Structure

```text
my-wall/
├── docs/
│   └── media/                        # Tracked screenshots, GIF preview, and HD MP4 demo
├── public/
│   └── images/                       # Profile workspace image
├── src/
│   ├── app/
│   │   ├── info/page.tsx             # /info route
│   │   ├── photos/page.tsx           # /photos route
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   ├── icon.svg
│   │   ├── layout.tsx                # Root shell, fonts, TopNavBar, MotionShell
│   │   ├── page.tsx                  # / wall feed route
│   │   └── template.tsx
│   ├── components/
│   │   ├── composer/                 # MoodPicker, PhotoDropzone, WallComposer
│   │   ├── feed/                     # FeedSkeleton, PhotoLightbox, PhotosGallery, PostDeleteControl,
│   │   │                             # WallFeed, WallFeedState, WallPostItem, WallWorkspace
│   │   ├── layout/                   # MotionShell, SessionBadge, TopNavBar, TopNavSearch
│   │   └── profile/                  # InfoWorkspace, ProfileBanner, ProfileInfoSheet,
│   │                                 # ProfileSidebar, RecentVisitorsBox, SidebarActions
│   ├── constants/                    # profile.ts, wall.ts
│   ├── hooks/                        # useAnonymousSession, useAuthorName, usePhotoSelection,
│   │                                 # usePostComposer, usePostDeleteAction, usePostLikeAction,
│   │                                 # useRecentPostIds, useWallFeed, useWallPokes
│   ├── lib/
│   │   ├── supabase/                 # authSession, client, pokesApi, postsApi,
│   │   │                             # realtimeChannel, realtimeSub, storageApi
│   │   └── wall/                     # formatTime, mergePosts, parsePost, validation, visitors
│   ├── motion/                       # transitions.ts, variants.ts
│   ├── styles/                       # tokens, base, topbar, wall, sidebar, banner, controls, feed
│   └── types/                        # wall.ts
└── supabase/
    └── migrations/
        ├── 001_wall_posts.sql        # posts table, RLS, wall-photos bucket, Realtime, initial seed
        ├── 002_wall_rich_features.sql # mood tags, likes_count, wall_meta pokes
        └── 003_wall_anonymous_auth.sql # owner_id, post_likes, delete_wall_post, toggle_wall_post_like
```

## Local Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/fathuur7/my-wall.git
cd my-wall
npm install
```

### 2. Configure Supabase

1. Create a Supabase project and enable **Anonymous Sign-Ins** under **Authentication -> Providers / Settings**.
2. Apply the SQL migrations in order using the Supabase SQL Editor or Supabase CLI:
   - `supabase/migrations/001_wall_posts.sql`
   - `supabase/migrations/002_wall_rich_features.sql`
   - `supabase/migrations/003_wall_anonymous_auth.sql`
   Note: if you deploy against a different Supabase project ref, update the storage bucket hostname regex in the migrations and `next.config.ts`.
3. Copy `.env.example` to `.env.local` and set your project URL and publishable/anon key:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```bash
npm run lint
npx tsc --noEmit
npm run build
```

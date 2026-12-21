import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { PROFILE_INFO } from "@/constants/profile";

export function ProfileInfoSheet() {
  return (
    <article
      className="wall-feed-body flex flex-col gap-6"
      aria-labelledby="info-page-heading"
    >
      <div className="wall-section-head">
        <h1 id="info-page-heading">About {PROFILE_INFO.fullName}</h1>
        <Link href="/" className="wall-btn wall-btn--sm">
          Back to wall
        </Link>
      </div>

      <section aria-labelledby="info-details-heading" className="flex flex-col gap-3">
        <h2 id="info-details-heading">Profile details</h2>
        <dl className="wall-dl">
          {PROFILE_INFO.details.map((detail) => (
            <div key={detail.label} className="wall-dl-row">
              <dt className="wall-dl-term">{detail.label}</dt>
              <dd className="wall-dl-val">
                {detail.href ? (
                  <a
                    href={detail.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline"
                  >
                    <span>{detail.value}</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : (
                  detail.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="info-bio-heading" className="flex flex-col gap-3">
        <h2 id="info-bio-heading">Background</h2>
        <div className="flex flex-col gap-3">
          {PROFILE_INFO.bio.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section aria-labelledby="info-stack-heading" className="flex flex-col gap-3">
        <h2 id="info-stack-heading">Tools and stack</h2>
        <ul className="wall-stack-list">
          {PROFILE_INFO.stack.map((item) => (
            <li key={item} className="wall-stack-tag">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="info-security-heading" className="flex flex-col gap-3">
        <h2 id="info-security-heading">Shortcuts and wall security</h2>
        <p>
          Press <kbd className="num">Ctrl+Enter</kbd> (or{" "}
          <kbd className="num">Cmd+Enter</kbd> on macOS) inside the message field
          to publish your note. Press <kbd className="num">Escape</kbd> to close
          the photo viewer.
        </p>
        <p>
          Visitors receive a seamless Supabase Anonymous Auth session (
          <code className="num">auth.uid()</code>) automatically on first visit.
          Wall entries and pokes are readable publicly under select-only Row
          Level Security policies, while writes pass through validated{" "}
          <code className="num">SECURITY DEFINER</code> RPC functions:{" "}
          <code className="num">create_wall_post</code>, server-verified
          own-post removal via <code className="num">delete_wall_post</code>,
          database-enforced one-like-per-session via{" "}
          <code className="num">post_likes</code> and{" "}
          <code className="num">toggle_wall_post_like</code>, and{" "}
          <code className="num">poke_wall</code>. Supabase Realtime broadcasts
          live inserts, likes, pokes, and deletions to all open tabs.
        </p>
      </section>
    </article>
  );
}

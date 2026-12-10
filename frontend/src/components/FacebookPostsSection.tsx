"use client";

import React, { useState } from "react";
import { Pin, ThumbsUp, MessageCircle, ExternalLink, BadgeCheck, Code2 } from "lucide-react";
import { FacebookPostItem, FacebookTopic, LangCode } from "@/lib/types";
import { UIStrings, localizeRecord } from "@/lib/i18n";

const DEFAULT_FB_PROFILE_URL = "https://www.facebook.com/profile.php?id=61571858052282";

function getSafeFacebookUrl(url?: string | null): string {
  if (!url || !url.trim() || url.includes("facebook.com/search/")) {
    return DEFAULT_FB_PROFILE_URL;
  }
  return url;
}

function FacebookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M13.5 9H16V6h-2.5C11.57 6 10 7.57 10 9.5V11H8v3h2v7h3v-7h2.3l.5-3H13V9.5c0-.28.22-.5.5-.5Z" />
    </svg>
  );
}

function isEmbeddableFacebookPostUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (!host.endsWith("facebook.com")) return false;
    return /\/(posts|permalink\.php|story\.php|share\/p\/|share\/v\/|photo|videos)\b/i.test(
      parsed.pathname + parsed.search
    );
  } catch {
    return false;
  }
}

function resolveProfileUrl(posts: FacebookPostItem[]): string {
  for (const post of posts) {
    const safeUrl = getSafeFacebookUrl(post.post_url);
    if (safeUrl === DEFAULT_FB_PROFILE_URL) continue;
    try {
      const parsed = new URL(safeUrl);
      if (parsed.protocol === "https:" && parsed.hostname.toLowerCase().endsWith("facebook.com")) {
        if (parsed.pathname === "/profile.php" && parsed.searchParams.get("id")) {
          return `https://www.facebook.com/profile.php?id=${parsed.searchParams.get("id")}`;
        }
        const peopleMatch = parsed.pathname.match(/^\/people\/[^/]+\/(?:\d+|pfbid[^/]+)\/?/i);
        if (peopleMatch) {
          return `https://www.facebook.com${peopleMatch[0]}`;
        }
        const match = parsed.pathname.match(/^\/([^/?#]+)\/(?:posts|videos|photos)\b/i);
        if (match && match[1] && !["share", "watch", "groups"].includes(match[1].toLowerCase())) {
          return `https://www.facebook.com/${match[1]}`;
        }
      }
    } catch {
      // ignore invalid URL
    }
  }
  return DEFAULT_FB_PROFILE_URL;
}

interface FacebookPostsSectionProps {
  posts: FacebookPostItem[];
  lang: LangCode;
  ui: UIStrings;
}

const TOPICS: ("all" | FacebookTopic)[] = ["all", "adebiet", "kitap", "filosofia", "kino", "kogam"];

export default function FacebookPostsSection({
  posts,
  lang,
  ui,
}: FacebookPostsSectionProps) {
  const [selectedTopic, setSelectedTopic] = useState<"all" | FacebookTopic>("all");
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [embedIds, setEmbedIds] = useState<Record<number, boolean>>({});

  const visiblePosts =
    selectedTopic === "all"
      ? posts
      : posts.filter((p) => p.topic === selectedTopic);

  const profileUrl = resolveProfileUrl(posts);

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleEmbed = (id: number) => {
    setEmbedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="facebook" className="py-16 sm:py-20 bg-sand/40 border-b border-borderWarm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1877F2]/10 border border-[#1877F2]/25 text-[#1877F2] text-xs font-bold tracking-[0.16em] uppercase">
              <FacebookIcon className="w-3.5 h-3.5" />
              {ui.fbBadge}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink mt-2">
              {ui.fbHeading}
            </h2>
            <p className="text-muted text-sm sm:text-base mt-2 max-w-2xl">
              {ui.fbSub}
            </p>
          </div>

          <a
            href={profileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1877F2] hover:bg-[#1464D0] text-white text-sm font-semibold transition-colors shadow-sm self-start"
          >
            <FacebookIcon className="w-4 h-4" />
            <span>{ui.fbProfileBtn}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Topic Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {TOPICS.map((topic) => {
            const active = selectedTopic === topic;
            const count =
              topic === "all"
                ? posts.length
                : posts.filter((p) => p.topic === topic).length;
            if (topic !== "all" && count === 0) return null;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                  active
                    ? "bg-midnight text-parchment shadow-sm"
                    : "bg-ivory border border-borderWarm text-muted hover:text-ink hover:border-bronze"
                }`}
              >
                <span>{ui.fbTopics[topic]}</span>
                <span
                  className={`text-[11px] ${
                    active ? "text-parchment/75" : "text-muted/75"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Posts Feed Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {visiblePosts.map((post) => {
            const title = localizeRecord(post, "title", lang);
            const content = localizeRecord(post, "content", lang);
            const isLong = content.length > 280;
            const isExpanded = !!expandedIds[post.id];
            const displayedContent =
              isLong && !isExpanded ? `${content.slice(0, 280).trimEnd()}…` : content;
            const safePostUrl = getSafeFacebookUrl(post.post_url);
            const canEmbed = isEmbeddableFacebookPostUrl(safePostUrl);
            const isEmbedOpen = !!embedIds[post.id];
            const topicLabel =
              ui.fbTopics[(post.topic as keyof UIStrings["fbTopics"]) || "adebiet"] ||
              post.topic;

            return (
              <article
                key={post.id}
                className="rounded-3xl bg-ivory border border-borderWarm p-6 sm:p-7 shadow-sm hover:border-bronze/60 transition-colors flex flex-col justify-between"
              >
                <div>
                  {/* Author Header */}
                  <div className="flex items-start justify-between gap-3 pb-4 border-b border-borderWarm/70">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src="/images/didar-amantay.jpg"
                        alt="Дидар Амантай"
                        className="w-11 h-11 rounded-full object-cover object-top border border-borderWarm shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-serif font-bold text-sm sm:text-base text-ink truncate">
                            Дидар Амантай
                          </span>
                          <BadgeCheck className="w-4 h-4 text-[#1877F2] shrink-0" />
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted mt-0.5">
                          <span>{post.published_date}</span>
                          <span>•</span>
                          <span className="text-bronze font-medium">{topicLabel}</span>
                        </div>
                      </div>
                    </div>

                    {post.is_pinned && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-bronze/10 text-bronze text-[11px] font-semibold shrink-0">
                        <Pin className="w-3 h-3" />
                        {ui.fbPinned}
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="mt-4 space-y-2.5">
                    {title && (
                      <h3 className="font-serif text-lg sm:text-xl font-bold text-ink leading-snug">
                        {title}
                      </h3>
                    )}

                    <p className="text-sm sm:text-[15px] text-ink/90 leading-relaxed whitespace-pre-line">
                      {displayedContent}
                    </p>

                    {isLong && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(post.id)}
                        className="text-xs font-semibold text-bronze hover:text-bronzeDark transition-colors"
                      >
                        {isExpanded ? ui.fbShowLess : ui.fbReadMore}
                      </button>
                    )}
                  </div>

                  {post.image_url && (
                    <div className="mt-4 rounded-2xl overflow-hidden border border-borderWarm bg-parchment">
                      <img
                        src={post.image_url}
                        alt={title || "Facebook post media"}
                        className="w-full h-52 object-cover object-top"
                      />
                    </div>
                  )}

                  {canEmbed && isEmbedOpen && (
                    <div className="mt-4 rounded-2xl overflow-hidden border border-borderWarm bg-white">
                      <iframe
                        title={title || `Facebook post ${post.id}`}
                        src={`https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(
                          safePostUrl
                        )}&show_text=true&width=500`}
                        className="w-full min-h-[380px] border-0"
                        loading="lazy"
                        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      />
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div className="pt-4 mt-5 border-t border-borderWarm/70 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <ThumbsUp className="w-3.5 h-3.5 text-[#1877F2]" />
                      <span>{post.likes_count}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-bronze" />
                      <span>{post.comments_count}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {canEmbed && (
                      <button
                        type="button"
                        onClick={() => toggleEmbed(post.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink transition-colors"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>{isEmbedOpen ? ui.fbHideEmbedBtn : ui.fbEmbedBtn}</span>
                      </button>
                    )}
                    <a
                      href={safePostUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1877F2] hover:underline"
                    >
                      <span>{ui.fbOpenPost}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

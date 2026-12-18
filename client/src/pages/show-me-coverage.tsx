import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { SiteNav } from "@/components/SiteNav";
import {
  CalendarDays,
  ExternalLink,
  MapPin,
  Newspaper,
  Phone,
  MessageSquare,
  ChevronDown,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PerplexityAttribution } from "@/components/PerplexityAttribution";
import { LegalFooterLinks } from "@/components/LegalFooterLinks";

function PRMLogo() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-label="PRM Insurance">
      <rect x="2" y="2" width="40" height="40" rx="8" stroke="currentColor" strokeWidth="2.5" />
      <path d="M12 32V14h6.5a5.5 5.5 0 0 1 0 11H12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 32V20l4 6 4-6v12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Story = {
  date: string;
  headline: string;
  category: string;
  summary: string | string[];
  missouri_impact: string | string[];
  source_name: string;
  source_url: string;
  cta_text?: string;
};

type Feed = { updated?: string; stories: Story[] };

// Absolute path so it resolves the same from "/", "/404.html" fallbacks, and "/life/".
const FEED_URL = "/show-me-coverage.json";
const PHONE_DISPLAY = "(417) 258-8881";
const PHONE_TEL = "tel:4172588881";
const PHONE_SMS = "sms:4172588881";

function toList(v: string | string[] | undefined): string[] {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}

function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function isValidStory(s: any): s is Story {
  return s && typeof s.headline === "string" && typeof s.date === "string";
}

function normalizeFeed(data: any): Feed | null {
  let stories: any[] = [];
  if (Array.isArray(data)) stories = data;
  else if (data && Array.isArray(data.stories)) stories = data.stories;
  else if (isValidStory(data)) stories = [data];
  stories = stories.filter(isValidStory);
  if (!stories.length) return null;
  // Newest first
  stories.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return { updated: data?.updated, stories };
}

function MissouriCallout({ story }: { story: Story }) {
  const items = toList(story.missouri_impact);
  if (!items.length) return null;
  return (
    <section
      className="mt-6 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5"
      aria-labelledby={`mo-impact-${story.date}`}
      data-testid="section-missouri-impact"
    >
      <h3
        id={`mo-impact-${story.date}`}
        className="flex items-center gap-2 text-sm sm:text-base font-semibold text-primary mb-3"
      >
        <MapPin className="w-4 h-4" aria-hidden="true" />
        What This Means for You in Missouri
      </h3>
      <ul className="space-y-2">
        {items.map((t, i) => (
          <li key={i} className="flex gap-2 text-sm leading-relaxed text-foreground">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StoryMeta({ story }: { story: Story }) {
  return (
    <div className="flex flex-wrap items-center gap-2 mb-3">
      {story.category && (
        <Badge variant="secondary" className="text-primary" data-testid="badge-category">
          {story.category}
        </Badge>
      )}
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
        <time dateTime={story.date}>{formatDate(story.date)}</time>
      </span>
    </div>
  );
}

function SourceLink({ story }: { story: Story }) {
  if (!story.source_url) return null;
  return (
    <p className="mt-4 text-xs text-muted-foreground">
      Source:{" "}
      <a
        href={story.source_url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary hover:underline inline-flex items-center gap-1"
        data-testid="link-source"
      >
        {story.source_name || story.source_url}
        <ExternalLink className="w-3 h-3" aria-hidden="true" />
      </a>
    </p>
  );
}

function FeaturedStory({ story }: { story: Story }) {
  return (
    <article data-testid="article-featured-story">
      <Card className="shadow-sm">
        <CardContent className="p-5 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            Today's Story
          </p>
          <StoryMeta story={story} />
          <h2
            className="text-xl sm:text-2xl font-bold leading-tight text-foreground mb-4"
            data-testid="text-featured-headline"
          >
            {story.headline}
          </h2>
          <div className="space-y-3">
            {toList(story.summary).map((p, i) => (
              <p key={i} className="text-sm sm:text-base leading-relaxed text-foreground">
                {p}
              </p>
            ))}
          </div>

          <MissouriCallout story={story} />
          <SourceLink story={story} />

          <div className="mt-6 rounded-xl bg-primary text-primary-foreground p-4 sm:p-5">
            <p className="text-sm leading-relaxed mb-4">
              {story.cta_text ||
                `Questions about your coverage? Call or text ${PHONE_DISPLAY} for a quick review.`}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <a href={PHONE_TEL} className="sm:flex-none">
                <Button variant="secondary" className="w-full" data-testid="button-cta-call">
                  <Phone className="w-4 h-4 mr-2" aria-hidden="true" />
                  Call {PHONE_DISPLAY}
                </Button>
              </a>
              <a href={PHONE_SMS} className="sm:flex-none">
                <Button
                  variant="outline"
                  className="w-full bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  data-testid="button-cta-text"
                >
                  <MessageSquare className="w-4 h-4 mr-2" aria-hidden="true" />
                  Text Us
                </Button>
              </a>
              <Link href="/" className="sm:flex-none">
                <Button
                  variant="outline"
                  className="w-full bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  data-testid="button-cta-quote"
                >
                  Get a Free Quote
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </article>
  );
}

function ArchiveItem({ story }: { story: Story }) {
  const [open, setOpen] = useState(false);
  return (
    <Card data-testid="card-archive-story">
      <CardContent className="p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="w-full text-left"
        >
          <StoryMeta story={story} />
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-sm sm:text-base font-semibold leading-snug text-foreground">
              {story.headline}
            </h3>
            <ChevronDown
              className={"w-4 h-4 mt-1 shrink-0 text-muted-foreground transition-transform " + (open ? "rotate-180" : "")}
              aria-hidden="true"
            />
          </div>
        </button>
        {open && (
          <div className="mt-3">
            <div className="space-y-3">
              {toList(story.summary).map((p, i) => (
                <p key={i} className="text-sm leading-relaxed text-foreground">
                  {p}
                </p>
              ))}
            </div>
            <MissouriCallout story={story} />
            <SourceLink story={story} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const BEEHIIV_FORM_ID = "3f9ad1fc-4f75-4d35-9141-31c672988ae1";
const BEEHIIV_SUBSCRIBE_URL = "https://jessys-newsletter-8036c3.beehiiv.com/subscribe";

function NewsletterSignup() {
  const embedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = embedRef.current;
    if (!container) return;
    // React doesn't execute <script> tags from JSX/innerHTML, so mount the loader by hand.
    container.replaceChildren();
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://subscribe-forms.beehiiv.com/v3/loader.js";
    script.setAttribute("data-beehiiv-form", BEEHIIV_FORM_ID);
    container.appendChild(script);
    return () => {
      // Clear everything the loader rendered so revisiting the route never duplicates the form.
      container.replaceChildren();
    };
  }, []);

  return (
    <Card className="mb-6 shadow-sm border-primary/20" data-testid="card-newsletter-signup">
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <Mail className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold leading-tight text-foreground">
              Get Show-Me Coverage in your inbox
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Get our daily plain-English Missouri insurance update sent straight to your inbox every
              weekday morning. Free, local, no spam — unsubscribe anytime.
            </p>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-border bg-white p-3">
          <div ref={embedRef} data-testid="beehiiv-embed" />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Prefer to subscribe on beehiiv?{" "}
          <a
            href={BEEHIIV_SUBSCRIBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline inline-flex items-center gap-1"
            data-testid="link-beehiiv-subscribe"
          >
            Subscribe here
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </p>
      </CardContent>
    </Card>
  );
}

export default function ShowMeCoveragePage() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const prev = document.title;
    document.title = "Show-Me Coverage | PRM Insurance";
    return () => {
      document.title = prev;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${FEED_URL}?v=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = normalizeFeed(await res.json());
        if (!data) throw new Error("No stories");
        if (!cancelled) {
          setFeed(data);
          setStatus("ready");
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const featured = feed?.stories[0];
  const archive = feed?.stories.slice(1) ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="text-primary">
              <PRMLogo />
            </span>
            <span>
              <span className="block text-lg font-bold tracking-tight text-foreground leading-tight">PRM Insurance</span>
              <span className="block text-xs text-muted-foreground">Protecting what matters most</span>
            </span>
          </Link>
          <a
            href={PHONE_TEL}
            className="flex items-center gap-2 text-sm font-medium text-primary"
            data-testid="link-phone"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{PHONE_DISPLAY}</span>
          </a>
        </div>
      </header>
      <SiteNav />

      <section className="bg-primary text-primary-foreground py-8 sm:py-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <div className="flex justify-center mb-3">
            <Newspaper className="w-8 h-8 opacity-80" aria-hidden="true" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold mb-2 leading-tight" data-testid="text-show-me-title">
            Show-Me Coverage
          </h1>
          <p className="text-sm opacity-90 max-w-lg mx-auto leading-relaxed">
            The insurance news that matters to Missouri families, summed up in plain English, plus what it
            means for you.
          </p>
        </div>
      </section>

      <main className="flex-1">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
          <NewsletterSignup />

          {status === "loading" && (
            <p className="text-sm text-muted-foreground text-center py-10" data-testid="text-loading">
              Loading today's story…
            </p>
          )}

          {status === "error" && (
            <Card data-testid="card-fallback">
              <CardContent className="p-6 text-center">
                <h2 className="font-semibold mb-2">Today's story isn't loading right now</h2>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  Sorry about that. Please check back soon, or call us at{" "}
                  <a href={PHONE_TEL} className="text-primary hover:underline">
                    {PHONE_DISPLAY}
                  </a>{" "}
                  with any insurance questions.
                </p>
                <Link href="/">
                  <Button variant="outline">Back to Home</Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {status === "ready" && featured && (
            <>
              <FeaturedStory story={featured} />
              {archive.length > 0 && (
                <section className="mt-10" aria-labelledby="archive-heading" data-testid="section-archive">
                  <h2 id="archive-heading" className="text-base font-semibold mb-4">
                    Earlier Stories
                  </h2>
                  <div className="space-y-3">
                    {archive.map((s) => (
                      <ArchiveItem key={`${s.date}-${s.headline}`} story={s} />
                    ))}
                  </div>
                </section>
              )}
              <p className="mt-8 text-[11px] text-muted-foreground leading-relaxed">
                Show-Me Coverage is general information, not insurance or legal advice. Details come from the
                linked source; always check with the source or your agent for your specific situation.
              </p>
            </>
          )}
        </div>
      </main>

      <footer className="border-t border-border bg-card py-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-sm font-medium text-foreground mb-1">PRM Insurance</p>
          <p className="text-xs text-muted-foreground mb-1">
            <a href={PHONE_TEL} className="hover:underline">
              {PHONE_DISPLAY}
            </a>
            {" · "}
            <a
              href="https://www.facebook.com/pritchettrm/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              Facebook
            </a>
          </p>
          <p className="text-xs text-muted-foreground mt-3">
            &copy; {new Date().getFullYear()} PRM Insurance. All rights reserved.
          </p>
          <div className="mt-3">
            <LegalFooterLinks />
          </div>
          <div className="mt-4">
            <PerplexityAttribution />
          </div>
        </div>
      </footer>
    </div>
  );
}

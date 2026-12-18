import { Link } from "wouter";
import { SiteNav } from "@/components/SiteNav";
import { ArrowLeft, Heart, Phone, ShieldCheck, Clock, MapPin } from "lucide-react";
import { LifeChat } from "@/components/LifeChat";
import { LegalFooterLinks } from "@/components/LegalFooterLinks";
import { PerplexityAttribution } from "@/components/PerplexityAttribution";

export default function LifePage() {
  return (
    <div className="min-h-[100dvh] bg-background flex flex-col">
      <header className="border-b border-border bg-card">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowLeft className="w-4 h-4" /> PRM Insurance
          </Link>
          <a href="tel:4172588881" className="flex items-center gap-2 text-sm font-medium text-primary">
            <Phone className="w-4 h-4" /> (417) 258-8881
          </a>
        </div>
      </header>
      <SiteNav />

      <section className="bg-primary text-primary-foreground py-6 sm:py-8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 mb-2 opacity-90">
            <Heart className="w-5 h-5" />
            <span className="text-xs font-semibold uppercase tracking-wide">Missouri Life Insurance</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold leading-tight mb-2" data-testid="text-life-hero">
            Book a free call or get a fast quote
          </h1>
          <p className="text-sm opacity-90 leading-relaxed max-w-xl">
            Answer a few quick questions and pick a time that works for you, or send your info for a quote. No cost and no pressure.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-4 text-xs opacity-90">
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Licensed Missouri agents</span>
            <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> About 2 minutes</span>
            <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> Serving all of Missouri</span>
          </div>
        </div>
      </section>

      <main className="flex-1 py-5 sm:py-8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-card border border-border rounded-2xl shadow-sm h-[62dvh] min-h-[420px] flex flex-col overflow-hidden">
            <LifeChat />
          </div>
          <p className="text-[11px] text-muted-foreground mt-3 leading-relaxed">
            Quotes are estimates until an application is reviewed and approved. Coverage is subject to underwriting. Available to Missouri residents only.
          </p>
        </div>
      </main>

      <footer className="py-4 text-center border-t border-border space-y-2">
        <LegalFooterLinks />
        <PerplexityAttribution />
      </footer>
    </div>
  );
}

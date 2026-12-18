import { Link, useLocation } from "wouter";
import { Car, Home, Heart, Newspaper } from "lucide-react";

const items = [
  { href: "/", label: "Home", icon: Home, testId: "nav-home" },
  { href: "/auto-quote", label: "Auto Quote", icon: Car, testId: "nav-auto-quote" },
  { href: "/home-quote", label: "Home Quote", icon: Home, testId: "nav-home-quote" },
  { href: "/life", label: "Life Insurance", icon: Heart, testId: "nav-life" },
  { href: "/show-me-coverage", label: "Show-Me Coverage", icon: Newspaper, testId: "nav-show-me-coverage" },
];

export function SiteNav() {
  const [location] = useLocation();
  const current = location.split("?")[0].replace(/\/$/, "") || "/";

  return (
    <nav aria-label="Main" className="border-b border-border bg-card" data-testid="site-nav">
      <div className="max-w-5xl mx-auto px-2 sm:px-6">
        <ul className="flex flex-wrap items-center justify-center sm:justify-start gap-1 sm:gap-2 py-1.5">
          {items.map(({ href, label, icon: Icon, testId }) => {
            const active =
              current === href ||
              (href === "/life" && current === "/life-quote");
            return (
              <li key={href} className="shrink-0">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  data-testid={testId}
                  className={
                    "flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors " +
                    (active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted")
                  }
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

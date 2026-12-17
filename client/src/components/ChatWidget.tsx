import { useState } from "react";
import { MessageCircle, X, Heart, Car, Home, Phone, ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import { LifeChat } from "@/components/LifeChat";

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<"menu" | "life">("menu");
  const [location, navigate] = useLocation();

  // The /life page already shows the assistant full-size.
  if (location === "/life") return null;

  const go = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed bottom-20 right-4 sm:right-6 w-[calc(100%-2rem)] sm:w-96 h-[70vh] max-h-[600px] bg-card border border-border rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden"
          data-testid="chat-window"
        >
          <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              {mode === "life" ? (
                <button onClick={() => setMode("menu")} className="p-1 -ml-1 hover:bg-white/10 rounded-full" aria-label="Back">
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <MessageCircle className="w-5 h-5" />
              )}
              <div>
                <p className="text-sm font-semibold leading-tight">PRM Insurance</p>
                <p className="text-[10px] opacity-80">{mode === "life" ? "Life insurance assistant" : "How can we help?"}</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/10 rounded-full" data-testid="button-close-chat" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>

          {mode === "life" ? (
            <LifeChat compact />
          ) : (
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              <div className="bg-muted rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm leading-relaxed max-w-[88%]">
                Hi there. What can we help you with today?
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <button onClick={() => setMode("life")} className="flex items-center gap-2 rounded-xl border border-primary/40 px-3.5 py-2.5 text-sm font-medium text-primary hover:bg-primary hover:text-primary-foreground transition-colors text-left" data-testid="chat-option-life">
                  <Heart className="w-4 h-4 shrink-0" /> Life insurance: book a call or fast quote
                </button>
                <button onClick={() => go("/auto-quote")} className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium hover:bg-muted transition-colors text-left" data-testid="chat-option-auto">
                  <Car className="w-4 h-4 shrink-0" /> Auto insurance quote
                </button>
                <button onClick={() => go("/home-quote")} className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium hover:bg-muted transition-colors text-left" data-testid="chat-option-home">
                  <Home className="w-4 h-4 shrink-0" /> Home insurance quote
                </button>
                <a href="tel:4172588881" className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium hover:bg-muted transition-colors">
                  <Phone className="w-4 h-4 shrink-0" /> Call us: (417) 258-8881
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 right-4 sm:right-6 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center z-50 hover:scale-105 active:scale-95 transition-transform"
        data-testid="button-open-chat"
        aria-label={isOpen ? "Close chat" : "Open chat"}
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import { Send, RotateCcw, CalendarPlus, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendEmailNotification, mailtoFallback } from "@/lib/emailNotify";
import {
  STEPS, PHONE, type Answers, displayAnswer, leadEmail, customerIcs, fmtDay, fmtTime,
} from "@/lib/lifeBot";

interface Msg {
  role: "bot" | "user";
  text: string;
}

export function LifeChat({ compact = false }: { compact?: boolean }) {
  const [answers, setAnswers] = useState<Answers>({});
  const [stepId, setStepId] = useState("start");
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "bot", text: STEPS.start.ask({}) }]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const step = STEPS[stepId];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    if (step?.kind === "text") inputRef.current?.focus();
  }, [msgs, stepId, status]);

  const submit = async (a: Answers) => {
    setStatus("sending");
    const ok = await sendEmailNotification(leadEmail(a));
    if (ok) {
      setStatus("done");
      const text =
        a.path === "appointment"
          ? `You're all set, ${a.name.split(" ")[0]}. Your ${a.meet.toLowerCase()} is booked for ${fmtDay(a.day)} at ${fmtTime(a.time)} Central Time. A licensed agent will reach out to confirm. If you need to reschedule, call ${PHONE}.`
          : `Thanks, ${a.name.split(" ")[0]}. Your quote request is in. A licensed agent will review it and send your quote, usually within 1 business day. Questions? Call ${PHONE}.`;
      setMsgs((m) => [...m, { role: "bot", text }]);
    } else {
      setStatus("error");
    }
  };

  const answer = (raw: string) => {
    if (!step || step.kind === "end" || status !== "idle") return;
    const value = step.normalize ? step.normalize(raw) : raw.trim();
    if (!value) return;
    const shown = displayAnswer(step, value, answers);
    const err = step.validate?.(value, answers) ?? null;
    if (err) {
      setMsgs((m) => [...m, { role: "user", text: shown }, { role: "bot", text: err }]);
      setInput("");
      return;
    }
    const next = { ...answers, [step.id]: value };
    setAnswers(next);
    setInput("");
    const nextId = step.next ? step.next(next) : "submit";
    const out: Msg[] = [{ role: "user", text: step.id === "consent" && value === "yes" ? "I agree" : shown }];
    if (nextId === "submit") {
      setMsgs((m) => [...m, ...out]);
      setStepId("submit");
      submit(next);
      return;
    }
    out.push({ role: "bot", text: STEPS[nextId].ask(next) });
    setMsgs((m) => [...m, ...out]);
    setStepId(nextId);
  };

  const restart = () => {
    setAnswers({});
    setStepId("start");
    setStatus("idle");
    setInput("");
    setMsgs([{ role: "bot", text: STEPS.start.ask({}) }]);
  };

  const downloadIcs = () => {
    const blob = new Blob([customerIcs(answers)], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = url;
    el.download = "prm-insurance-appointment.ics";
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const options = step?.kind === "choice" && status === "idle" ? step.options!(answers) : [];
  const showInput = step?.kind === "text" && status === "idle";
  const ended = step?.kind === "end" || status === "done";

  return (
    <div className={`flex flex-col min-h-0 ${compact ? "h-full" : "h-full"}`}>
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-0" data-testid="life-chat-messages" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                m.role === "user"
                  ? "bg-primary text-primary-foreground rounded-br-md"
                  : "bg-muted text-foreground rounded-bl-md"
              } ${m.text.startsWith("By tapping") ? "text-xs" : ""}`}
            >
              {m.text}
            </div>
          </div>
        ))}

        {status === "sending" && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3 text-sm text-muted-foreground">Sending…</div>
          </div>
        )}

        {status === "error" && (
          <div className="bg-destructive/10 text-destructive rounded-xl px-3.5 py-3 text-sm space-y-2">
            <p>Sorry, that didn't go through. Tap below to send it from your email app instead, or call us at {PHONE}.</p>
            <div className="flex flex-wrap gap-2">
              <a href={mailtoFallback(leadEmail(answers))}>
                <Button size="sm" data-testid="button-email-fallback">Send by email</Button>
              </a>
              <Button size="sm" variant="secondary" onClick={() => { setStatus("idle"); submit(answers); }} data-testid="button-retry-submit">Try again</Button>
            </div>
          </div>
        )}

        {options.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1" data-testid={`options-${stepId}`}>
            {options.map((o) => (
              <button
                key={o.value}
                onClick={() => answer(o.value)}
                className="rounded-full border border-primary/40 bg-card px-3.5 py-2 text-sm font-medium text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                data-testid={`option-${stepId}-${o.value}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        )}

        {ended && (
          <div className="flex flex-wrap gap-2 pt-1">
            {status === "done" && answers.path === "appointment" && (
              <Button size="sm" variant="secondary" className="gap-1.5" onClick={downloadIcs} data-testid="button-add-calendar">
                <CalendarPlus className="w-4 h-4" /> Add to my calendar
              </Button>
            )}
            <a href="tel:4172588881">
              <Button size="sm" variant="secondary" className="gap-1.5"><Phone className="w-4 h-4" /> Call {PHONE}</Button>
            </a>
            <Button size="sm" variant="ghost" className="gap-1.5" onClick={restart} data-testid="button-restart">
              <RotateCcw className="w-4 h-4" /> Start over
            </Button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {showInput && (
        <form
          className="border-t border-border px-3 py-2.5 shrink-0 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            answer(input);
          }}
        >
          <input
            ref={inputRef}
            type={step.inputType || "text"}
            inputMode={step.id === "zip" || step.id === "dob" ? "numeric" : undefined}
            autoComplete={step.id === "name" ? "name" : step.id === "phone" ? "tel" : step.id === "email" ? "email" : step.id === "zip" ? "postal-code" : "off"}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={step.placeholder || "Type your answer..."}
            className="flex-1 bg-transparent text-base sm:text-sm outline-none placeholder:text-muted-foreground"
            data-testid="input-life-chat"
          />
          <Button type="submit" size="icon" variant="ghost" disabled={!input.trim()} className="shrink-0 h-9 w-9" data-testid="button-life-send">
            <Send className="w-4 h-4" />
          </Button>
        </form>
      )}
    </div>
  );
}

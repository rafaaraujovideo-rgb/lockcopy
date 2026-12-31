import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Btn, inputClass } from "@/components/ui-bits";
import { sendToolFeedback, trackToolEvent } from "@/lib/tool-insights.functions";
import { TOOL_FEEDBACK_MAX, type FeedbackKind, type ImportTarget, type ToolEvent, type ToolId } from "@/lib/tool-insights";

// Each event counts once per visit, so the totals read as visits where it happened, not clicks.
const counted = new Set<string>();

/** Reports anonymous usage of a free tool: the event name only, never a file, a file name or typed text. */
export function useToolTracker(tool: ToolId) {
  const send = useServerFn(trackToolEvent);
  const track = useCallback((event: ToolEvent) => {
    const key = `${tool}:${event}`;
    if (counted.has(key)) return;
    counted.add(key);
    void send({ data: { tool, event } }).catch(() => undefined);
  }, [send, tool]);
  useEffect(() => { track("opened"); }, [track]);
  return track;
}

const KINDS: { id: FeedbackKind; label: string; hint: string }[] = [
  { id: "problem", label: "Something broke", hint: "What did you expect, and what happened instead?" },
  { id: "idea", label: "Idea", hint: "What would make this tool more useful?" },
  { id: "question", label: "Question", hint: "Ask anything. Add your email to get a reply." },
];

/** A quiet line under a free tool that opens a short form. */
export function ToolFeedback({ tool, prompt }: { tool: ToolId; prompt: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-8 grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border pt-4">
      <p className="min-w-0 text-meta">{prompt}</p>
      <button type="button" onClick={() => setOpen(true)} className="btn-quiet shrink-0 rounded-md px-3 py-1.5 text-sm font-medium">Send feedback</button>
      <FeedbackDialog tool={tool} open={open} setOpen={setOpen} />
    </div>
  );
}

const segment = (on: boolean) => "flex-1 rounded px-2 py-1.5 text-xs transition-colors " + (on ? "tab-active font-medium text-foreground" : "text-ink-soft hover:text-foreground");

/**
 * The form itself. No account needed; the email is optional. With `targets` it is a report about a failed import
 * and asks which platform refused the file instead of the type of message.
 */
export function FeedbackDialog({ tool, open, setOpen, targets }: { tool: ToolId; open: boolean; setOpen: (open: boolean) => void; targets?: readonly ImportTarget[] }) {
  const send = useServerFn(sendToolFeedback);
  const [target, setTarget] = useState<ImportTarget | undefined>(targets?.length === 1 ? targets[0] : undefined);
  const [kind, setKind] = useState<FeedbackKind>("problem");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const change = (next: boolean) => {
    setOpen(next);
    if (!next && sent) { setSent(false); setMessage(""); }
    if (!next) setError("");
  };

  const submit = async () => {
    const mail = email.trim();
    if (targets && !target) { setError("Choose where you imported the file."); return; }
    if (message.trim().length < 3) { setError("Add a few words first."); return; }
    if (mail !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { setError("That email does not look right. Fix it or leave it empty."); return; }
    setBusy(true); setError("");
    try {
      const { result } = await send({ data: { tool, kind, message, email: mail, website, ...(target ? { target } : {}) } });
      if (result === "ok") setSent(true);
      else if (result === "limited") setError("Too many messages came from this connection in the last hour. Try again later.");
      else setError("That didn't go through. Try again in a moment.");
    } catch {
      setError("That didn't go through. Try again in a moment.");
    } finally { setBusy(false); }
  };

  return (
      <Dialog open={open} onOpenChange={change}>
        <DialogContent className="sm:max-w-md">
          {sent ? (
            <div className="py-4 text-center">
              <span className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-seal/15 text-seal"><Check className="h-4 w-4" /></span>
              <p className="mt-3 text-sm font-medium">Thanks, got it.</p>
              <p className="mt-1 text-sm text-muted-foreground">{email.trim() ? "I read every message myself. If it needs an answer, I'll reply to your email." : "I read every message myself. You left no email, so there will be no reply."}</p>
              <Btn variant="outline" className="mt-4" onClick={() => change(false)}>Close</Btn>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{targets ? "Report an import problem" : "Feedback on this tool"}</DialogTitle>
                <DialogDescription>{targets ? "Say which field came in wrong, or copy the error you got. It goes straight to the founder." : "Bugs, ideas, questions. It goes straight to the founder's inbox."}</DialogDescription>
              </DialogHeader>
              {targets && targets.length > 1 && (
                <div className="segmented flex gap-0.5 rounded-md p-0.5" role="radiogroup" aria-label="Imported into">
                  {targets.map((t) => <button key={t} type="button" role="radio" aria-checked={target === t} onClick={() => { setTarget(t); setError(""); }} className={segment(target === t)}>{t}</button>)}
                </div>
              )}
              {!targets && <div className="segmented flex gap-0.5 rounded-md p-0.5" role="radiogroup" aria-label="Type">
                {KINDS.map((k) => (
                  <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} onClick={() => setKind(k.id)}
                    className={segment(kind === k.id)}>
                    {k.label}
                  </button>
                ))}
              </div>}
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} maxLength={TOOL_FEEDBACK_MAX}
                placeholder={targets ? "For example: the images are missing, or the dates came in empty" : KINDS.find((k) => k.id === kind)?.hint} className={inputClass + " resize-none"} aria-label="Message" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} autoComplete="email"
                placeholder="Email, only if you want a reply" className={inputClass} aria-label="Email (optional)" />
              {/* Left empty by people; scripts that fill every field give themselves away. */}
              <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
              {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <span className="min-w-0 text-micro text-muted-foreground">Only this message is sent. Your file and its content are not attached.</span>
                <Btn onClick={() => void submit()} disabled={busy}>{busy ? "Sending…" : "Send"}</Btn>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
  );
}

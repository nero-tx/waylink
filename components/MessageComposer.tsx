"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  ArrowUp,
  Loader2,
  Lock,
  MessageSquare,
  ShieldAlert,
  Hourglass,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { ReopenTicketDialog } from "@/app/account/_components/ReopenTicketDialog";

const MAX_LENGTH = 4000;
const COUNTER_FROM = 3000;
const AUTO_WAIT_KEY = "support:admin-auto-wait";

export type SendInput = {
  content: string;
  internal: boolean;
  waitForCustomer?: boolean;
};

type ComposerProps = {
  ticketId: string;
  ticketUserId: string;
  assignedId: string | null;
  role: "admin" | "customer";
  closed: boolean;
  onSend: (input: SendInput) => Promise<boolean>;
};

const sanitize = (v: string) =>
  v
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(
      /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B\u202A-\u202E]/g,
      "",
    )
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();

export function MessageComposer({
  ticketId,
  ticketUserId,
  assignedId,
  role,
  closed,
  onSend,
}: ComposerProps) {
  const [isPending, startTransition] = useTransition();
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [autoWait, setAutoWait] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const sendingRef = useRef(false);
  const currentUserId = useAuthStore((s) => s.user?.id);

  const isAdmin = role === "admin";
  const isParticipant =
    !!currentUserId &&
    (currentUserId === ticketUserId || currentUserId === assignedId);

  // remember the admin's choice
  useEffect(() => {
    if (!isAdmin) return;
    try {
      setAutoWait(localStorage.getItem(AUTO_WAIT_KEY) === "1");
    } catch {}
  }, [isAdmin]);

  const toggleAutoWait = (v: boolean) => {
    setAutoWait(v);
    try {
      localStorage.setItem(AUTO_WAIT_KEY, v ? "1" : "0");
    } catch {}
  };

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [body]);

  //  Not a participant: composer is closed
  if (!isParticipant) {
    return (
      <Notice
        tone="danger"
        icon={<ShieldAlert className="size-5" />}
        title="You can't reply to this ticket"
        text="Only the ticket owner and the assigned agent can write messages."
      />
    );
  }

  if (closed) {
    return (
      <Notice
        tone="info"
        icon={<Lock className="size-5" />}
        title="This ticket is closed"
        text="Reopen this ticket to continue the conversation."
        action={<ReopenTicketDialog ticketId={ticketId} />}
      />
    );
  }

  // Prevent users from handling their own tickets.
  if (isAdmin && ticketUserId === currentUserId) {
    return (
      <Notice
        tone="warning"
        icon={<Lock className="size-5" />}
        title="You can't manage your own ticket"
        text="To maintain support integrity, you cannot handle a ticket you created."
      />
    );
  }

  const clean = sanitize(body);
  const canSend = clean.length > 0 && clean.length <= MAX_LENGTH && !isPending;
  const willSwitchStatus = isAdmin && autoWait && !internal;

  const send = () => {
    if (!canSend || sendingRef.current) return;
    sendingRef.current = true;

    startTransition(async () => {
      try {
        const ok = await onSend({
          content: clean,
          internal: isAdmin ? internal : false,
          waitForCustomer: willSwitchStatus,
        });
        if (!ok) return;
        setBody("");
        ref.current?.focus();
      } finally {
        sendingRef.current = false;
      }
    });
  };

  return (
    <div className="shrink-0 bg-background/95 px-3 pb-3 backdrop-blur-md sm:px-4">
      <div
        className={cn(
          "w-full overflow-hidden rounded-2xl border shadow-xs transition-colors duration-150",
          "focus-within:ring-2",
          internal
            ? "border-amber-500/40 bg-amber-500/5 focus-within:border-amber-500/60 focus-within:ring-amber-500/15"
            : "border-border bg-card focus-within:border-primary/50 focus-within:ring-primary/10",
        )}
      >
        {internal && (
          <div className="flex items-center gap-1.5 border-b border-amber-500/20 bg-amber-500/10 px-4 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
            <Lock className="size-3" /> Internal note, the customer can't see
            this
          </div>
        )}

        <Textarea
          ref={ref}
          dir="auto"
          value={body}
          maxLength={MAX_LENGTH + 500}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          disabled={isPending}
          aria-label={internal ? "Internal note" : "Message"}
          placeholder={
            internal ? "Add an internal staff note…" : "Write your message…"
          }
          className="max-h-44 min-h-11 resize-none rounded-none border-0 bg-transparent px-4 py-3 text-sm leading-relaxed shadow-none placeholder:text-muted-foreground/60 focus-visible:ring-0"
        />

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border/50 px-3 py-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {isAdmin && (
              <div
                role="group"
                aria-label="Message type"
                className="inline-flex items-center gap-1 rounded-lg border border-border/60 bg-muted/40 p-1"
              >
                <ModeButton
                  active={!internal}
                  onClick={() => setInternal(false)}
                >
                  <MessageSquare className="size-3.5" /> Public
                </ModeButton>
                <ModeButton
                  active={internal}
                  tone="amber"
                  onClick={() => setInternal(true)}
                >
                  <Lock className="size-3.5" /> Internal
                </ModeButton>
              </div>
            )}

            {isAdmin && !internal && (
              <label
                className={cn(
                  "inline-flex cursor-pointer select-none items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                  autoWait
                    ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                    : "border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground",
                )}
              >
                <Hourglass className="size-3.5" />
                Set to “Waiting for customer”
                <Switch
                  checked={autoWait}
                  onCheckedChange={toggleAutoWait}
                  className="scale-75"
                  aria-label="Automatically set status to waiting for customer after sending"
                />
              </label>
            )}

            <p className="hidden items-center gap-1.5 text-[11px] text-muted-foreground/80 lg:flex">
              <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                Enter
              </kbd>
              send
              <span className="text-muted-foreground/40">·</span>
              <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                Shift + Enter
              </kbd>
              new line
            </p>
          </div>

          <div className="ms-auto flex shrink-0 items-center gap-3">
            {clean.length >= COUNTER_FROM && (
              <span
                aria-live="polite"
                className={cn(
                  "text-xs tabular-nums",
                  clean.length > MAX_LENGTH
                    ? "font-medium text-destructive"
                    : clean.length >= MAX_LENGTH * 0.9
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-muted-foreground",
                )}
              >
                {clean.length}/{MAX_LENGTH}
              </span>
            )}

            <Button
              type="button"
              size="icon"
              onClick={send}
              disabled={!canSend}
              aria-label={internal ? "Add internal note" : "Send message"}
              className={cn(
                "size-9 rounded-full shadow-sm transition-all duration-150 active:scale-95",
                internal
                  ? "bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-black dark:hover:bg-amber-400"
                  : willSwitchStatus
                    ? "bg-sky-600 text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-black dark:hover:bg-sky-400"
                    : "bg-primary text-primary-foreground hover:bg-primary/90",
                !canSend && "cursor-not-allowed opacity-40",
              )}
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ArrowUp className="size-4" strokeWidth={2.5} />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ModeButton({
  active,
  tone,
  onClick,
  children,
}: {
  active: boolean;
  tone?: "amber";
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
        active
          ? tone === "amber"
            ? "bg-amber-500/15 text-amber-700 shadow-xs dark:text-amber-300"
            : "bg-background text-foreground shadow-xs"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

type NoticeTone = "info" | "warning" | "danger";

const toneStyles: Record<NoticeTone, { box: string; icon: string }> = {
  info: {
    box: "border-blue-500/30 bg-blue-500/5",
    icon: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  warning: {
    box: "border-amber-500/30 bg-amber-500/5",
    icon: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  danger: {
    box: "border-destructive/30 bg-destructive/5",
    icon: "bg-destructive/10 text-destructive",
  },
};

function Notice({
  tone,
  icon,
  title,
  text,
  action,
}: {
  tone: NoticeTone;
  icon: React.ReactNode;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  const styles = toneStyles[tone];

  return (
    <div className="shrink-0 border-t border-border/70 bg-card/60 p-3 backdrop-blur-md sm:p-4">
      <div
        role={tone === "danger" ? "alert" : "status"}
        className={cn(
          "flex w-full flex-col items-center justify-between gap-3 rounded-xl border px-4 py-3.5 sm:flex-row",
          styles.box,
        )}
      >
        <div className="flex items-center gap-2.5">
          <div className={cn("shrink-0 rounded-lg p-2", styles.icon)}>
            {icon}
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">{title}</p>
            <p className="text-xs text-muted-foreground">{text}</p>
          </div>
        </div>
        {action}
      </div>
    </div>
  );
}

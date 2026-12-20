"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  Copy,
  Loader2,
  Lock,
  MessageSquareText,
  MoreHorizontal,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatTicketDate } from "@/lib/utils";
import { initials } from "@/lib/helpers";
import type { SupportMessage } from "@/lib/all-types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthStore } from "@/stores/auth.store";

type MessageRole = "customer" | "admin";

/** Where a message sits inside a run of consecutive messages from one sender. */
type RunPosition = "single" | "first" | "middle" | "last";

type DayGroup = {
  key: string;
  date: Date;
  items: { message: SupportMessage; position: RunPosition }[];
};

/** Messages from the same sender closer than this share one visual run. */
const RUN_GAP_MS = 5 * 60 * 1000;

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

function formatDayLabel(date: Date) {
  const diffDays = Math.round(
    (startOfDay(new Date()).getTime() - startOfDay(date).getTime()) /
      86_400_000,
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays < 7) {
    return date.toLocaleDateString(undefined, { weekday: "long" });
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year:
      date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
}

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

const formatMessageTime = (date: Date) => timeFormatter.format(date);

function sameRun(a: SupportMessage, b: SupportMessage) {
  return (
    a.author.id === b.author.id &&
    Boolean(a.isInternal) === Boolean(b.isInternal) &&
    b.createdAt.getTime() - a.createdAt.getTime() < RUN_GAP_MS
  );
}

/**
 * Sorts messages, buckets them by local day, and marks each message's position
 * inside its run so the UI can show the name/avatar once and join the bubbles.
 */
function buildDayGroups(messages: SupportMessage[]): DayGroup[] {
  const buckets: { key: string; date: Date; messages: SupportMessage[] }[] = [];

  for (const message of messages) {
    const key = dayKey(message.createdAt);
    const last = buckets[buckets.length - 1];

    if (last && last.key === key) last.messages.push(message);
    else buckets.push({ key, date: message.createdAt, messages: [message] });
  }

  return buckets.map(({ key, date, messages: day }) => ({
    key,
    date,
    items: day.map((message, i) => {
      const joinsPrev = i > 0 && sameRun(day[i - 1], message);
      const joinsNext = i < day.length - 1 && sameRun(message, day[i + 1]);

      const position: RunPosition = joinsPrev
        ? joinsNext
          ? "middle"
          : "last"
        : joinsNext
          ? "first"
          : "single";

      return { message, position };
    }),
  }));
}

// Styles
const roleStyles: Record<
  MessageRole,
  {
    label: string | null;
    icon: React.ComponentType<{ className?: string }> | null;
    name: string;
    badge: string;
    avatar: string;
    bubbleOwn: string;
    bubbleOther: string;
  }
> = {
  customer: {
    label: null,
    icon: null,
    name: "text-sky-500",
    badge: "",
    avatar: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    bubbleOwn: "bg-blue-700 text-white dark:bg-blue-800",
    bubbleOther: "bg-chat-theirs text-chat-theirs-fg",
  },
  admin: {
    label: "Admin",
    icon: ShieldCheck,
    name: "text-amber-500",
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    avatar:
      "bg-amber-500/10 text-amber-600 ring-2 ring-amber-500/40 dark:text-amber-400",
    bubbleOwn: "bg-amber-700 text-white dark:bg-amber-800",
    bubbleOther: "border border-amber-500/30 bg-amber-500/10 text-foreground",
  },
};

const bubbleCorners: Record<"own" | "other", Record<RunPosition, string>> = {
  own: {
    single: "rounded-ee-sm",
    first: "rounded-ee-md",
    middle: "rounded-e-md",
    last: "rounded-se-md rounded-ee-sm",
  },
  other: {
    single: "rounded-es-sm",
    first: "rounded-es-md",
    middle: "rounded-s-md",
    last: "rounded-ss-md rounded-es-sm",
  },
};

function DateSeparator({ date }: { date: Date }) {
  return (
    <div className="pointer-events-none sticky top-2 z-10 flex justify-center py-2">
      <time
        dateTime={dayKey(date)}
        title={date.toLocaleDateString(undefined, { dateStyle: "full" })}
        className="pointer-events-auto rounded-full border bg-background/90 px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur"
      >
        {formatDayLabel(date)}
      </time>
    </div>
  );
}

type MessageItemProps = {
  message: SupportMessage;
  position: RunPosition;
  role: MessageRole;
  readOnly?: boolean;
  onEdit: (messageId: string, body: string) => Promise<boolean>;
  onRequestDelete: (message: SupportMessage) => void;
};

type MessageGroupProps = {
  group: DayGroup;
  readOnly?: boolean;
  role: MessageRole;
  onEdit: MessageItemProps["onEdit"];
  onRequestDelete: MessageItemProps["onRequestDelete"];
};

type SupportMessageListProps = {
  messages: SupportMessage[];
  readOnly?: boolean;
  onEdit: (messageId: string, body: string) => Promise<boolean>;
  onDelete: (messageId: string) => Promise<boolean>;
  className?: string;
  role?: MessageRole;
};

const SupportMessageItem = memo(function SupportMessageItem({
  message,
  position,
  role,
  readOnly = false,
  onEdit,
  onRequestDelete,
}: MessageItemProps) {
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(message.body);
  const editRef = useRef<HTMLTextAreaElement>(null);
  const user = useAuthStore((s) => s.user);

  const isOwn= message.authorId === user?.id;


  const canAct = isOwn && !readOnly;
  const startsRun = position === "single" || position === "first";
  const endsRun = position === "single" || position === "last";
  const wasEdited =
    message.updatedAt.getTime() - message.createdAt.getTime() > 1000;

  const styles = roleStyles[role];
  const RoleIcon = styles.icon;
  const metaColor = message.isInternal
    ? "text-chat-note-fg/70"
    : isOwn
      ? "text-white/70"
      : "text-muted-foreground";

  useEffect(() => {
    if (!isEditing) return;
    const el = editRef.current;
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, [isEditing]);

  const startEdit = () => {
    setDraft(message.body);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setDraft(message.body);
    setIsEditing(false);
  };

  const saveEdit = () => {
    const next = draft.trim();

    if (!next || next === message.body || isPending) {
      setIsEditing(false);
      return;
    }

    startTransition(async () => {
      const updated = await onEdit(message.id, next);
      if (updated) setIsEditing(false);
    });
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.body);
      toast.success("Message text copied to your clipboard.");
    } catch {
      toast.info("Couldn't copy message", {
        description: "Your browser doesn't allow clipboard access.",
      });
    }
  };

  return (
    <article
      className={cn(
        "group flex items-end gap-2.5",
        startsRun ? "mt-3 first:mt-0" : "mt-0.5",
        isOwn && "flex-row-reverse",
      )}
      aria-label={`Message from ${message.author.name}`}
    >
      {endsRun ? (
        <Avatar className="size-8 shrink-0">
          {message.author.image && (
            <AvatarImage src={message.author.image} alt="" />
          )}
          <AvatarFallback className={cn("text-xs", styles.avatar)}>
            {initials(message.author.name)}
          </AvatarFallback>
        </Avatar>
      ) : (
        <div className="size-8 shrink-0" aria-hidden />
      )}

      <div
        className={cn(
          "flex max-w-[min(34rem,80%)] flex-col gap-1",
          isOwn && "items-end",
        )}
      >
        {startsRun && (
          <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
            <span className={cn("font-medium", styles.name)}>
              {isOwn ? "You" : message.author.name}
            </span>

            {styles.label && RoleIcon && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                  styles.badge,
                )}
              >
                <RoleIcon className="size-3" />
                {styles.label}
              </span>
            )}

            {message.isInternal && (
              <span className="inline-flex items-center gap-1 text-chat-note-fg">
                <Lock className="size-3" /> Internal note
              </span>
            )}
          </div>
        )}

        <div
          className={cn("flex items-end gap-1", isOwn && "flex-row-reverse")}
        >
          {isEditing ? (
            <div className="flex w-full min-w-64 flex-col gap-2 rounded-2xl border bg-background p-2 sm:min-w-96">
              <Textarea
                ref={editRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") cancelEdit();
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveEdit();
                }}
                rows={3}
                className="resize-none"
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={cancelEdit}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={saveEdit}
                  disabled={
                    !draft.trim() || draft.trim() === message.body || isPending
                  }
                >
                  {isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save changes"
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div
              className={cn(
                "flow-root whitespace-pre-wrap wrap-break-word px-4 py-2.5 text-sm leading-relaxed",
                "rounded-2xl shadow-xs",
                bubbleCorners[isOwn ? "own" : "other"][position],
                message.isInternal
                  ? "border border-dashed border-chat-note-border bg-chat-note text-chat-note-fg shadow-none"
                  : isOwn
                    ? styles.bubbleOwn
                    : styles.bubbleOther,
              )}
            >
              {message.body}
              <span
                className={cn(
                  "float-right ml-3 mt-2 inline-flex select-none items-center gap-1 text-[10px] leading-none",
                  metaColor,
                )}
              >
                {message.isInternal && <Lock className="size-2.5" />}
                {wasEdited && <span>edited</span>}
                <time
                  dateTime={message.createdAt.toISOString()}
                  title={formatTicketDate(message.createdAt)}
                >
                  {formatMessageTime(message.createdAt)}
                </time>
              </span>
            </div>
          )}

          {!isEditing && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Message actions"
                  className="size-7 shrink-0 opacity-100 transition-opacity data-[state=open]:opacity-100 md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align={isOwn ? "end" : "start"}>
                {canAct && (
                  <DropdownMenuItem onSelect={startEdit}>
                    <Pencil className="size-4" /> Edit message
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={copyMessage}>
                  <Copy className="size-4" />
                  Copy
                </DropdownMenuItem>
                {canAct && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() => onRequestDelete(message)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="size-4 text-destructive" /> Delete
                      message
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </article>
  );
});

function MessageGroup({
  group,
  readOnly,
  onEdit,
  onRequestDelete,
  role,
}: MessageGroupProps) {
  return (
    <section aria-label={formatDayLabel(group.date)} className="flex flex-col">
      <DateSeparator date={group.date} />

      {group.items.map(({ message, position }) => (
        <SupportMessageItem
          key={message.id}
          message={message}
          position={position}
          role={role}
          readOnly={readOnly}
          onEdit={onEdit}
          onRequestDelete={onRequestDelete}
        />
      ))}
    </section>
  );
}

export function SupportMessageList({
  messages,
  readOnly = false,
  onEdit,
  onDelete,
  className,
  role = "customer",
}: SupportMessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);

  const [toDelete, setToDelete] = useState<SupportMessage | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const groups = useMemo(() => buildDayGroups(messages), [messages]);

  const lastItem = groups.at(-1)?.items.at(-1)?.message;
  const lastMessageId = lastItem?.id;
  const lastAuthorId = lastItem?.author.id;

  // Open the thread at the latest message.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  useEffect(() => {
    if (!lastMessageId) return;
    if (!stickToBottomRef.current) return;

    const el = scrollRef.current;
    el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [lastMessageId, lastAuthorId]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }, []);

  const confirmDelete = () => {
    if (!toDelete || isDeleting) return;

    startDelete(async () => {
      const deleted = await onDelete(toDelete.id);
      if (deleted) setToDelete(null);
    });
  };

  return (
    <>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4",
          className,
        )}
      >
        {groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground mb-3">
              <MessageSquareText className="size-6" />
            </div>
            <h3 className="font-semibold text-foreground text-sm">
              No messages yet
            </h3>
            <p className="mt-1 text-xs text-muted-foreground max-w-xs">
              Start the discussion by typing a message in the composer below.
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <MessageGroup
              key={group.key}
              group={group}
              readOnly={readOnly}
              onEdit={onEdit}
              onRequestDelete={setToDelete}
              role={role}
            />
          ))
        )}
      </div>

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this message?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be removed from the conversation for everyone. This can’t
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={(e) => {
                // Keep the dialog open until the delete finishes.
                e.preventDefault();
                confirmDelete();
              }}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete message"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

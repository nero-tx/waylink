"use client";

import { useState } from "react";
import {
  CircleCheck,
  CalendarDays,
  Clock3,
  Hash,
  MessageSquare,
  Building2,
  Lock,
  PanelRight,
  Copy,
  Check,
  UserCheck,
  AlertCircle,
  Clock,
  AlertTriangle,
  List,
} from "lucide-react";
import type { SupportTicketConversation } from "@/lib/all-types";
import { Button } from "@/components/ui/button";
import {
  RenderCategoryBadge,
  RenderPriorityBadge,
  RenderStatusPill,
} from "./SupportElements";
import { cn, formatTicketDate } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/helpers";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ReopenTicketDialog } from "./ReopenTicketDialog";
import { TicketStatusActions } from "./ChangeStatusButton";
import { useAuthStore } from "@/stores/auth.store";

type Ticket = SupportTicketConversation["ticket"];

type TicketTopBarProps = {
  ticket: Ticket;
  showDetails?: boolean;
  onToggleDetails?: () => void;
  setShowTickets?: (v: boolean) => void;
};

export function TicketTopBar({
  ticket,
  showDetails,
  onToggleDetails,
  setShowTickets,
}: TicketTopBarProps) {
  const isClosed = ticket.status === "closed";

  return (
    <div className="shrink-0 border-b border-border/70 bg-card/40 backdrop-blur-md px-3 sm:px-5 py-2.5 sm:py-3 transition-colors">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-muted/80 text-foreground/80 border border-border/60 shrink-0">
                #{ticket.ticketNumber}
              </span>
              <RenderStatusPill
                status={ticket.status}
                className="hidden sm:inline-flex text-xs py-0 h-5"
              />
              <RenderPriorityBadge priority={ticket.priority} />
            </div>
            <h1
              className="truncate text-sm sm:text-base font-semibold text-foreground tracking-tight mt-0.5"
              title={ticket.subject}
            >
              {ticket.subject}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <TicketStatusActions ticket={ticket} size="default" />
          {isClosed && <ReopenTicketDialog ticketId={ticket.id} />}

          {onToggleDetails && (
            <Button
              variant={showDetails ? "secondary" : "outline"}
              onClick={onToggleDetails}
              className={cn(
                "gap-1.5 text-xs cursor-pointer transition-all lg:hidden rounded-full aspect-square md:aspect-auto",
                showDetails && "bg-accent text-accent-foreground shadow-2xs",
              )}
              title="Toggle ticket details panel"
            >
              <PanelRight className="size-3.5" />
              <span className="hidden md:inline">Details</span>
            </Button>
          )}

          {setShowTickets && (
            <Button
              onClick={() => setShowTickets(true)}
              className="gap-1.5 text-xs cursor-pointer transition-all rounded-full aspect-square md:aspect-auto"
              title="Toggle ticket details panel"
            >
              <List className="size-3.5" />
              <span className="hidden md:inline">Tickets</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function TicketDetailsPanel({
  ticket,
  hideAlerts,
}: {
  ticket: Ticket;
  hideAlerts?: boolean;
}) {
  const user = useAuthStore((s) => s.user);
  const [copied, setCopied] = useState(false);

  const copyTicketNumber = () => {
    navigator.clipboard.writeText(`#${ticket.ticketNumber}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const alert =
    ticket.status === "resolved" ||
    ticket.status === "closed" ||
    ticket.status === "waiting_on_customer";

  return (
    <ScrollArea className="h-full min-h-0 flex-1 bg-card/20">
      <div className="space-y-3 p-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Hash className="size-4 text-primary" />
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Ticket Details
            </h2>
          </div>
        </div>

        {alert && (
          <div
            className={cn(
              "flex items-start gap-3 rounded-xl border px-4 py-3",
              ticket.status === "resolved"
                ? "border-amber-500/20 bg-amber-500/5 text-amber-700 dark:border-amber-500/15 dark:bg-amber-500/10 dark:text-amber-400"
                : ticket.status === "waiting_on_customer"
                  ? "border-sky-500/20 bg-sky-500/5 text-sky-700 dark:border-sky-500/15 dark:bg-sky-500/10 dark:text-sky-400"
                  : "border-border bg-muted/50 text-muted-foreground",
            )}
          >
            {ticket.status === "resolved" ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
            ) : ticket.status === "waiting_on_customer" ? (
              <Clock className="mt-0.5 size-4 shrink-0" />
            ) : (
              <Lock className="mt-0.5 size-4 shrink-0" />
            )}

            <div className="space-y-0.5">
              <p className="text-sm font-medium">
                {ticket.status === "resolved"
                  ? "Ticket resolved"
                  : ticket.status === "waiting_on_customer"
                    ? "Waiting for your response"
                    : "Ticket closed"}
              </p>

              <p
                className={cn(
                  "text-xs leading-relaxed",
                  ticket.status === "resolved"
                    ? "text-amber-700/80 dark:text-amber-400/80"
                    : ticket.status === "waiting_on_customer"
                      ? "text-sky-700/80 dark:text-sky-400/80"
                      : "text-muted-foreground",
                )}
              >
                {ticket.status === "resolved"
                  ? "This ticket will automatically close in 72 hours if no further action is taken."
                  : ticket.status === "waiting_on_customer"
                    ? "We need additional information from you to continue working on this ticket. Reply to this message when you're ready."
                    : "No further actions can be added to this ticket. If you need further assistance or want to take another action, reopen the ticket."}
              </p>
            </div>
          </div>
        )}

        {/* Ticket Identity & Status Card */}
        <div className="rounded-xl border border-border/70 bg-card/60 p-3.5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Ticket ID
            </span>
            <button
              type="button"
              onClick={copyTicketNumber}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-muted/80 text-foreground border border-border/60 hover:bg-muted transition-colors cursor-pointer"
              title="Click to copy ticket number"
            >
              #{ticket.ticketNumber}
              {copied ? (
                <Check className="size-3 text-emerald-500" />
              ) : (
                <Copy className="size-3 text-muted-foreground" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border/40">
            <span className="text-xs font-medium text-muted-foreground">
              Status
            </span>
            <RenderStatusPill
              status={ticket.status}
              className="text-xs py-0 h-5"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border/40">
            <span className="text-xs font-medium text-muted-foreground">
              Priority
            </span>
            <RenderPriorityBadge priority={ticket.priority} />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border/40">
            <span className="text-xs font-medium text-muted-foreground">
              Category
            </span>
            <RenderCategoryBadge category={ticket.category} />
          </div>
        </div>

        {/* Assignment & Provider Card */}
        <div className="rounded-xl border border-border/70 bg-card/60 p-3.5 space-y-3 shadow-2xs">
          <span className="text-xs font-medium text-muted-foreground block">
            Support Contact
          </span>

          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="size-9 shrink-0 rounded-xl ring-2 ring-border/50">
              {ticket.assignee?.image && (
                <AvatarImage
                  src={ticket.assignee.image}
                  alt={ticket.assignee.name}
                  className="rounded-xl object-cover"
                />
              )}
              <AvatarFallback className="rounded-xl bg-primary/10 text-primary text-xs font-bold">
                {ticket.assignee ? initials(ticket.assignee.name) : "?"}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {ticket.assignee?.name ?? "Unassigned"}
                </p>

                {user?.id === ticket.assignee?.id && (
                  <span className="shrink-0 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 ring-1 ring-inset ring-emerald-500/20">
                    YOU
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "size-1.5 rounded-full shrink-0",
                    ticket.assignee ? "bg-emerald-500" : "bg-amber-500",
                  )}
                />
                <p
                  className={cn(
                    "text-[11px] font-medium",
                    ticket.assignee
                      ? "text-muted-foreground"
                      : "text-amber-600 dark:text-amber-500",
                  )}
                >
                  {ticket.assignee
                    ? "Assigned specialist"
                    : "Awaiting assignment"}
                </p>
              </div>
            </div>
          </div>

          {ticket.provider && (
            <div className="flex items-center gap-2.5 pt-2 border-t border-border/40">
              <div className="size-8 rounded-full bg-secondary/80 flex items-center justify-center shrink-0 text-muted-foreground">
                <Building2 className="size-4 text-indigo-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground truncate">
                  {ticket.provider.name}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Service Provider
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Activity Timeline Card */}
        <div className="rounded-xl border border-border/70 bg-card/60 p-3.5 space-y-2.5 shadow-2xs">
          <span className="text-xs font-medium text-muted-foreground block">
            Activity
          </span>

          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <CalendarDays className="size-3.5" /> Opened
            </span>
            <span className="font-medium text-foreground">
              {formatTicketDate(ticket.createdAt)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs pt-1.5 border-t border-border/40">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Clock3 className="size-3.5 text-amber-500" /> Last message
            </span>
            <span className="font-medium text-foreground">
              {formatTicketDate(ticket.lastMessageAt)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs pt-1.5 border-t border-border/40">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <MessageSquare className="size-3.5 text-blue-500" /> Messages
            </span>
            <span className="font-medium text-foreground">
              {ticket.messageCount ?? 0}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs pt-1.5 border-t border-border/40">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <UserCheck className="size-3.5 text-emerald-500" /> Staff replied
            </span>
            <span
              className={cn(
                "font-medium",
                ticket.hasStaffReply
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground",
              )}
            >
              {ticket.hasStaffReply ? "Yes" : "Not yet"}
            </span>
          </div>

          {ticket.closedAt && (
            <div className="flex items-center justify-between text-xs pt-1.5 border-t border-border/40">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <CircleCheck className="size-3.5 text-rose-500" /> Closed
              </span>
              <span className="font-medium text-foreground">
                {formatTicketDate(ticket.closedAt)}
              </span>
            </div>
          )}
        </div>

        {!hideAlerts && (
          <Alert
            variant="default"
            className="border-amber-500/30 bg-amber-500/5"
          >
            <AlertTriangle className="size-4 text-amber-500" />

            <AlertTitle>Message history mismatch</AlertTitle>

            <AlertDescription className="text-muted-foreground">
              The last message timestamp doesn't match the recorded timestamp.
              This may indicate that a message has been deleted from this
              conversation.
            </AlertDescription>
          </Alert>
        )}
      </div>
    </ScrollArea>
  );
}

const Bubble = ({
  mine,
  lines,
}: {
  mine?: boolean;
  lines: string[]; // tailwind width classes, one per line
}) => (
  <div
    className={cn(
      "flex items-end gap-3",
      mine ? "justify-end" : "justify-start",
    )}
  >
    {!mine && <Skeleton className="size-8 shrink-0 rounded-full" />}

    <div
      className={cn(
        "flex max-w-[75%] flex-col gap-2 rounded-2xl p-4",
        mine ? "rounded-br-md bg-primary/5" : "rounded-bl-md bg-muted/50",
      )}
    >
      {lines.map((w, i) => (
        <Skeleton key={i} className={cn("h-3 max-w-full", w)} />
      ))}
    </div>

    {mine && <Skeleton className="size-8 shrink-0 rounded-full" />}
  </div>
);

const Row = ({
  labelW = "w-14",
  valueW = "w-16",
  pill,
}: {
  labelW?: string;
  valueW?: string;
  pill?: boolean;
}) => (
  <div className="flex items-center justify-between">
    <Skeleton className={cn("h-3", labelW)} />
    <Skeleton
      className={cn(pill ? "h-5 rounded-full" : "h-4 rounded-md", valueW)}
    />
  </div>
);

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-3 rounded-xl border border-border/70 bg-card/60 p-3.5 shadow-2xs [&>*:not(:first-child)]:border-t [&>*:not(:first-child)]:border-border/40 [&>*:not(:first-child)]:pt-2">
    {children}
  </div>
);

function DetailsPanelSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {/* header */}
      <div className="flex items-center gap-2 border-b border-border/50 pb-2">
        <Skeleton className="size-4 rounded" />
        <Skeleton className="h-4 w-24" />
      </div>

      {/* identity & status */}
      <Card>
        <Row valueW="w-20" />
        <Row labelW="w-10" valueW="w-20" pill />
        <Row labelW="w-12" valueW="w-16" pill />
        <Row labelW="w-14" valueW="w-24" pill />
      </Card>

      {/* support contact */}
      <Card>
        <Skeleton className="h-3 w-24" />
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-2.5 w-16" />
          </div>
        </div>
      </Card>

      {/* activity */}
      <Card>
        <Skeleton className="h-3 w-14" />
        <Row labelW="w-16" valueW="w-24" />
        <Row labelW="w-24" valueW="w-24" />
        <Row labelW="w-20" valueW="w-6" />
        <Row labelW="w-24" valueW="w-10" />
      </Card>
    </div>
  );
}

export function SupportConversationSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label="Loading conversation"
      className="relative flex h-full w-full flex-col overflow-hidden bg-background"
    >
      {/* top bar */}
      <div className="flex shrink-0 items-center justify-between border-b px-4 py-3 sm:px-5">
        <div className="space-y-2 min-w-0">
          <Skeleton className="h-4 w-40 sm:w-56" />
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
          <Skeleton className="size-8 rounded-lg" />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* conversation column */}
        <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col justify-end gap-6 overflow-hidden px-4 py-5 sm:px-6">
            <Bubble lines={["w-56", "w-44", "w-20"]} />
            <Bubble mine lines={["w-40", "w-28"]} />
            <Bubble lines={["w-64", "w-48"]} />
            <Bubble mine lines={["w-52"]} />
            <Bubble lines={["w-56", "w-36", "w-24"]} />
          </div>

          {/* composer */}
          <div className="shrink-0 border-t p-4">
            <div className="flex items-end gap-3 rounded-xl border bg-muted/20 p-3">
              <Skeleton className="h-10 flex-1 rounded-lg" />
              <Skeleton className="size-10 shrink-0 rounded-lg" />
            </div>
          </div>
        </section>

        {/* details sidebar (desktop only, same classes as the real aside) */}
        <aside className="hidden h-full w-80 shrink-0 overflow-hidden border-s border-border/70 bg-card/30 lg:block">
          <DetailsPanelSkeleton />
        </aside>
      </div>

      <span className="sr-only">Loading conversation…</span>
    </div>
  );
}

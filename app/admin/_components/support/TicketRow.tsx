"use client";

import Link from "next/link";
import { memo, useCallback, useState, useTransition } from "react";
import {
  Loader2,
  Trash2,
  MessageSquare,
  UserCheck,
  UserPlus,
  LucideIcon,
  CircleDot,
  Clock,
  Hourglass,
  CheckCircle2,
  AlertTriangle,
  MessagesSquare,
  Ticket,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { useSupportStore } from "@/stores/support.store";
import { SupportStatus, SupportTicket } from "@/lib/all-types";
import { deleteSupportTicket } from "@/actions/support.action";
import { cn, formatTicketDate } from "@/lib/utils";
import {
  RenderCategoryBadge,
  RenderPriorityBadge,
  RenderStatusPill,
} from "@/app/account/_components/SupportElements";
import { initials } from "@/lib/helpers";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AssignTicketDialog from "./AssignTicketDialog";

type UserAvatar = { id: string; name: string; image?: string | null };

type AdminSupportTicket = SupportTicket & {
  user?: UserAvatar;
  assignee?: UserAvatar;
};

const STATUS_ICON: Record<
  SupportStatus,
  { icon: LucideIcon; className: string }
> = {
  open: { icon: CircleDot, className: "text-blue-600 dark:text-blue-400" },
  in_progress: { icon: Clock, className: "text-amber-600 dark:text-amber-400" },
  waiting_on_customer: {
    icon: Hourglass,
    className: "text-sky-600 dark:text-sky-400",
  },
  resolved: {
    icon: CheckCircle2,
    className: "text-emerald-600 dark:text-emerald-400",
  },
  closed: { icon: CheckCircle2, className: "text-muted-foreground" },
};

const Dot = () => <span aria-hidden>•</span>;

function AssigneeAvatar({
  name,
  image,
  className,
}: {
  name: string;
  image?: string | null;
  className?: string;
}) {
  return (
    <Avatar className={cn("shrink-0", className)}>
      {image && <AvatarImage src={image} alt={name} />}
      <AvatarFallback className="bg-blue-600 text-xs font-semibold text-white dark:bg-blue-500">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

function AssigneeCell({ assignee }: { assignee?: UserAvatar | null }) {
  if (!assignee) {
    return (
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400"
        >
          <UserPlus className="size-4" />
        </span>

        <div className="min-w-0">
          <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
            Unassigned
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Awaiting assignment
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <AssigneeAvatar
        name={assignee.name}
        image={assignee.image}
        className="size-8 ring-2 ring-background"
      />

      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">
          {assignee.name}
        </p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Assigned
        </p>
      </div>
    </div>
  );
}

function AssigneeLine({ assignee }: { assignee?: UserAvatar | null }) {
  return (
    <div className="col-span-full flex items-center gap-2 text-xs lg:hidden">
      {assignee ? (
        <>
          <AssigneeAvatar
            name={assignee.name}
            image={assignee.image}
            className="size-6 text-[10px]"
          />
          <span className="text-muted-foreground">
            Assigned to{" "}
            <span className="font-medium text-foreground">{assignee.name}</span>
          </span>
        </>
      ) : (
        <span className="font-medium text-blue-600 dark:text-blue-400">
          Unassigned
        </span>
      )}
    </div>
  );
}

interface DeleteTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: AdminSupportTicket;
  isPending: boolean;
  onConfirm: () => void;
}

function DeleteTicketDialog({
  open,
  onOpenChange,
  ticket,
  isPending,
  onConfirm,
}: DeleteTicketDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) onOpenChange(next);
      }}
    >
      <AlertDialogContent className="gap-5 sm:max-w-md">
        <AlertDialogHeader>
          <div className="flex size-12 items-center justify-center rounded-xl border border-destructive/20 bg-destructive/10 text-destructive">
            <AlertTriangle className="size-6" />
          </div>

          <AlertDialogTitle className="text-lg">
            Delete support ticket?
          </AlertDialogTitle>

          <AlertDialogDescription className="text-sm leading-relaxed">
            You&apos;re about to permanently delete this support issue and its
            entire conversation. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3.5">
          <div className="flex items-start gap-3">
            <Ticket className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-medium">Support issue</p>
              <p className="wrap-break-word text-xs leading-relaxed text-muted-foreground">
                #{ticket.ticketNumber} · {ticket.subject}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MessagesSquare className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Entire message history</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                All messages, replies, and conversation history associated with
                this ticket will be permanently removed.
              </p>
            </div>
          </div>
        </div>

        <AlertDialogFooter className="gap-2 sm:gap-2">
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>

          <AlertDialogAction
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="size-4" />
                Delete permanently
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function TicketRow({ ticket }: { ticket: AdminSupportTicket }) {
  const [isPending, startTransition] = useTransition();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [open, setOpen] = useState(false);

  const removeTicket = useSupportStore((s) => s.removeTicket);
  const updateCounts = useSupportStore((s) => s.updateCounts);
  const updateTicket = useSupportStore((s) => s.updateTicket);

  const { icon: StatusIcon, className: iconClass } = STATUS_ICON[ticket.status];
  const href = `/admin/support_center/${ticket.id}`;
  const assignee = ticket.assignee;

  const handleDelete = useCallback(() => {
    if (isPending) return;

    startTransition(async () => {
      try {
        // chnage this later to allow admin to remove ticket by some rules.
        const result = await deleteSupportTicket("user", ticket.id);
        if (!result.success) throw new Error(result.message);

        setDeleteDialogOpen(false);
        removeTicket(ticket.id);
        updateCounts(ticket.status, "remove");
        toast.success("Ticket deleted successfully.");
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Couldn't delete the ticket.",
        );
      }
    });
  }, [isPending, ticket.id, ticket.status, removeTicket, updateCounts]);

  return (
    <li
      className={cn(
        "group list-none border-b border-border/60 transition-opacity last:border-b-0",
        isPending && "pointer-events-none opacity-50",
      )}
      aria-busy={isPending}
    >
      <div
        className={cn(
          "grid items-center gap-x-4 gap-y-3 px-4 py-3.5 transition-colors hover:bg-blue-500/5",
          // main | actions
          "grid-cols-[minmax(0,1fr)_auto]",
          // main | assignee | actions
          "lg:grid-cols-[minmax(0,1fr)_200px_auto]",
        )}
      >
        {/* Main */}
        <div className="flex min-w-0 items-start gap-3">
          {isPending ? (
            <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-muted-foreground" />
          ) : (
            <StatusIcon className={cn("mt-0.5 size-4 shrink-0", iconClass)} />
          )}

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={href}
                aria-disabled={isPending}
                className="min-w-0 max-w-full truncate text-sm font-semibold leading-snug decoration-blue-600/50 underline-offset-4 transition-colors hover:text-blue-700 hover:underline dark:decoration-blue-400/50 dark:hover:text-blue-400 sm:text-base"
              >
                {ticket.subject}
              </Link>
              <RenderCategoryBadge category={ticket.category} />
              <RenderStatusPill status={ticket.status} />
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="rounded bg-blue-500/10 px-1.5 py-0.5 font-mono text-blue-700 dark:text-blue-300">
                #{ticket.ticketNumber}
              </span>

              {ticket.user && (
                <>
                  <span className="font-medium text-foreground/80">
                    {ticket.user.name}
                  </span>
                  <Dot />
                </>
              )}

              <span>opened {formatTicketDate(ticket.createdAt)}</span>
              <Dot />
              <span>updated {formatTicketDate(ticket.lastMessageAt)}</span>
              <Dot />
              <RenderPriorityBadge priority={ticket.priority} />

              {ticket.messageCount !== undefined && (
                <>
                  <Dot />
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="size-3.5" />
                    {ticket.messageCount}
                  </span>
                </>
              )}

              {ticket.hasStaffReply && (
                <>
                  <Dot />
                  <span className="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400">
                    <UserCheck className="size-3" />
                    Staff replied
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Assignee (lg+) */}
        <AssigneeCell assignee={assignee} />

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          {!assignee && (
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => setOpen(true)}
              className="gap-2 bg-blue-600 text-white shadow-none hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <UserPlus className="size-4" />
              <span className="hidden md:inline">Assign</span>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={isPending || ticket.status === "closed"}
            onClick={() => setDeleteDialogOpen(true)}
            aria-label={
              ticket.status === "closed"
                ? "No actions available"
                : "Delete ticket"
            }
            className={cn(
              "shadow-none",
              ticket.status === "closed"
                ? "cursor-not-allowed text-muted-foreground "
                : "border border-rose-500/20 bg-rose-500/10 text-rose-600 hover:border-rose-500/30 hover:bg-rose-500/15 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300",
            )}
          >
            {ticket.status === "closed" ? (
              <span>No action</span>
            ) : (
              <>
                <Trash2 className="size-4" />
                <span className="hidden md:inline">Delete</span>
              </>
            )}
          </Button>
        </div>

        {/* Assignee (below lg) */}
        <AssigneeLine assignee={assignee} />
      </div>

      <DeleteTicketDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        ticket={ticket}
        isPending={isPending}
        onConfirm={handleDelete}
      />

      <AssignTicketDialog
        open={open}
        onOpenChange={setOpen}
        ticket={{
          id: ticket.id,
          subject: ticket.subject,
          ticketNumber: ticket.ticketNumber,
        }}
        onAssigned={(id, assigneeId) =>
          updateTicket(id, { assigneeId, status: "in_progress" })
        }
      />
    </li>
  );
}

export default memo(TicketRow);

"use client";

import { useTransition } from "react";
import {
  Loader2,
  UserCheck,
  Ticket,
  MessageSquareReply,
  ListChecks,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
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
import { SupportTicket } from "@/lib/all-types";
import { assignTicketTo } from "@/actions/support.action";

type TicketSummary = Pick<SupportTicket, "id" | "ticketNumber" | "subject">;

interface AssignTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: TicketSummary | null;
  /** Called after a successful assignment: update your store / refresh the page. */
  onAssigned?: (ticketId: string, assigneeId: string) => void;
}

const NEXT_STEPS = [
  {
    icon: ListChecks,
    title: "It becomes your ticket",
    text: "The ticket is assigned to you and other admins will see you as the owner.",
  },
  {
    icon: MessageSquareReply,
    title: "You handle the conversation",
    text: "Open the ticket to read the history, reply to the customer, and update its status as you work on it.",
  },
  {
    icon: Undo2,
    title: "You can hand it off later",
    text: "If you can't finish it, it can be reassigned to another team member.",
  },
];

export function AssignTicketDialog({
  open,
  onOpenChange,
  ticket,
  onAssigned,
}: AssignTicketDialogProps) {
  const [isPending, startTransition] = useTransition();

  const handleConfirm = () => {
    if (!ticket || isPending) return;

    startTransition(async () => {
      try {
        const result = await assignTicketTo(ticket.id);
        if (!result.success || !result.data) {
          throw new Error(result.message ?? "Couldn't assign the ticket.");
        }

        const { assigneeId } = result.data;

        onAssigned?.(ticket.id, assigneeId);
        onOpenChange(false);
        toast.success(`Ticket #${ticket.ticketNumber} is now assigned to you.`);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Couldn't assign the ticket.",
        );
      }
    });
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) onOpenChange(next);
      }}
    >
      <AlertDialogContent className="gap-5 sm:max-w-md">
        <AlertDialogHeader>
          <div className="flex size-12 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <UserCheck className="size-6" />
          </div>

          <AlertDialogTitle className="text-lg">
            Assign this ticket to yourself?
          </AlertDialogTitle>

          <AlertDialogDescription className="text-sm leading-relaxed">
            You&apos;re about to take ownership of this support issue. Here is
            how it will work from here.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {/* Ticket being assigned */}
        {ticket && (
          <div className="flex items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3.5">
            <Ticket className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <div className="min-w-0 space-y-1">
              <p className="font-mono text-xs text-blue-700 dark:text-blue-300">
                #{ticket.ticketNumber}
              </p>
              <p className="wrap-break-word text-sm font-medium leading-snug">
                {ticket.subject}
              </p>
            </div>
          </div>
        )}

        {/* What happens next */}
        <ol className="space-y-3">
          {NEXT_STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex items-start gap-3">
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400"
              >
                <Icon className="size-3.5" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium">
                  <span className="sr-only">Step {i + 1}: </span>
                  {title}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {text}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <AlertDialogFooter className="gap-2 sm:gap-2">
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>

          <AlertDialogAction
            disabled={isPending || !ticket}
            onClick={(event) => {
              event.preventDefault();
              handleConfirm();
            }}
            className="bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Assigning...
              </>
            ) : (
              <>
                <UserCheck className="size-4" />
                Assign to me
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default AssignTicketDialog;

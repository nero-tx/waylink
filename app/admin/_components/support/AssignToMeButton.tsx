"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, UserCheck, UserRoundCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuthStore } from "@/stores/auth.store";
import { useSupportStore } from "@/stores/support.store";
import { assignTicketTo } from "@/actions/support.action";

type Props = {
  ticketId: string;
  assigneeId: string | null;
  disabled?: boolean;
  onSuccess?: (assigneeId: string) => void;
};

type TicketActor = "customer" | "admin";
const CUSTOMER_ROLES = ["user", "provider"];

export function getActorType(role: string): TicketActor {
  return CUSTOMER_ROLES.includes(role) ? "customer" : "admin";
}

export function AssignToMeButton({
  ticketId,
  assigneeId,
  disabled,
  onSuccess,
}: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const user = useAuthStore((s) => s.user);
  const updateTicket = useSupportStore((s) => s.updateTicket);

  // Only admins can assign, and nothing to do if it's already mine
  if (!user || getActorType(user.role) !== "admin") return null;
  if (assigneeId === user.id) return null;

  const isTakeover = assigneeId !== null;
  const Icon = isTakeover ? UserRoundCog : UserCheck;

  const handleOpenChange = (next: boolean) => {
    if (isPending) return;
    setOpen(next);
  };

  const handleConfirm = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isPending) return;

    startTransition(async () => {
      try {
        const res = await assignTicketTo(ticketId);

        if (!res.success) {
          toast.error(res.message || "Failed to assign ticket.");
          return;
        }

        toast.success(res.message || "Ticket assigned to you.");
        updateTicket(ticketId, { assigneeId: user.id });
        setOpen(false);
        onSuccess?.(user.id);
      } catch {
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant={isTakeover ? "outline" : "default"}
          disabled={disabled || isPending}
        >
          <Icon className="size-4" />
          {isTakeover ? "Take over" : "Assign to me"}
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <Icon className="size-5" />
          </div>
          <AlertDialogTitle>
            {isTakeover
              ? "Take over this ticket?"
              : "Assign this ticket to you?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isTakeover
              ? "This ticket is currently assigned to another admin. Taking it over will reassign it to you."
              : "You will become responsible for replying to and resolving this ticket."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={isPending} onClick={handleConfirm}>
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Icon className="size-4" />
            )}
            {isPending
              ? "Assigning..."
              : isTakeover
                ? "Take over"
                : "Assign to me"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

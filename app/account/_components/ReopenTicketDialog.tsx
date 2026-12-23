"use client";

import { useState, useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowRight, RefreshCw, MessageSquareText, Info } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { reopenTicketAction } from "@/actions/support.action";

export function ReopenTicketDialog({ ticketId }: { ticketId: string }) {
  const [open, setOpen] = useState(false);
  const [useOld, setUseOld] = useState(true);
  const [newBody, setNewBody] = useState("");

  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleOpenChange = (value: boolean) => {
    if (isPending) return;

    setOpen(value);

    if (!value) {
      setUseOld(true);
      setNewBody("");
    }
  };

  const handleReopen = () => {
    const body = newBody.trim();

    if (!useOld && !body) {
      toast.error("Please provide a description for your new ticket.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await reopenTicketAction(ticketId, {
          useOld,
          newBody: useOld ? undefined : body,
        });

        if (!res.success || !res.data) {
          toast.error(
            res.message || "Failed to reopen ticket. Please try again.",
          );
          return;
        }

        toast.success("A new support ticket has been created successfully.");

        setOpen(false);
        setUseOld(true);
        setNewBody("");

        router.push(`/account/support/${res.data}`);
      } catch (error) {
        console.error("Reopen ticket error:", error);
        toast.error("Something went wrong. Please try again.");
      }
    });
  };
  
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <RefreshCw className="size-4" />
          Reopen ticket
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            <p className="flex items-center gap-2">
              <RefreshCw className="size-4.5" />
              Reopen support ticket
            </p>
          </DialogTitle>

          <DialogDescription>
            This will create a new support ticket based on your previous issue.
            Your original ticket and its conversation will remain unchanged.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Previous message option */}
          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <div className="flex min-w-0 items-start gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                <MessageSquareText className="size-4 text-muted-foreground" />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="use-old-message"
                  className="cursor-pointer font-medium"
                >
                  Use previous description
                </Label>

                <p className="text-xs text-muted-foreground">
                  Reuse the latest message from your previous ticket.
                </p>
              </div>
            </div>

            <Switch
              id="use-old-message"
              checked={useOld}
              onCheckedChange={(checked) => {
                setUseOld(checked);
                toast.dismiss();
              }}
              disabled={isPending}
            />
          </div>

          {/* New description */}
          {!useOld && (
            <div className="space-y-2">
              <Label htmlFor="new-ticket-description">
                New issue description
              </Label>

              <Textarea
                id="new-ticket-description"
                placeholder="Describe your issue or provide any new details..."
                value={newBody}
                onChange={(e) => {
                  setNewBody(e.target.value);
                  toast.dismiss();
                }}
                disabled={isPending}
                rows={5}
                maxLength={5000}
                className="resize-y min-h-25"
              />

              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Provide enough details to help our support team.</span>
                <span>{newBody.length}/5000</span>
              </div>
            </div>
          )}

          {/* Old message notice */}
          {useOld && (
            <div className="flex gap-3 rounded-lg border bg-muted/30 p-3">
              <MessageSquareText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

              <div className="space-y-1">
                <p className="text-sm font-medium">Previous message selected</p>
                <p className="text-xs text-muted-foreground">
                  Your previous ticket's latest message will automatically be
                  reused as the initial description of your new ticket.
                </p>
              </div>
            </div>
          )}

          {/* Operation notice */}
          <Alert className="border-blue-500/20 bg-blue-500/5 text-blue-700 dark:text-blue-400 [&>svg]:text-blue-500">
            <Info className="size-4" />
            <AlertDescription>
              A new ticket number will be assigned. Your previous ticket will
              remain unchanged and its conversation will be preserved.
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>

          <Button
            onClick={handleReopen}
            disabled={isPending || (!useOld && !newBody.trim())}
          >
            {isPending ? (
              <>
                <RefreshCw className="size-4 animate-spin" />
                Creating ticket...
              </>
            ) : (
              <>
                Reopen the ticket
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

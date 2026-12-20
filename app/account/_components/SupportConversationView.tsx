"use client";

import { SupportTicketConversation } from "@/lib/all-types";
import { useSupportStore } from "@/stores/support.store";
import { useRef, useEffect, useState } from "react";
import { TicketDetailsPanel, TicketTopBar } from "./MessageElements";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Loader2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuthStore } from "@/stores/auth.store";
import {
  addMessageAction,
  deleteMessageAction,
  editMessageAction,
} from "@/actions/support.action";
import { toast } from "sonner";
import { SupportTicketsSheet } from "./SupportTicketsSheet";
import { MessageComposer, SendInput } from "@/components/MessageComposer";
import { SupportMessageList } from "@/components/SupportMessageList";

export function SupportConversationView({
  initial,
}: {
  initial: SupportTicketConversation;
}) {
  const user = useAuthStore((s) => s.user);
  const ticketId = initial.ticket.id;

  const conversation = useSupportStore((s) => s.conversations[ticketId]);
  const setConversation = useSupportStore((s) => s.setConversation);
  const addMessage = useSupportStore((s) => s.addMessage);
  const editMessage = useSupportStore((s) => s.editMessage);
  const deleteMessage = useSupportStore((s) => s.deleteMessage);

  const [showDetails, setShowDetails] = useState(true);
  const [showDetailsMobile, setShowDetailsMobile] = useState(false);
  const [openTicketSheet, setOpenTicketSheet] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);

  // Hydrate once; later edits live in the store.
  useEffect(() => {
    if (!useSupportStore.getState().conversations[ticketId]) {
      setConversation(initial);
    }
  }, [ticketId, initial, setConversation]);

  const messageCount = conversation?.messages.length ?? 0;
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messageCount]);

  if (!conversation) return null;

  const { ticket, messages } = conversation;
  const isClosed = ticket.status === "closed";

  if (status === "loading")
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2">
        <Loader2 className="size-6 animate-spin" />
        <p className="text-sm text-muted-foreground">Loading conversation...</p>
      </div>
    );

  const createMessage = async ({
    content,
    internal,
  }: SendInput): Promise<boolean> => {
    const userId = user?.id;
    if (!userId) throw new Error("Session expired ,try again");

    try {
      const res = await addMessageAction(ticketId, content, internal);
      if (!res.success || !res.data) {
        toast.error(res.message);
        return false;
      }

      addMessage(
        ticketId,
        {
          body: content,
          isInternal: internal ?? false,
          isStaff: false,
          author: {
            id: userId,
            name: user.name,
            image: user.image ?? undefined,
          },
        },
        res.data.id,
      );

      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to send message.",
      );

      return false;
    }
  };

  const delMessage = async (messageId: string) => {
    try {
      const res = await deleteMessageAction(messageId, ticketId);
      if (!res.success) {
        toast.error(res.message);
        return false;
      }

      deleteMessage(ticketId, messageId);
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to send message.",
      );

      return false;
    }
  };

  const editMess = async (messageId: string, body: string) => {
    try {
      const res = await editMessageAction(messageId, ticketId, body);
      if (!res.success) {
        toast.error(res.message);
        return false;
      }

      editMessage(ticketId, messageId, body);
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to send message.",
      );

      return false;
    }
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background relative">
      <TicketTopBar
        ticket={ticket}
        showDetails={showDetails}
        onToggleDetails={() => {
          setShowDetails((prev) => !prev);
          setShowDetailsMobile((prev) => !prev);
        }}
        setShowTickets={setOpenTicketSheet}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <section
          className="flex flex-1 w-full min-h-0 flex-col overflow-hidden relative bg-background min-w-0"
          aria-label="Conversation"
        >
          <ScrollArea className="flex-1 min-h-0 px-4 py-3 sm:px-6">
            <div className="flex w-full flex-col gap-0">
              <SupportMessageList
                messages={messages}
                readOnly={isClosed}
                role="customer"
                onEdit={editMess}
                onDelete={delMessage}
              />
              <div ref={endRef} />
            </div>
          </ScrollArea>

          <div className="shrink-0 ">
            <MessageComposer
              ticketId={ticketId}
              ticketUserId={ticket.userId}
              assignedId={ticket.assigneeId}
              closed={isClosed}
              onSend={createMessage}
              role="customer"
            />
          </div>
        </section>

        {/* Desktop Fixed Details Sidebar */}
        <aside
          className="hidden w-80 shrink-0 border-s border-border/70 bg-card/30 lg:block overflow-hidden h-full flex-col"
          aria-label="Ticket details"
        >
          <TicketDetailsPanel ticket={ticket} />
        </aside>
      </div>

      {/* Mobile/Tablet Sheet Drawer */}
      <Sheet open={showDetailsMobile} onOpenChange={setShowDetailsMobile}>
        <SheetContent
          side="right"
          className="p-0 sm:max-w-md w-full flex flex-col h-full lg:hidden"
        >
          <TicketDetailsPanel ticket={ticket} />
        </SheetContent>
      </Sheet>

      <SupportTicketsSheet
        selectedTicketId={ticket.id}
        open={openTicketSheet}
        onOpenChange={setOpenTicketSheet}
      />
    </div>
  );
}

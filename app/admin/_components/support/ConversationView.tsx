"use client";

import { useRef, useEffect, useState } from "react";
import { SupportTicketConversation } from "@/lib/all-types";
import { useSupportStore } from "@/stores/support.store";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { MessageSquare, UserPlus } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuthStore } from "@/stores/auth.store";
import {
  addMessageAction,
  deleteMessageAction,
  editMessageAction,
} from "@/actions/support.action";
import { toast } from "sonner";
import { MessageComposer, SendInput } from "@/components/MessageComposer";
import {
  TicketDetailsPanel,
  TicketTopBar,
} from "@/app/account/_components/MessageElements";
import { SupportMessageItem } from "@/app/account/_components/SupportMessageItem";

const ConversationView = ({
  initial,
}: {
  initial: SupportTicketConversation;
}) => {
  const [showDetails, setShowDetails] = useState(true);
  const [showDetailsMobile, setShowDetailsMobile] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const ticketId = initial.ticket.id;

  const conversation = useSupportStore((s) => s.conversations[ticketId]);
  const setConversation = useSupportStore((s) => s.setConversation);
  const addMessage = useSupportStore((s) => s.addMessage);
  const editMessage = useSupportStore((s) => s.editMessage);
  const deleteMessage = useSupportStore((s) => s.deleteMessage);
  const updateTicket = useSupportStore((s) => s.updateTicket);

  const user = useAuthStore((s) => s.user);

  const messageCount = conversation?.messages.length ?? 0;
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messageCount]);

  // Hydrate once; later edits live in the store.
  useEffect(() => {
    if (!useSupportStore.getState().conversations[ticketId]) {
      setConversation(initial);
    }
  }, [ticketId, initial, setConversation]);

  if (!conversation) return null;
  const { ticket, messages } = conversation;
  const isClosed = ticket.status === "closed";

  const createMessage = async ({
    content,
    internal,
    waitForCustomer,
  }: SendInput): Promise<boolean> => {
    try {
      const res = await addMessageAction(ticketId, content, internal);
      if (!res.success || !res.data) {
        toast.error(res.message);
        return false;
      }

      if (!user) {
        toast.error("Main user session not define.");
        return false;
      }

      addMessage(
        ticketId,
        {
          body: content,
          isInternal: internal ?? false,
          isStaff: true,
          author: {
            id: user?.id,
            name: user?.name,
            image: user?.image ?? undefined,
          },
        },
        res.data.id,
      );
      if (waitForCustomer)
        updateTicket(ticketId, { status: "waiting_on_customer" });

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
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <section
          className="flex flex-1 w-full min-h-0 flex-col overflow-hidden relative bg-background min-w-0"
          aria-label="Conversation"
        >
          <ScrollArea className="flex-1 min-h-0 px-4 py-3 sm:px-6">
            <div className="flex w-full flex-col gap-0">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground mb-3">
                    <MessageSquare className="size-6" />
                  </div>
                  <h3 className="font-semibold text-foreground text-sm">
                    No messages yet
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground max-w-xs">
                    Start the discussion by typing a message in the composer
                    below.
                  </p>
                </div>
              )}
              {messages.map((message) => (
                <SupportMessageItem
                  key={message.id}
                  message={message}
                  isOwn={message.authorId === user?.id}
                  readOnly={isClosed}
                  onEdit={editMess}
                  onDelete={delMessage}
                />
              ))}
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
              role="admin"
            />
          </div>
        </section>

        {/* Desktop Fixed Details Sidebar */}
        <aside
          className="hidden w-80 shrink-0 border-s border-border/70 bg-card/30 lg:block overflow-hidden h-full flex-col"
          aria-label="Ticket details"
        >
          <TicketDetailsPanel ticket={ticket} hideAlerts />
        </aside>
      </div>

      <Sheet open={showDetailsMobile} onOpenChange={setShowDetailsMobile}>
        <SheetContent
          side="right"
          className="p-0 sm:max-w-md w-full flex flex-col h-full lg:hidden"
        >
          <TicketDetailsPanel ticket={ticket} hideAlerts />
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default ConversationView;

import type { Metadata } from "next";
import TickestView from "../_components/support/TickestView";

export const metadata: Metadata = {
  title: "Support Center",
  description:
    "Manage customer support tickets, assign tickets to administrators, track ticket statuses, and respond to customer inquiries.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function SupportCenterPage() {
  return (
    <div className="relative w-full">
      <div className="space-y-5 px-4 py-6 md:px-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">
            Support Center
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage support tickets, assign them to admins, and ensure timely
            responses to customer inquiries.
          </p>
        </div>

        <TickestView />
      </div>
    </div>
  );
}

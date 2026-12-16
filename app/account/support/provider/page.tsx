import type { Metadata } from "next";
import { SupportTicketsView } from "../../_components/SupportTicketsView";
import { SupportPageHeader } from "../../_components/SupportElements";

export const metadata: Metadata = {
  title: "Provider Support | Waylink",
  description:
    "Get help managing your Waylink listings, bookings, payouts, and provider account. Contact our provider support team.",
  robots: { index: false, follow: false },
};

export default function ProviderSupportPage() {
  return (
    <div className="relative w-full">
      <div className="space-y-5 px-4 py-6 md:px-6">
        <SupportPageHeader
          title="Provider Support"
          description="Get help with your listings, bookings, payouts, and provider account. Open a ticket and our team will follow up."
        />
        <SupportTicketsView role="provider" />
      </div>
    </div>
  );
}

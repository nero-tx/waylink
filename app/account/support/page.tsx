import type { Metadata } from "next";
import { SupportTicketsView } from "../_components/SupportTicketsView";
import { SupportPageHeader } from "../_components/SupportElements";

export const metadata: Metadata = {
  title: "Support Center | Waylink",
  description:
    "Get help with your Waylink account, bookings, payments, or services. Contact our support team for assistance.",
  robots: {
    index: false,
    follow: false,
  },
};

const Page = () => {
  return (
    <div className="relative w-full">
      <div className="space-y-5 px-4 py-6 md:px-6">
        <SupportPageHeader
          title="Support Center"
          description="Get help with your account, bookings, payments, or services. Open a ticket and our team will follow up."
        />
        <SupportTicketsView role="user" />
      </div>
    </div>
  );
};

export default Page;

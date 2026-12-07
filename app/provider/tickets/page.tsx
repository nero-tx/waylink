import { SupportTicketsView } from "@/app/account/_components/SupportTicketsView";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Support Tickets | Waylink",
  description:
    "Manage your support tickets on Waylink. Report issues, track ticket status, communicate with the support team, and follow up on ongoing requests.",
  robots: {
    index: false,
    follow: false,
  },
};

const Page = () => {
  return (
    <div className="w-full overflow-x-hidden px-4 py-6 md:px-6">
      <SupportTicketsView role="provider" />
    </div>
  );
};

export default Page;

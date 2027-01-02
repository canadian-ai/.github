import { BookingPage, bookingMetadata } from "@/components/booking-page";

export const metadata = bookingMetadata("en");

export default function Page() {
  return <BookingPage lang="en" />;
}

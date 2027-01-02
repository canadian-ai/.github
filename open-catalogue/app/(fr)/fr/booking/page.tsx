import { BookingPage, bookingMetadata } from "@/components/booking-page";

export const metadata = bookingMetadata("fr");

export default function Page() {
  return <BookingPage lang="fr" />;
}

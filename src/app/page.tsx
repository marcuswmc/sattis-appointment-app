import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { todayAppointmentsUrl } from "@/lib/utils";

export default async function Home() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  redirect(todayAppointmentsUrl("Europe/Lisbon"));
}

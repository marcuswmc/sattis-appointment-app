import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { MissedManager } from "@/components/missed-manager";

export default async function MissedPage() {
  const session = await auth();

  return (
    <Suspense>
      <MissedManager token={session?.user.accessToken} />
    </Suspense>
  );
}

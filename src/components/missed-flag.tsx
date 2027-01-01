import Link from "next/link";
import { Flag } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface MissedFlagProps {
  isMissed: boolean;
  customerEmail: string;
  count: number;
}

/** "Faltou" = falta nesta marcação. Bandeira com número = total de faltas do cliente. */
export function MissedFlag({ isMissed, customerEmail, count }: MissedFlagProps) {
  if (!isMissed && count === 0) return null;
  const label = `Cliente com ${count} ${count === 1 ? "falta" : "faltas"}`;

  return (
    <div className="flex items-center gap-2">
      {count > 0 && (
        <Link
          href={`/dashboard/missed?search=${encodeURIComponent(customerEmail)}`}
          className="relative flex items-center gap-1 text-sm text-red-500 after:absolute after:-inset-3 hover:underline md:after:hidden"
          title={label}
          aria-label={`${label}. Ver faltas`}
        >
          <Flag className="h-4 w-4" />
          {count}
        </Link>
      )}
      {isMissed && <Badge variant="destructive">Faltou</Badge>}
    </div>
  );
}

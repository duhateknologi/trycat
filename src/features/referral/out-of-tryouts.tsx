import { Crown, Gift } from "lucide-react";
import Link from "next/link";

/** Dua jalan setelah jatah try out gratis habis. */
export function OutOfTryouts() {
  return (
    <div className="flex flex-wrap gap-2">
      <Link className="btn btn-primary flex-1 whitespace-nowrap" href="/premium"><Crown size={18} aria-hidden /> Buka Premium</Link>
      <Link className="btn btn-soft flex-1 whitespace-nowrap" href="/ajak-teman"><Gift size={18} aria-hidden /> Ajak Teman</Link>
    </div>
  );
}

import { LoaderCircle } from "lucide-react";

export const Spinner = ({ className = "size-4" }: { className?: string }) => (
  <LoaderCircle aria-hidden className={`animate-spin motion-reduce:animate-none ${className}`} />
);

export const PageLoading = () => (
  <div role="status" className="flex min-h-40 items-center justify-center gap-2 text-muted">
    <Spinner className="size-6 text-navy" />
    Memuat…
  </div>
);

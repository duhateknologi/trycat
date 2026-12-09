export function Title({ over, children, note }: { over: string; children: React.ReactNode; note?: string }) {
  return (
    <div className="mb-10 text-center md:mb-14">
      <p className="text-xs font-semibold uppercase tracking-widest text-teal-600">{over}</p>
      <h2 className="mt-3 text-balance text-2xl font-bold leading-tight tracking-tight text-navy md:text-4xl">{children}</h2>
      {note && <p className="mx-auto mt-4 max-w-2xl text-balance leading-relaxed text-muted">{note}</p>}
    </div>
  );
}

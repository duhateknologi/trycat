const facts = [
  ["110", "soal per try out"],
  ["100", "menit, seperti SKD"],
  ["21", "submateri SKD"],
  ["Rp0", "untuk try out pertama"],
];

export function Facts() {
  return (
    <dl className="card mx-auto -mt-7 grid max-w-4xl grid-cols-2 gap-y-5 px-4 py-6 text-center md:grid-cols-4">
      {facts.map(([value, label]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="text-3xl font-bold tabular-nums text-navy">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

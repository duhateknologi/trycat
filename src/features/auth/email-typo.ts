const COMMON = ["gmail.com", "yahoo.com", "yahoo.co.id", "outlook.com", "hotmail.com", "icloud.com", "live.com", "ymail.com"];

function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const next = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = row[j];
      row[j] = next;
    }
  }
  return row[b.length];
}

/** Spec 12 C. Saran perbaikan untuk domain yang mirip penyedia email umum (gmial.com → gmail.com); null bila tidak ada. */
export function suggestEmail(email: string) {
  const at = email.trim().lastIndexOf("@");
  if (at < 1) return null;
  const domain = email.trim().slice(at + 1).toLowerCase();
  if (domain.length < 4 || COMMON.includes(domain)) return null;
  const best = COMMON.find((known) => distance(domain, known) === 1) ?? COMMON.find((known) => distance(domain, known) === 2 && known.length > 8);
  return best ? `${email.trim().slice(0, at)}@${best}` : null;
}

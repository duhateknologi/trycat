// Murni (tanpa akses database), aman dipakai komponen klien.
const day = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });
const dayTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export const formatRupiah = (n: number) => `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
/** "3 try out gratis" atau, bila jatah 0, "tanpa try out gratis". */
export const freeLabel = (n: number) => (n > 0 ? `${n} try out gratis` : "tanpa try out gratis");
export const formatDay = (d: Date | string) => day.format(new Date(d));
export const formatDayTime = (d: Date | string) => dayTime.format(new Date(d));

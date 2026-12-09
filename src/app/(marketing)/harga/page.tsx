import { permanentRedirect } from "next/navigation";

/** Harga kini bagian beranda; alamat lama tetap berfungsi. */
export default function Page() {
  permanentRedirect("/#harga");
}

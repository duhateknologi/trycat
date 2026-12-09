/** SVG soal sudah lolos allowlist saat impor (isSafeSvg); tetap dirender sebagai gambar agar tidak bisa menjalankan skrip. */
export function Figure({ svg, className = "" }: { svg: string; className?: string }) {
  const source = svg.includes("xmlns=") ? svg : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="Gambar soal" className={`max-w-full ${className}`} src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`} />;
}

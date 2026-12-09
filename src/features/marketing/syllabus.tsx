import { QUESTION_COUNT, SYLLABUS } from "@/features/info/data";
import { MAXIMUM, PASSING } from "@/server/exam/rules";
import { Section } from "./section";

const scoring = { TWK: "Benar 5, salah atau kosong 0", TIU: "Benar 5, salah atau kosong 0", TKP: "Tiap pilihan bernilai 1–5, kosong 0" };

export function Syllabus() {
  return (
    <Section id="materi" tone="white" over="Materi SKD" title="Kenali dulu medan ujiannya" note="Susunan try out kami mengikuti tiga subtes SKD beserta submaterinya.">
      <div className="grid gap-5 md:grid-cols-3">
        {SYLLABUS.map((s) => (
          <article key={s.subtest} className="card flex flex-col gap-5 p-7">
            <h3>
              <span className="text-3xl font-bold text-navy">{s.subtest}</span>
              <span className="block text-sm text-muted">{s.name}</span>
            </h3>
            <dl className="grid grid-cols-3 gap-2 text-center">
              {[["Soal", QUESTION_COUNT[s.subtest]], ["Maksimal", MAXIMUM[s.subtest]], ["Ambang", PASSING[s.subtest]]].map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse rounded-2xl bg-page py-2.5">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="text-xl font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm font-semibold text-teal-600">{scoring[s.subtest]}</p>
            <ul className="flex flex-wrap gap-2">
              {s.items.map(([topic]) => <li key={topic} className="rounded-full bg-navy-100 px-3 py-1 text-xs font-medium text-navy">{topic}</li>)}
            </ul>
          </article>
        ))}
      </div>
      <p className="mx-auto mt-8 max-w-2xl text-balance text-center text-xs leading-relaxed text-muted">
        Ambang batas untuk formasi umum, disusun dari KepmenPANRB Nomor 674 Tahun 2026. Formasi khusus memakai ketentuan berbeda. Selalu cek pengumuman resmi instansi dan BKN.
      </p>
    </Section>
  );
}

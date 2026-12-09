import { Title } from "./title";

type Props = {
  over: string;
  title: string;
  note?: string;
  id?: string;
  /** "white" dipakai berselang-seling agar batas antarbagian jelas. */
  tone?: "page" | "white";
  width?: "wide" | "narrow";
  children: React.ReactNode;
};

export function Section({ over, title, note, id, tone = "page", width = "wide", children }: Props) {
  return (
    <section id={id} className={`py-16 md:py-24 ${tone === "white" ? "bg-white [&_.card]:border [&_.card]:border-line" : ""}`}>
      <div className={`mx-auto px-6 ${width === "wide" ? "max-w-5xl" : "max-w-3xl"}`}>
        <Title over={over} note={note}>{title}</Title>
        {children}
      </div>
    </section>
  );
}

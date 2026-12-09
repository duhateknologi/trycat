const HEADER = ["code", "subtest", "topic", "body", "a", "b", "c", "d", "e", "scores", "explanation", "reference"];

function rows(text: string, delimiter: string) {
  const out: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const row = out[out.length - 1];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
      else if (c === '"') quoted = false;
      else row[row.length - 1] += c;
    } else if (c === '"' && row[row.length - 1] === "") quoted = true;
    else if (c === delimiter) row.push("");
    else if (c === "\n") out.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  if (quoted) throw new Error("tanda kutip tidak ditutup");
  return out.filter((r) => r.some((v) => v.trim()));
}

/** Menerima koma atau titik koma (Excel berbahasa Indonesia). */
export function parseCsv(source: string) {
  const text = source.replace(/^﻿/, "");
  const delimiter = text.split("\n", 1)[0].includes(";") ? ";" : ",";
  const [head, ...data] = rows(text, delimiter);
  if (!head || HEADER.some((h, i) => head[i]?.trim() !== h)) throw new Error(`kolom harus: ${HEADER.join(",")}`);
  return data.map((r) => {
    const cell = Object.fromEntries(HEADER.map((h, i) => [h, r[i] ?? ""]));
    const scores = cell.scores.match(/\d/g) ?? [];
    return {
      code: cell.code, subtest: cell.subtest, topic: cell.topic, body: cell.body,
      options: ["a", "b", "c", "d", "e"].map((key, i) => ({ key, text: cell[key], score: Number(scores[i] ?? -1) })),
      explanation: cell.explanation, reference: cell.reference,
    };
  });
}

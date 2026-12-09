import type { Metadata } from "next";
import Link from "next/link";
import { changelog, findModel, modelHref } from "@/lib/data";
import { dateLabel, perM } from "@/lib/format";
import type { Change } from "@/lib/types";

export const metadata: Metadata = {
  title: "AI API price changes log",
  description: "Every AI API price change we have recorded: increases, cuts, new models and retired models, by date.",
  alternates: { canonical: "/changes/" },
};

const FIELD: Record<string, string> = {
  input: "input",
  output: "output",
  cacheRead: "cached input",
  cacheWrite: "cache write",
  batchInput: "batch input",
  batchOutput: "batch output",
};

function describe(c: Change) {
  const m = findModel(c.id.split("/")[0], c.id.split("/").slice(1).join("/"));
  const name = m ? <Link href={modelHref(m)} className="font-[600] hover:text-cobalt hover:underline">{m.name}</Link> : <span className="font-[600]">{c.id}</span>;
  if (c.type === "added") return <>{name} added</>;
  if (c.type === "removed") return <>{name} removed</>;
  const dir = c.from !== null && c.to !== null ? (c.to > c.from ? "up" : "down") : "changed";
  return (
    <>
      {name} {FIELD[c.field] ?? c.field} price {dir === "changed" ? "changed" : `went ${dir}`} from {perM(c.from ?? undefined)} to{" "}
      {perM(c.to ?? undefined)}
    </>
  );
}

export default function ChangesPage() {
  return (
    <div className="pt-10">
      <h1 className="text-[2.25rem] font-[750] leading-tight tracking-[-0.02em]">Price changes</h1>
      <p className="mt-3 max-w-[64ch] text-slate">
        We check prices every day. Each change is reviewed by a person before it appears here. Prices are per 1 million tokens.
      </p>
      {changelog.length === 0 ? (
        <p className="mt-8 rounded-[6px] border border-dashed border-rule bg-paper p-6 text-slate">
          No price changes since tracking started. When a provider changes a price, it will be listed here with the date.
        </p>
      ) : (
        <ol className="mt-8 space-y-8">
          {changelog.map((entry) => (
            <li key={entry.date}>
              <h2 className="text-[1.125rem] font-[650]">{dateLabel(entry.date)}</h2>
              <ul className="mt-2 space-y-1">
                {entry.changes.map((c, i) => (
                  <li key={i}>{describe(c)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

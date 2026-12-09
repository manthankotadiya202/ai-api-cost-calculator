import Link from "next/link";

export default function NotFound() {
  return (
    <div className="pt-16">
      <h1 className="text-[2rem] font-[750]">Page not found</h1>
      <p className="mt-3 max-w-[56ch] text-slate">
        This model may have been retired by its provider, or the address has a typo. Find it in the full price list instead.
      </p>
      <div className="mt-6 flex gap-4">
        <Link href="/models/" className="rounded-[4px] bg-cobalt px-4 py-2 font-[600] text-white">See all models</Link>
        <Link href="/" className="rounded-[4px] border border-cobalt px-4 py-2 font-[600] text-cobalt">Open the calculator</Link>
      </div>
    </div>
  );
}

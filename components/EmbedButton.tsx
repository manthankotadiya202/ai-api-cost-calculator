"use client";

import { useState } from "react";

/**
 * "Embed this price" panel: a live preview and a copy-paste snippet.
 * The snippet carries a plain text link under the iframe, since links inside an iframe don't count as links from the host page.
 */
export function EmbedButton({ embedUrl, pageUrl, name, siteName }: { embedUrl: string; pageUrl: string; name: string; siteName: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const snippet = `<iframe src="${embedUrl}" title="${name} API price" width="420" height="186" style="border:0;max-width:100%" loading="lazy"></iframe>
<p style="font-size:12px;margin:4px 0 0"><a href="${pageUrl}">${name} API pricing</a> by ${siteName}</p>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this code:", snippet);
    }
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-rule bg-paper px-3 py-1.5 text-[0.875rem] font-[600] hover:border-blue hover:text-blue"
      >
        <span aria-hidden="true">{"</>"}</span> Embed this price on your site
      </button>
      {open && (
        <div className="mt-3 grid gap-4 rounded-2xl border border-rule bg-paper p-5 lg:grid-cols-[440px_1fr]">
          <div>
            <p className="text-[0.8125rem] font-[600] text-slate">Preview, updates automatically when prices change</p>
            <iframe src={embedUrl} title={`${name} API price`} width={420} height={186} className="mt-2 max-w-full border-0" loading="lazy" />
          </div>
          <div className="min-w-0">
            <label htmlFor="embed-code" className="text-[0.8125rem] font-[600] text-slate">
              Paste this into any web page, blog post or docs site
            </label>
            <textarea id="embed-code" readOnly rows={5} value={snippet} onFocus={(e) => e.currentTarget.select()} className="mt-2 w-full rounded-xl border border-rule bg-canvas p-3 font-mono text-[0.8125rem]" />
            <button type="button" onClick={copy} className="mt-2 rounded-xl bg-blue px-4 py-2 font-[650] text-white hover:brightness-110">
              {copied ? "Copied!" : "Copy code"}
            </button>
            <p className="mt-2 text-[0.8125rem] text-slate">Free to use. Please keep the link under the card.</p>
          </div>
        </div>
      )}
    </div>
  );
}

import { site } from "@/lib/site";

/** Who runs the site. `variant="maintainer"` for auto-written posts, so it never claims authorship it doesn't have. */
export function AuthorCard({ variant = "author" }: { variant?: "author" | "maintainer" }) {
  const initials = site.owner
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
  return (
    <aside aria-label="About the author" className="mt-10 flex gap-4 rounded-2xl border border-rule bg-paper p-5">
      <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-navy text-[1.0625rem] font-[750] text-gold">
        {initials}
      </span>
      <div className="min-w-0">
        <p className="text-[0.8125rem] font-[600] text-slate">{variant === "author" ? "Written by" : "Site maintained and prices reviewed by"}</p>
        <p className="font-[700]">
          {site.owner}
          <span className="font-[450] text-slate">, {site.ownerTitle}</span>
        </p>
        <p className="mt-1 text-[0.9375rem] leading-relaxed text-slate">{site.ownerBio}</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.875rem] font-[600]">
          <a href={site.ownerLinks.linkedin} rel="me noopener" target="_blank" className="text-blue hover:underline">
            LinkedIn ↗
          </a>
          <a href={site.ownerLinks.github} rel="me noopener" target="_blank" className="text-blue hover:underline">
            GitHub ↗
          </a>
          <a href={site.githubRepo} rel="noopener" target="_blank" className="text-blue hover:underline">
            Source code ↗
          </a>
        </p>
      </div>
    </aside>
  );
}

/** schema.org Person for the site owner. */
export const ownerPerson = {
  "@type": "Person",
  name: site.owner,
  jobTitle: site.ownerTitle,
  url: `${site.url}/about/`,
  sameAs: [site.ownerLinks.linkedin, site.ownerLinks.github],
};

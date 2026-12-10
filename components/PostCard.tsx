import Link from "next/link";
import { TYPE_CLASS, TYPE_LABEL, type PostMeta } from "@/lib/blog";
import { dateLabel } from "@/lib/format";

export function PostCard({ post, large = false }: { post: PostMeta; large?: boolean }) {
  return (
    <Link
      href={`/blog/${post.slug}/`}
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border border-rule bg-paper transition-colors hover:border-blue ${large ? "md:flex-row" : ""}`}
    >
      <span className={`block overflow-hidden bg-navy ${large ? "md:w-1/2" : ""}`}>
        {/* Plain img: the site is a static export, so Next's image optimizer is not available. */}
        <img
          src={post.image ?? post.cover}
          alt=""
          loading="lazy"
          width={1200}
          height={630}
          className="aspect-[1200/630] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </span>
      <span className={`flex flex-1 flex-col p-5 ${large ? "md:justify-center md:p-8" : ""}`}>
        <span className="flex items-center gap-2 text-[0.8125rem]">
          <span className={`rounded-md px-2 py-0.5 font-[650] ${TYPE_CLASS[post.type]}`}>{TYPE_LABEL[post.type]}</span>
          <span className="text-slate">
            {dateLabel(post.date)}, {post.readMinutes} min read
          </span>
        </span>
        <span className={`mt-2 block font-[700] leading-snug group-hover:text-blue ${large ? "text-[1.625rem]" : "text-[1.125rem]"}`}>{post.title}</span>
        <span className="mt-1.5 block text-[0.9375rem] leading-relaxed text-slate">{post.description}</span>
      </span>
    </Link>
  );
}

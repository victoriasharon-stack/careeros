"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/lib/config";

const links = [
  { href: "/", label: "Discover" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/agent", label: "Agent" },
];

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center justify-between border-b pb-4">
      <span className="font-semibold">{APP_NAME}</span>
      <div className="flex gap-4 text-sm">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={
              pathname === l.href
                ? "font-medium underline underline-offset-4"
                : "text-muted-foreground hover:text-foreground"
            }
          >
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
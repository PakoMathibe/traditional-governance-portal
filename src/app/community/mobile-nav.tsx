"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/community", label: "Home", icon: "⌂" },
  { href: "/community/services", label: "Services", icon: "▦" },
  { href: "/community/applications", label: "Applications", icon: "▤" },
  { href: "/community/family", label: "Family", icon: "♧" },
  { href: "/community/notifications", label: "Inbox", icon: "♢" },
];

export function CommunityMobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Community navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {items.map((item) => {
          const active =
            item.href === "/community"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={
                "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-semibold transition " +
                (active
                  ? "bg-cream-100 text-forest-950"
                  : "text-stone-500 hover:bg-stone-50 hover:text-forest-950")
              }
            >
              <span aria-hidden="true" className="text-lg leading-5">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

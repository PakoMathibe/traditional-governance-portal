import type { ReactNode } from "react";
import { CommunityMobileNav } from "./mobile-nav";

export default function CommunityLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="pb-20 lg:pb-0">{children}</div>
      <CommunityMobileNav />
    </>
  );
}

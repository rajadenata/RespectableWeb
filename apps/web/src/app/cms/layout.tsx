import type { ReactNode } from "react";
import { CmsProvider } from "@/components/cms/CmsProvider";
import { CmsShellRouter } from "@/components/cms/CmsShellRouter";

export default function CmsLayout({ children }: { children: ReactNode }) {
  return (
    <CmsProvider>
      <CmsShellRouter>{children}</CmsShellRouter>
    </CmsProvider>
  );
}

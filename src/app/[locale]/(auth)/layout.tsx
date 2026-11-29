import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="flex justify-end px-4 py-4">
        <ThemeToggle />
      </header>
      {children}
    </div>
  );
}

import { ReactNode } from "react";

export default function MDXLayout({ children }: { children: ReactNode }) {
  return (
    <main className="prose mx-auto pt-32 pb-12 px-4 max-w-4xl">{children}</main>
  );
}

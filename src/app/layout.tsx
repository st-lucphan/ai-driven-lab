import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Task Manager — AI Lab" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui", maxWidth: 640, margin: "40px auto", padding: 16 }}>
        {children}
      </body>
    </html>
  );
}

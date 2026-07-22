import type { Metadata } from "next";
import { Figtree, Fraunces } from "next/font/google";
import { ErrorBoundary } from "@/components/error-boundary";
import { RhythmProvider } from "@/context/rhythm-context";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RhythmOS",
  description:
    "Compose a daily rhythm and move through one note at a time — AI-assisted, stored locally.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${figtree.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <ErrorBoundary>
          <RhythmProvider>{children}</RhythmProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}

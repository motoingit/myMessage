import type { Metadata } from "next";
import { Outfit, Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import ThemeProvider from "@/providers/ThemeProvider";
import { WallpaperProvider } from "@/providers/WallpaperProvider";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MyMessage 💬",
  description: "A premium Apple-inspired real-time messaging platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        className={`${inter.variable} ${outfit.variable} h-full antialiased`}
        suppressHydrationWarning
      >
        <body className="h-full w-full overflow-hidden">
          <ThemeProvider>
            <WallpaperProvider>
              {children}
              <Toaster position="top-center" reverseOrder={false} />
            </WallpaperProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}

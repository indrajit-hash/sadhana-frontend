import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import { AuthBrandPanel } from "@/components/auth-brand-panel";
import "../(app)/dashboard.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const heading = Cormorant_Garamond({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const body = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export default async function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const host = (await headers()).get("host") || "";
  const showBrandPanel = host.startsWith("hub.") || host.includes("localhost");

  return (
    <div
      className={`${geistSans.variable} ${geistMono.variable} ${heading.variable} ${body.variable} font-sans antialiased flex min-h-screen`}
    >
      {showBrandPanel && (
        <div className="hidden lg:flex lg:w-1/2">
          <AuthBrandPanel />
        </div>
      )}
      {/* Form panel */}
      <div className={`flex items-center justify-center bg-background ${showBrandPanel ? "w-full lg:w-1/2" : "w-full"}`}>
        {children}
      </div>
    </div>
  );
}

import { Geist, Geist_Mono } from "next/font/google";
import "../(app)/dashboard.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased flex min-h-screen items-center justify-center bg-background`}
    >
      {children}
    </div>
  );
}

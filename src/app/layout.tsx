import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Airful",
  description: "Airful — Digital Transformation & Recruitment",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

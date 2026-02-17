import type { Metadata } from "next";
import { Poppins, Raleway } from "next/font/google";
import PublicHeader from "@/components/public/layout/public-header";
import PublicFooter from "@/components/public/layout/public-footer";
import { ThemeProvider } from "@/lib/theme-context";
import { JsonLd, organizationJsonLd, webSiteJsonLd } from "@/lib/jsonld";
import "./public.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-heading",
  display: "swap",
});

const raleway = Raleway({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://airful.work"),
  title: "Airful | Staff Augmentation & Recruitment",
  description:
    "Airful helps businesses find exceptional talent through staff augmentation, contract hiring, and executive search services.",
  openGraph: {
    siteName: "Airful",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ThemeProvider>
      <div
        className={`${poppins.variable} ${raleway.variable} antialiased`}
        style={{ backgroundColor: "var(--pub-bg)", color: "var(--pub-fg)" }}
      >
        <JsonLd data={[organizationJsonLd(), webSiteJsonLd()]} />
        <PublicHeader />
        <main>{children}</main>
        <PublicFooter />
      </div>
    </ThemeProvider>
  );
}

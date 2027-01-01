import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { SITE_URL, site } from "@/lib/site";
import { getSiteInfo } from "@/lib/cms/site-info";
import { faviconLinks } from "@/lib/favicon";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Engineering Solution & Consultancy Company in Karachi Pakistan", template: `%s - ${site.name}` },
  description: site.description,
  applicationName: site.name,
  formatDetection: { telephone: true, email: true, address: true },
};

/** The favicon comes from CMS → Site Info. */
export async function generateMetadata(): Promise<Metadata> {
  return { ...metadata, icons: faviconLinks(await getSiteInfo()) };
}

export const viewport: Viewport = {
  themeColor: "#232323",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={`${poppins.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}

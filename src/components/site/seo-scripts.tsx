"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { CodeNode } from "@/lib/custom-code";
import { ID_PATTERNS, normalizePath } from "@/lib/seo-config";

// Rendered only inside the public site layout, never in the CMS, so third-party code
// configured in SEO Settings can't run on admin pages.

type Tracking = { ga4?: string; gtm?: string; metaPixel?: string };
type SchemaBlock = { id: number; targets: string[]; json: string };

/** Google Analytics 4, Google Tag Manager and Meta Pixel, loaded after the page is interactive. */
export function TrackingScripts({ ga4, gtm, metaPixel }: Tracking) {
  // IDs were validated when saved; check again so nothing else can reach the inline code.
  const ga = ga4 && ID_PATTERNS.ga4.test(ga4) ? ga4 : null;
  const tm = gtm && ID_PATTERNS.gtm.test(gtm) ? gtm : null;
  const px = metaPixel && ID_PATTERNS.metaPixel.test(metaPixel) ? metaPixel : null;
  return (
    <>
      {tm && (
        <>
          <Script id="gtm-init" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${tm}');`}
          </Script>
          <noscript>
            <iframe src={`https://www.googletagmanager.com/ns.html?id=${tm}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" />
          </noscript>
        </>
      )}
      {ga && (
        <>
          <Script id="ga4-src" src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`}
          </Script>
        </>
      )}
      {px && <MetaPixel id={px} />}
    </>
  );
}

function MetaPixel({ id }: { id: string }) {
  const pathname = usePathname();
  const first = useRef(true);
  // The base code records the first page view; record later in-site navigations too.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq?.("track", "PageView");
  }, [pathname]);
  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${id}');fbq('track','PageView');`}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element -- Meta's no-JavaScript tracking pixel */}
        <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1`} />
      </noscript>
    </>
  );
}

const REACT_ATTR: Record<string, string> = {
  crossorigin: "crossOrigin",
  referrerpolicy: "referrerPolicy",
  nomodule: "noModule",
  "http-equiv": "httpEquiv",
  charset: "charSet",
  itemprop: "itemProp",
  hreflang: "hrefLang",
};
const toProps = (attrs: Record<string, string>) => Object.fromEntries(Object.entries(attrs).map(([k, v]) => [REACT_ATTR[k] ?? k, v]));

const JS_TYPES = new Set(["", "text/javascript", "application/javascript", "module"]);

/** Custom header or footer code from SEO Settings. */
export function CustomCode({ nodes, place }: { nodes: CodeNode[]; place: "head" | "footer" }) {
  return (
    <>
      {nodes.map((n, i) => {
        const key = `${place}-${i}`;
        switch (n.kind) {
          case "script": {
            const { src, type = "", async: _a, defer: _d, id, ...rest } = n.attrs;
            void _a;
            void _d;
            if (!JS_TYPES.has(type.toLowerCase())) {
              // Data blocks such as application/ld+json: output as they are.
              return <script key={key} type={type} id={id} dangerouslySetInnerHTML={{ __html: n.content }} />;
            }
            const props = { ...toProps(rest), ...(type === "module" ? { type } : {}) };
            return src ? (
              <Script key={key} id={id || `seo-${key}`} src={src} strategy="afterInteractive" {...props} />
            ) : (
              <Script key={key} id={id || `seo-${key}`} strategy="afterInteractive" {...props} dangerouslySetInnerHTML={{ __html: n.content }} />
            );
          }
          case "meta":
            return <meta key={key} {...toProps(n.attrs)} />;
          case "link":
            return <link key={key} {...toProps(n.attrs)} {...(n.attrs.rel === "stylesheet" ? { precedence: "default" } : {})} />;
          case "style":
            return <style key={key} dangerouslySetInnerHTML={{ __html: n.content }} />;
          case "noscript":
            return <noscript key={key} dangerouslySetInnerHTML={{ __html: n.html }} />;
          default:
            return <div key={key} style={{ display: "contents" }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: n.html }} />;
        }
      })}
    </>
  );
}

/** Custom JSON-LD blocks whose target pages include the current page (or that apply everywhere). */
export function CustomSchema({ blocks }: { blocks: SchemaBlock[] }) {
  const path = normalizePath(usePathname() || "/");
  return (
    <>
      {blocks
        .filter((b) => b.json && (!b.targets.length || b.targets.includes(path)))
        .map((b) => (
          <script key={b.id} type="application/ld+json" dangerouslySetInnerHTML={{ __html: b.json.replace(/</g, "\\u003c") }} />
        ))}
    </>
  );
}

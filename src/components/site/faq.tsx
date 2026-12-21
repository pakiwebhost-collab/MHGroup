import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { JsonLd } from "./json-ld";

export function Faq({ items, schema = true }: { items: { q: string; a: string }[]; schema?: boolean }) {
  return (
    <>
      {schema && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a.replace(/<[^>]+>/g, "") } })),
          }}
        />
      )}
      <Accordion type="single" collapsible defaultValue="item-0" className="space-y-3">
        {items.map((it, i) => (
          <AccordionItem key={it.q} value={`item-${i}`} className="overflow-hidden rounded-xl border border-border bg-white px-5 shadow-sm data-[state=open]:border-maroon/40">
            <AccordionTrigger className="py-4 text-left text-base font-semibold text-ink hover:no-underline">{it.q}</AccordionTrigger>
            <AccordionContent>
              <div className="prose-mh pb-2 text-[15px]" dangerouslySetInnerHTML={{ __html: it.a }} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </>
  );
}

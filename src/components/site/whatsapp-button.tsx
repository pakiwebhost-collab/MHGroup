import { WhatsappIcon } from "./social-icons";

export function WhatsappButton({ number }: { number: string }) {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  return (
    <a
      href={`https://api.whatsapp.com/send?phone=${digits}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="group fixed bottom-5 right-5 z-40 flex items-center gap-3"
    >
      <span className="hidden rounded-full bg-white px-4 py-2 text-xs font-medium text-ink shadow-lg ring-1 ring-black/5 sm:block">
        Need Help? <strong className="text-[#128c4a]">Chat with us</strong>
      </span>
      <span className="grid size-14 place-items-center rounded-full bg-[#25d366] text-white shadow-xl shadow-[#25d366]/40 transition group-hover:scale-105">
        <WhatsappIcon className="size-7" />
      </span>
    </a>
  );
}

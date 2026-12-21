"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { useRef, useState } from "react";
import { Bold, Code2, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Loader2, Minus, Quote, Redo2, RemoveFormatting, Strikethrough, Undo2, Unlink } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd, credentials: "same-origin" });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.url) throw new Error(j.error || "Upload failed.");
  return j.url as string;
}

export function RichEditor({ name, defaultValue, invalid, onChange, compact }: { name?: string; defaultValue: string; invalid?: boolean; onChange?: (html: string) => void; compact?: boolean }) {
  const [html, setHtmlState] = useState(defaultValue);
  const setHtml = (v: string) => {
    setHtmlState(v);
    onChange?.(v);
  };
  const [source, setSource] = useState(false);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: false }),
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer" } }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
    ],
    content: defaultValue,
    editorProps: { attributes: { class: (compact ? "min-h-[140px] " : "min-h-[420px] ") + "prose-mh max-w-none break-words px-5 py-4 outline-none [&_img]:h-auto [&_img]:max-w-full [&_table]:block [&_table]:overflow-x-auto" } },
    onUpdate: ({ editor }) => setHtml(editor.getHTML()),
  });

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-white", invalid ? "border-destructive" : "border-input")}>
      {name && <input type="hidden" name={name} value={html} />}
      <Toolbar editor={editor} source={source} onToggleSource={() => {
        if (source && editor) editor.commands.setContent(html);
        setSource((s) => !s);
      }} />
      {source ? (
        <textarea value={html} onChange={(e) => setHtml(e.target.value)} className={cn("block w-full resize-y px-5 py-4 font-mono text-xs outline-none", compact ? "min-h-[140px]" : "min-h-[420px]")} aria-label="HTML source" spellCheck={false} />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}

function Toolbar({ editor, source, onToggleSource }: { editor: Editor | null; source: boolean; onToggleSource: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  if (!editor) return <div className="h-11 border-b border-input bg-muted/40" />;
  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL (e.g. /calibration/ or https://…)", prev || "");
    if (url === null) return;
    if (!url) return editor.chain().focus().unsetLink().run();
    if (!/^(https?:\/\/|\/|mailto:|tel:)/i.test(url)) return toast.error("Links must start with https://, /, mailto: or tel:");
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };
  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-input bg-muted/40 px-2 py-1.5">
      <B locked={source} on={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive("heading", { level: 2 })} label="Heading 2"><Heading2 className="size-4" /></B>
      <B locked={source} on={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive("heading", { level: 3 })} label="Heading 3"><Heading3 className="size-4" /></B>
      <span className="mx-1 h-5 w-px bg-border" />
      <B locked={source} on={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} label="Bold"><Bold className="size-4" /></B>
      <B locked={source} on={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} label="Italic"><Italic className="size-4" /></B>
      <B locked={source} on={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")} label="Strikethrough"><Strikethrough className="size-4" /></B>
      <span className="mx-1 h-5 w-px bg-border" />
      <B locked={source} on={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} label="Bullet list"><List className="size-4" /></B>
      <B locked={source} on={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} label="Numbered list"><ListOrdered className="size-4" /></B>
      <B locked={source} on={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")} label="Quote"><Quote className="size-4" /></B>
      <B locked={source} on={() => editor.chain().focus().setHorizontalRule().run()} label="Divider"><Minus className="size-4" /></B>
      <span className="mx-1 h-5 w-px bg-border" />
      <B locked={source} on={setLink} active={editor.isActive("link")} label="Add link"><Link2 className="size-4" /></B>
      <B locked={source} on={() => editor.chain().focus().unsetLink().run()} disabled={!editor.isActive("link")} label="Remove link"><Unlink className="size-4" /></B>
      <B locked={source} on={() => fileRef.current?.click()} label="Insert image" disabled={uploading}>{uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}</B>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setUploading(true);
          try {
            const url = await uploadImage(f);
            const alt = window.prompt("Describe the image (alt text, for accessibility & SEO):", "") || "";
            editor.chain().focus().setImage({ src: url, alt }).run();
          } catch (err) {
            toast.error((err as Error).message);
          } finally {
            setUploading(false);
          }
        }}
      />
      <B locked={source} on={() => editor.chain().focus().unsetAllMarks().clearNodes().run()} label="Clear formatting"><RemoveFormatting className="size-4" /></B>
      <span className="mx-1 h-5 w-px bg-border" />
      <B locked={source} on={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} label="Undo"><Undo2 className="size-4" /></B>
      <B locked={source} on={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} label="Redo"><Redo2 className="size-4" /></B>
      <button type="button" onClick={onToggleSource} className={cn("ml-auto inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-neutral-600 hover:bg-muted", source && "bg-ink text-white hover:bg-ink")}>
        <Code2 className="size-4" /> HTML
      </button>
    </div>
  );
}

function B({ on, active, label, children, disabled, locked }: { on: () => void; active?: boolean; label: string; children: React.ReactNode; disabled?: boolean; locked: boolean }) {
  return (
    <button type="button" onClick={on} disabled={disabled || locked} title={label} aria-label={label} aria-pressed={active} className={cn("grid size-8 place-items-center rounded-md text-neutral-600 transition hover:bg-muted hover:text-ink disabled:opacity-40", active && "bg-blue/10 text-blue")}>
      {children}
    </button>
  );
}

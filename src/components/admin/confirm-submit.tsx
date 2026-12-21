"use client";

import { Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export function ConfirmSubmit({ action, id, title, description, label }: { action: (fd: FormData) => Promise<void>; id: number; title: string; description: string; label?: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {label ? (
          <button type="button" className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-600 hover:bg-red-50">
            <Trash2 className="size-4" /> {label}
          </button>
        ) : (
          <button type="button" className="grid size-8 place-items-center rounded-lg text-neutral-500 hover:bg-red-50 hover:text-red-600" aria-label="Delete">
            <Trash2 className="size-4" />
          </button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form action={action}>
            <input type="hidden" name="id" value={id} />
            <AlertDialogAction type="submit" className="bg-red-600 text-white hover:bg-red-700">Delete</AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

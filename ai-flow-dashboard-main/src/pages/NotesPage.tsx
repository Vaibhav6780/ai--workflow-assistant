import { FileText } from "lucide-react";
import type { Note } from "@/lib/store";

interface Props {
  notes: Note[];
}

export default function NotesPage({ notes }: Props) {
  return (
    <div className="p-8 max-w-4xl mx-auto animate-fade-in">
      <h2 className="text-2xl font-semibold tracking-tight">Notes</h2>
      <p className="text-muted-foreground text-sm mt-1 mb-8">Saved inputs from your AI conversations.</p>

      {notes.length === 0 ? (
        <div className="bg-card rounded-xl border p-12 text-center shadow-sm">
          <FileText className="w-8 h-8 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground text-sm">No notes yet. Send a message in the AI Assistant to create one.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <div key={note.id} className="bg-card rounded-xl border p-5 shadow-sm hover:shadow-md transition-shadow">
              <p className="text-sm leading-relaxed">{note.content}</p>
              <p className="text-xs text-muted-foreground mt-3">
                {note.createdAt.toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

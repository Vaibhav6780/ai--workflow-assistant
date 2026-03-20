import { useState, useRef, useEffect } from "react";
import { Send, Loader2, FileText, CheckSquare, CalendarClock } from "lucide-react";
import { analyzeText, type AIResponse } from "@/lib/api";
import type { Message } from "@/lib/store";

interface Props {
  messages: Message[];
  addMessage: (role: "user" | "ai", content: string | AIResponse) => void;
}

function AICard({ icon: Icon, title, content }: { icon: React.ElementType; title: string; content: string }) {
  return (
    <div className="bg-muted/50 rounded-lg p-4 border">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-3.5 h-3.5 text-primary" />
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h4>
      </div>
      <p className="text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
    </div>
  );
}

export default function AssistantPage({ messages, addMessage }: Props) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    addMessage("user", text);
    setInput("");
    setLoading(true);

    try {
      const result = await analyzeText(text);
      addMessage("ai", result);
    } catch {
      addMessage("ai", {
        summary: "Failed to reach the backend. Make sure the API server is running on localhost:5000.",
        tasks: "N/A",
        deadlines: "N/A",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen animate-fade-in">
      {/* Header */}
      <div className="px-8 py-5 border-b bg-card">
        <h2 className="text-lg font-semibold tracking-tight">AI Assistant</h2>
        <p className="text-xs text-muted-foreground">Paste text to analyze — get summaries, tasks, and deadlines.</p>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 py-6 space-y-5 scrollbar-thin">
        {messages.length === 0 && !loading && (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground text-sm">Send a message to get started.</p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "user" ? (
              <div className="bg-primary text-primary-foreground rounded-2xl rounded-br-md px-4 py-2.5 max-w-md text-sm">
                {msg.content as string}
              </div>
            ) : (
              <div className="max-w-lg space-y-3">
                <AICard icon={FileText} title="Summary" content={(msg.content as AIResponse).summary} />
                <AICard icon={CheckSquare} title="Tasks" content={(msg.content as AIResponse).tasks} />
                <AICard icon={CalendarClock} title="Deadlines" content={(msg.content as AIResponse).deadlines} />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted rounded-2xl px-4 py-2.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Analyzing with AI agents...
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="border-t bg-card px-8 py-4">
        <div className="flex gap-3 max-w-2xl mx-auto">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Paste meeting notes, emails, or any text to analyze..."
            rows={2}
            className="flex-1 resize-none rounded-xl border bg-background px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="self-end px-4 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 active:scale-[0.97] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

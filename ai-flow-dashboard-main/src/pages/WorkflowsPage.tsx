import { ArrowRight } from "lucide-react";

const STEPS = [
  { label: "Input", desc: "Raw text from user" },
  { label: "Summarizer", desc: "Condense key points" },
  { label: "Task Extractor", desc: "Identify action items" },
  { label: "Deadline Predictor", desc: "Estimate timelines" },
  { label: "Action", desc: "Structured output" },
];

export default function WorkflowsPage() {
  return (
    <div className="p-8 max-w-4xl mx-auto animate-fade-in">
      <h2 className="text-2xl font-semibold tracking-tight">Workflows</h2>
      <p className="text-muted-foreground text-sm mt-1 mb-8">AI agent pipeline visualization.</p>

      <div className="bg-card rounded-xl border p-8 shadow-sm">
        <div className="flex items-center justify-center flex-wrap gap-2">
          {STEPS.map((step, i) => (
            <div key={step.label} className="flex items-center gap-2">
              <div className="bg-muted rounded-xl px-5 py-4 text-center min-w-[130px]">
                <p className="text-sm font-semibold">{step.label}</p>
                <p className="text-xs text-muted-foreground mt-1">{step.desc}</p>
              </div>
              {i < STEPS.length - 1 && (
                <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

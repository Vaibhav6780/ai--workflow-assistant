import { CalendarClock, CheckCircle2, Sparkles } from "lucide-react";
import type { Task } from "@/lib/store";

interface Props {
  tasks: Task[];
}

export default function DashboardPage({ tasks }: Props) {
  const todayTasks = tasks.filter((t) => t.status !== "completed");
  const upcoming = tasks.filter((t) => t.status === "upcoming");

  return (
    <div className="p-8 max-w-4xl mx-auto animate-fade-in">
      <h2 className="text-2xl font-semibold tracking-tight">Dashboard</h2>
      <p className="text-muted-foreground text-sm mt-1 mb-8">Welcome back. Here's your overview.</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Today's tasks */}
        <div className="bg-card rounded-xl border p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle2 className="w-4 h-4 text-primary" />
            <h3 className="font-medium text-sm">Today's Tasks</h3>
          </div>
          <ul className="space-y-2">
            {todayTasks.slice(0, 4).map((t) => (
              <li key={t.id} className="text-sm flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${t.status === "urgent" ? "bg-urgent" : "bg-warning"}`} />
                {t.name}
              </li>
            ))}
          </ul>
        </div>

        {/* Upcoming deadlines */}
        <div className="bg-card rounded-xl border p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <CalendarClock className="w-4 h-4 text-warning" />
            <h3 className="font-medium text-sm">Upcoming Deadlines</h3>
          </div>
          <ul className="space-y-2">
            {upcoming.slice(0, 4).map((t) => (
              <li key={t.id} className="text-sm text-muted-foreground">
                <span className="text-foreground">{t.name}</span>
                <span className="block text-xs opacity-60">{t.deadline}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* AI Suggestion */}
        <div className="bg-card rounded-xl border p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-primary" />
            <h3 className="font-medium text-sm">AI Suggestion</h3>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Focus on the project proposal first — it's due today and has the highest impact. 
            Consider batching the PR reviews after lunch.
          </p>
        </div>
      </div>
    </div>
  );
}

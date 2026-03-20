import type { Task } from "@/lib/store";

interface Props {
  tasks: Task[];
}

const STATUS_STYLES: Record<Task["status"], string> = {
  urgent: "bg-urgent/10 text-urgent",
  upcoming: "bg-warning/10 text-warning",
  completed: "bg-success/10 text-success",
};

const STATUS_LABELS: Record<Task["status"], string> = {
  urgent: "Urgent",
  upcoming: "Upcoming",
  completed: "Completed",
};

export default function TasksPage({ tasks }: Props) {
  return (
    <div className="p-8 max-w-4xl mx-auto animate-fade-in">
      <h2 className="text-2xl font-semibold tracking-tight">Tasks</h2>
      <p className="text-muted-foreground text-sm mt-1 mb-8">All tracked tasks at a glance.</p>

      <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              <th className="text-left font-medium px-5 py-3 text-muted-foreground">Task Name</th>
              <th className="text-left font-medium px-5 py-3 text-muted-foreground">Deadline</th>
              <th className="text-left font-medium px-5 py-3 text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                <td className="px-5 py-3.5 font-medium">{t.name}</td>
                <td className="px-5 py-3.5 text-muted-foreground">{t.deadline}</td>
                <td className="px-5 py-3.5">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_STYLES[t.status]}`}>
                    {STATUS_LABELS[t.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

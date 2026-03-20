import { LayoutDashboard, StickyNote, CheckSquare, GitBranch, Bot } from "lucide-react";

type Page = "dashboard" | "notes" | "tasks" | "workflows" | "assistant";

const NAV_ITEMS: { key: Page; label: string; icon: React.ElementType }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "notes", label: "Notes", icon: StickyNote },
  { key: "tasks", label: "Tasks", icon: CheckSquare },
  { key: "workflows", label: "Workflows", icon: GitBranch },
  { key: "assistant", label: "AI Assistant", icon: Bot },
];

interface Props {
  active: Page;
  onNavigate: (page: Page) => void;
}

export default function AppSidebar({ active, onNavigate }: Props) {
  return (
    <aside className="w-56 shrink-0 h-screen bg-[hsl(var(--sidebar-bg))] text-[hsl(var(--sidebar-fg))] flex flex-col border-r border-[hsl(var(--sidebar-border))]">
      <div className="px-5 py-5">
        <h1 className="text-base font-semibold tracking-tight text-white">Productivity</h1>
        <p className="text-xs mt-0.5 opacity-50">Workspace</p>
      </div>

      <nav className="flex-1 px-3 space-y-0.5">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const isActive = active === key;
          return (
            <button
              key={key}
              onClick={() => onNavigate(key)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150
                ${isActive
                  ? "bg-[hsl(var(--sidebar-active))/0.15] text-[hsl(var(--sidebar-active))]"
                  : "hover:bg-[hsl(var(--sidebar-hover))] text-[hsl(var(--sidebar-fg))]"
                }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-[hsl(var(--sidebar-border))]">
        <p className="text-xs opacity-40">v1.0 — Hackathon Demo</p>
      </div>
    </aside>
  );
}

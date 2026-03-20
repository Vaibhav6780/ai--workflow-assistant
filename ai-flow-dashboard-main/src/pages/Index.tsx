import { useState } from "react";
import AppSidebar from "@/components/AppSidebar";
import { useMessages, useTasks, useNotes } from "@/lib/store";
import DashboardPage from "./DashboardPage";
import NotesPage from "./NotesPage";
import TasksPage from "./TasksPage";
import WorkflowsPage from "./WorkflowsPage";
import AssistantPage from "./AssistantPage";

type Page = "dashboard" | "notes" | "tasks" | "workflows" | "assistant";

export default function Index() {
  const [page, setPage] = useState<Page>("dashboard");
  const { messages, addMessage } = useMessages();
  const tasks = useTasks();
  const notes = useNotes(messages);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppSidebar active={page} onNavigate={setPage} />
      <main className="flex-1 overflow-y-auto">
        {page === "dashboard" && <DashboardPage tasks={tasks} />}
        {page === "notes" && <NotesPage notes={notes} />}
        {page === "tasks" && <TasksPage tasks={tasks} />}
        {page === "workflows" && <WorkflowsPage />}
        {page === "assistant" && <AssistantPage messages={messages} addMessage={addMessage} />}
      </main>
    </div>
  );
}

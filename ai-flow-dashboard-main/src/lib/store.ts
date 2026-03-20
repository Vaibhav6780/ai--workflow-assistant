import { useState, useCallback } from "react";
import type { AIResponse } from "./api";

export interface Message {
  id: string;
  role: "user" | "ai";
  content: string | AIResponse;
  timestamp: Date;
}

export interface Task {
  id: string;
  name: string;
  deadline: string;
  status: "urgent" | "upcoming" | "completed";
}

export interface Note {
  id: string;
  content: string;
  createdAt: Date;
}

const INITIAL_TASKS: Task[] = [
  { id: "1", name: "Finalize project proposal", deadline: "2026-03-20", status: "urgent" },
  { id: "2", name: "Review pull requests", deadline: "2026-03-21", status: "upcoming" },
  { id: "3", name: "Update documentation", deadline: "2026-03-22", status: "upcoming" },
  { id: "4", name: "Deploy staging build", deadline: "2026-03-19", status: "completed" },
  { id: "5", name: "Write unit tests", deadline: "2026-03-23", status: "upcoming" },
  { id: "6", name: "Fix login bug", deadline: "2026-03-20", status: "urgent" },
];

export function useMessages() {
  const [messages, setMessages] = useState<Message[]>([]);

  const addMessage = useCallback((role: "user" | "ai", content: string | AIResponse) => {
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role, content, timestamp: new Date() },
    ]);
  }, []);

  return { messages, addMessage };
}

export function useTasks() {
  const [tasks] = useState<Task[]>(INITIAL_TASKS);
  return tasks;
}

export function useNotes(messages: Message[]) {
  return messages
    .filter((m) => m.role === "user")
    .map((m) => ({
      id: m.id,
      content: m.content as string,
      createdAt: m.timestamp,
    }));
}

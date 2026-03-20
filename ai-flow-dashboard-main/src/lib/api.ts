export interface AIResponse {
  summary: string;
  tasks: string;
  deadlines: string;
}

export async function analyzeText(text: string): Promise<AIResponse> {
  const response = await fetch("http://localhost:5000/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  return response.json();
}

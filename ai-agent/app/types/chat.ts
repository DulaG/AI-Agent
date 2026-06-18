export type Message = {
  role: "user" | "assistant";
  content: { text: string }[];
};

export type ChatSession = {
  id: string;
  title: string;
  history: Message[];
  updatedAt: number;
};

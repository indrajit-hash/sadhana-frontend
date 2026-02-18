import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ChatClient } from "./chat-client";

export const dynamic = "force-dynamic";

export default async function AIChatPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/portal/chat");

  const { data: candidate } = await supabase
    .from("candidates")
    .select("id, full_name, tech_stack, years_experience, city_of_residence")
    .eq("user_id", user.id)
    .single();

  const firstName = candidate?.full_name?.split(" ")[0] || "there";

  // Fetch recent chat history
  let chatHistory: { role: "user" | "assistant"; content: string }[] = [];
  if (candidate) {
    const { data: msgs } = await supabase
      .from("chat_messages")
      .select("role, content")
      .eq("candidate_id", candidate.id)
      .order("created_at", { ascending: true })
      .limit(50);

    chatHistory = (msgs || []) as typeof chatHistory;
  }

  return (
    <ChatClient
      firstName={firstName}
      hasProfile={!!candidate}
      techStack={candidate?.tech_stack || null}
      initialMessages={chatHistory}
    />
  );
}

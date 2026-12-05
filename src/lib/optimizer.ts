import { db } from "./supabase";
export async function generateProposal(videoId: string) {
  const { data: v, error } = await db().from("videos").select("*").eq("video_id", videoId).single();
  if (error || !v) throw new Error("Video not found");
  const endpoint = (process.env.OLLAMA_URL || "http://127.0.0.1:11434").replace(/\/$/,"") + "/api/generate";
  const prompt = `You are a careful YouTube SEO editor for Mystic Pothi, a Hindi Hindu mythology channel. Based only on the current metadata below, propose improved metadata without inventing scripture facts. Preserve Hindi language where appropriate. Return ONLY valid JSON with keys title, description, tags (array of max 15 concise relevant tags), rationale. Existing title: ${v.title}\\nExisting description: ${v.description}\\nExisting tags: ${JSON.stringify(v.tags)}\\nDo not claim guaranteed views or CTR.`;
  const res = await fetch(endpoint, { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({model:process.env.OLLAMA_MODEL || "llama3.1:8b", prompt, stream:false, format:"json"}) });
  if (!res.ok) throw new Error("Ollama is unavailable. Start Ollama locally and download the configured model.");
  const raw = await res.json();
  const out = JSON.parse(raw.response);
  const { data, error: insertError } = await db().from("proposals").insert({
    video_id: videoId, status:"pending", proposed_title:String(out.title || v.title),
    proposed_description:String(out.description || v.description),
    proposed_tags:Array.isArray(out.tags) ? out.tags.slice(0,15) : v.tags,
    rationale:String(out.rationale || "AI-generated metadata suggestion")
  }).select().single();
  if (insertError) throw insertError;
  return data;
}
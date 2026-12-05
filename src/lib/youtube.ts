import { google } from "googleapis";
import { db } from "./supabase";
const SCOPES = [
  "https://www.googleapis.com/auth/youtube",
  "https://www.googleapis.com/auth/yt-analytics.readonly"
];
export function oauthClient() {
  return new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_REDIRECT_URI);
}
export function authUrl() {
  return oauthClient().generateAuthUrl({ access_type: "offline", prompt: "consent", scope: SCOPES });
}
export async function saveRefreshToken(token: string) {
  const { error } = await db().from("google_tokens").upsert({ id: "owner", refresh_token: token, updated_at: new Date().toISOString() });
  if (error) throw error;
}
export async function authedGoogle() {
  const { data, error } = await db().from("google_tokens").select("refresh_token").eq("id","owner").single();
  if (error || !data?.refresh_token) throw new Error("YouTube is not connected yet");
  const auth = oauthClient();
  auth.setCredentials({ refresh_token: data.refresh_token });
  return auth;
}
export async function syncVideos() {
  const auth = await authedGoogle();
  const yt = google.youtube({ version: "v3", auth });
  const ch = await yt.channels.list({ part: ["id","contentDetails","snippet"], mine: true });
  const channel = ch.data.items?.[0];
  const uploads = channel?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) throw new Error("Could not find channel uploads playlist");
  let pageToken: string | undefined;
  let count = 0;
  do {
    const page = await yt.playlistItems.list({ part: ["snippet","contentDetails"], playlistId: uploads, maxResults: 50, pageToken });
    const ids = (page.data.items || []).map(x => x.contentDetails?.videoId).filter(Boolean) as string[];
    if (ids.length) {
      const details = await yt.videos.list({ part: ["snippet","contentDetails","statistics"], id: ids });
      for (const v of details.data.items || []) {
        if (!v.id || !v.snippet) continue;
        const { error } = await db().from("videos").upsert({
          video_id: v.id, title: v.snippet.title || "", description: v.snippet.description || "",
          tags: v.snippet.tags || [], category_id: v.snippet.categoryId || "22",
          published_at: v.snippet.publishedAt || null,
          thumbnail_url: v.snippet.thumbnails?.high?.url || v.snippet.thumbnails?.medium?.url || null,
          duration: v.contentDetails?.duration || null, updated_at: new Date().toISOString()
        });
        if (error) throw error;
        count++;
      }
    }
    pageToken = page.data.nextPageToken || undefined;
  } while (pageToken);
  return count;
}
export async function publishProposal(proposalId: string) {
  const database = db();
  const { data: p, error } = await database.from("proposals").select("*").eq("id", proposalId).single();
  if (error || !p) throw new Error("Proposal not found");
  if (p.status !== "approved") throw new Error("Only approved proposals can be published");
  const { data: v, error: ve } = await database.from("videos").select("*").eq("video_id", p.video_id).single();
  if (ve || !v) throw new Error("Video not found");
  const auth = await authedGoogle();
  const yt = google.youtube({ version: "v3", auth });
  // YouTube videos.update requires snippet.title and snippet.categoryId when snippet is written.
  await yt.videos.update({
    part: ["snippet"],
    requestBody: { id: v.video_id, snippet: {
      title: p.proposed_title || v.title,
      description: p.proposed_description ?? v.description,
      tags: p.proposed_tags ?? v.tags,
      categoryId: v.category_id
    }}
  });
  await database.from("proposals").update({ status: "published", published_at: new Date().toISOString() }).eq("id", proposalId);
  return true;
}
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, EmptyState, SiteFooter } from "../shared";

export const dynamic = "force-dynamic";
type Message = { id: string; author_name: string | null; body: string };

export default async function MessagesPage() {
  let messages: Message[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.from("messages").select("id,author_name,body,created_at").eq("published", true).order("sort_order").order("created_at", { ascending: true });
    messages = (data ?? []) as Message[];
  }

  return <DirectionalTransition><Header /><main id="main-content" className="archive-page letters-archive">
    <header className="archive-masthead letters-masthead"><div><p className="archive-kicker">THE YEARBOOK / CHAPTER 03</p><h1>Things we<br /><em>meant to say.</em></h1><p className="archive-deck">A collection of notes, memories and little reminders left by the people who shared this year.</p></div><aside className="masthead-index"><strong>{String(messages.length).padStart(2, "0")}</strong><span>LETTERS</span><i /><strong>12—N</strong><span>FROM OUR CLASS</span></aside></header>
    <section className="letter-opening" aria-label="A note to the class"><span>DEAR CLASS 12-N,</span><p>Some things are easier to write down. These are the words we chose to leave with each other.</p><span>WITH LOVE, US.</span></section>
    {messages.length ? <div className="letter-register">{messages.map((message, index) => <article className="letter-sheet" key={message.id}><header><span>LETTER {String(index + 1).padStart(2, "0")}</span><span>12—N / 2026—27</span></header><blockquote>{message.body}</blockquote><footer><span>FROM</span><strong>{message.author_name || "A classmate"}</strong></footer></article>)}</div> : <EmptyState title="A few words are on their way." body="Messages will appear here once they have been reviewed and published." />}
    <p className="archive-endnote">Keep the words. Remember the people.</p>
  </main><SiteFooter /></DirectionalTransition>;
}

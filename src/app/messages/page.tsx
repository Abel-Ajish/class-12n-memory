import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, EmptyState, SiteFooter } from "../shared";

export const dynamic = "force-dynamic";
type Message = { id: string; author_name: string | null; body: string };

export default async function MessagesPage() {
  let messages: Message[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("messages")
      .select("id,author_name,body,created_at")
      .eq("published", true)
      .order("sort_order")
      .order("created_at", { ascending: true });
    messages = (data ?? []) as Message[];
  }

  return (
    <DirectionalTransition>
      <Header />
      <main id="main-content" className="archive-page">
        <header className="page-intro">
          <div>
            <p className="archive-kicker">03 / THE CLASS LETTERS</p>
            <h1>Words we<br /><em>left behind.</em></h1>
            <p className="page-deck">Little notes, big feelings, and the things we wanted to say before the year turned a page.</p>
          </div>
          <span className="page-index">03<br />—<br />03</span>
        </header>
        <figure className="letter-quote">
          <span className="quote-mark" aria-hidden="true">“</span>
          <blockquote>He who learns but does not think, is lost. He who thinks but does not learn is in great danger.</blockquote>
          <figcaption>CONFUCIUS <span>/</span> ANALECTS</figcaption>
        </figure>
        {messages.length ? (
          <>
            <div className="archive-count"><strong>{String(messages.length).padStart(2, "0")}</strong><span>LETTERS TO THE CLASS</span></div>
            <div className="letter-grid">
              {messages.map((message, index) => (
                <article className="letter-card" key={message.id}>
                  <span className="letter-number">NOTE {String(index + 1).padStart(2, "0")}</span>
                  <p>“{message.body}”</p>
                  <span className="letter-author">— {message.author_name || "A classmate"}</span>
                </article>
              ))}
            </div>
          </>
        ) : (
          <EmptyState title="A few words are on their way." body="Messages will appear here once they have been reviewed and published." />
        )}
      </main>
      <SiteFooter />
    </DirectionalTransition>
  );
}

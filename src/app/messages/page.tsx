import { ViewTransition } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, EmptyState, SiteFooter } from "../shared";

export const dynamic = "force-dynamic";

type Message = { id: string; author_name: string | null; body: string };

export default async function MessagesPage() {
  const messages: Message[] = isSupabaseConfigured()
    ? (((await (await createClient())
        .from("messages")
        .select("id,author_name,body,created_at")
        .eq("published", true)
        .order("sort_order")
        .order("created_at", { ascending: true })).data ?? []) as Message[])
    : [];

  return (
    <DirectionalTransition>
      <Header />
      <main id="main-content">
        <section className="collection" aria-labelledby="page-title">
          <p className="eyebrow">Notes written to the class</p>
          <h1 id="page-title" className="page-heading">Messages<span className="accent">.</span></h1>
          <figure className="pullquote">
            <blockquote>
              “He who learns but does not think, is lost! He who thinks but does not learn is in
              great danger.”
            </blockquote>
            <figcaption>Confucius · Analects</figcaption>
          </figure>
          {messages.length > 0 ? (
            <>
              <p className="count-line" role="status">
                {messages.length} {messages.length === 1 ? "message" : "messages"} published
              </p>
              <div className="public-messages">
              {messages.map((message) => (
                <ViewTransition key={message.id}>
                  <article>
                    <p>“{message.body}”</p>
                    {message.author_name ? <span>— {message.author_name}</span> : null}
                  </article>
                </ViewTransition>
              ))}
              </div>
            </>
          ) : (
            <EmptyState
              title="Nothing here yet."
              body="Messages will appear here once they have been reviewed and published."
            />
          )}
        </section>
      </main>
      <SiteFooter />
    </DirectionalTransition>
  );
}

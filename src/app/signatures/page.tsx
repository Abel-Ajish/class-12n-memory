import Image from "next/image";
import { ViewTransition } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, EmptyState, SiteFooter } from "../shared";

export const dynamic = "force-dynamic";

type SignatureRow = {
  id: string;
  svg_path: string;
  students: { display_name: string } | null;
};

export default async function SignaturesPage() {
  const signatures: SignatureRow[] = isSupabaseConfigured()
    ? ((await (await createClient())
        .from("signatures")
        .select("id,svg_path,students(display_name,sort_order)")
        .eq("published", true)
        .order("created_at")).data ?? []) as unknown as SignatureRow[]
    : [];

  return (
    <DirectionalTransition>
      <Header />
      <main id="main-content">
        <section className="collection" aria-labelledby="page-title">
          <p className="eyebrow">Everybody&rsquo;s signature, on one wall</p>
          <h1 id="page-title" className="page-heading">Signatures<span className="accent">.</span></h1>
          {signatures.length > 0 ? (
            <>
              <p className="count-line" role="status">
                {signatures.length} of 39 collected
              </p>
              <div className="signature-grid">
                {signatures.map((signature) => {
                  const name = signature.students?.display_name ?? "A classmate";
                  return (
                    <ViewTransition key={signature.id}>
                      <article className="signature-card">
                        <Image
                          src={`/api/media/${signature.svg_path}`}
                          alt={`Signature of ${name}`}
                          width={320}
                          height={95}
                          sizes="(max-width: 760px) 45vw, 30vw"
                          unoptimized
                        />
                        <span>{name}</span>
                      </article>
                    </ViewTransition>
                  );
                })}
              </div>
            </>
          ) : (
            <EmptyState
              title="Nothing here yet."
              body="Signatures will appear here once they have been collected and published."
            />
          )}
        </section>
      </main>
      <SiteFooter />
    </DirectionalTransition>
  );
}

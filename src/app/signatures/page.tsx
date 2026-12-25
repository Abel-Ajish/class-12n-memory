import Image from "next/image";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, EmptyState, SiteFooter } from "../shared";

export const dynamic = "force-dynamic";
type SignatureRow = { id: string; svg_path: string; students: { display_name: string } | null };
export default async function SignaturesPage() {
  const signatures: SignatureRow[] = isSupabaseConfigured() ? ((await (await createClient()).from("signatures").select("id,svg_path,students(display_name,sort_order)").eq("published", true).order("created_at")).data ?? []) as unknown as SignatureRow[] : [];
  return <DirectionalTransition><Header /><main id="main-content" className="archive-page">
    <header className="page-intro"><div><p className="archive-kicker">01 / THE SIGNATURE WALL</p><h1>Every name,<br /><em>its own mark.</em></h1><p className="page-deck">A wall of handwriting from the people who made this class what it was.</p></div><span className="page-index">01<br />—<br />03</span></header>
    {signatures.length ? <><div className="archive-count"><strong>{String(signatures.length).padStart(2,"0")}</strong><span>COLLECTED</span><i /><strong>39</strong><span>CLASSMATES</span></div><div className="signature-wall">{signatures.map((signature,index) => { const name=signature.students?.display_name ?? "A classmate"; return <article className="signature-tile" key={signature.id}><span className="signature-number">{String(index+1).padStart(2,"0")}</span><Image src={`/api/media/${signature.svg_path}`} alt={`Signature of ${name}`} width={480} height={150} sizes="(max-width: 760px) 90vw, 28vw" unoptimized /><span className="signature-name">{name}</span></article>; })}</div></> : <EmptyState title="A wall waiting for names." body="Signatures will appear here once they have been collected and published." />}
    <p className="page-footnote">Every signature is different. That’s the point.</p>
  </main><SiteFooter /></DirectionalTransition>;
}

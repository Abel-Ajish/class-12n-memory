import Image from "next/image";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, EmptyState, SiteFooter } from "../shared";

export const dynamic = "force-dynamic";
type SignatureRow = { id: string; svg_path: string; students: { display_name: string } | null };

export default async function SignaturesPage() {
  const signatures: SignatureRow[] = isSupabaseConfigured()
    ? ((await (await createClient()).from("signatures").select("id,svg_path,students(display_name,sort_order)").eq("published", true).order("created_at")).data ?? []) as unknown as SignatureRow[]
    : [];
  return <DirectionalTransition><Header /><main id="main-content" className="archive-page signatures-archive">
    <header className="archive-masthead signatures-masthead"><div><p className="archive-kicker">THE YEARBOOK / CHAPTER 02</p><h1>All of us,<br /><em>in ink.</em></h1><p className="archive-deck">A roll-call in our own handwriting. Different names, different marks, one class.</p></div><aside className="masthead-index"><strong>{String(signatures.length).padStart(2, "0")}</strong><span>COLLECTED</span><i /><strong>12—N</strong><span>ONE CLASS</span></aside></header>
    {signatures.length ? <><div className="signature-intro-line"><span>THE SIGNATURE REGISTER</span><span>IN NO PARTICULAR ORDER</span></div><div className="signature-register">{signatures.map((signature, index) => { const name = signature.students?.display_name ?? "A classmate"; return <article className="signature-entry" key={signature.id}><span className="signature-entry-number">{String(index + 1).padStart(2, "0")}</span><div className="signature-image-wrap"><Image src={`/api/media/${signature.svg_path}`} alt={`Signature of ${name}`} width={560} height={180} sizes="(max-width: 700px) 85vw, 30vw" unoptimized /></div><span className="signature-entry-name">{name}</span></article>; })}</div></> : <EmptyState title="A page for every name." body="Signatures will appear here once they have been collected and published." />}
    <p className="archive-endnote">Every name belongs here. Every mark is one of a kind.</p>
  </main><SiteFooter /></DirectionalTransition>;
}

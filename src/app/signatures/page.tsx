import Image from "next/image";
import {createClient} from "@/lib/supabase/server";
import {Header,EmptyState} from "../shared";
export const dynamic="force-dynamic";
export default async function SignaturesPage(){const supabase=await createClient();const {data}=await supabase.from("signatures").select("id,svg_path,students(display_name,sort_order)").eq("published",true).order("created_at");return <main><Header/><section className="collection"><span className="eyebrow">THIRTY-NINE NAMES · ONE CLASS</span><h2 className="page-heading">The signature <em>wall.</em></h2>{data?.length?<div className="signature-grid">{data.map(s=><article className="signature-card" key={s.id}><Image src={"/api/media/"+s.svg_path} alt="Student signature" width={320} height={95} unoptimized/><span>{(s.students as unknown as {display_name:string})?.display_name}</span></article>)}</div>:<EmptyState title="A wall of names." body="The signature wall will appear here once the class signatures have been collected and approved."/>}</section></main>;}


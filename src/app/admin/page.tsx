import Link from "next/link";
import {redirect} from "next/navigation";
import {Header} from "../shared";
import {createClient} from "@/lib/supabase/server";
import {addMessage,publishMessage,signOut,addAlbum,publishAlbum,publishPhoto,addStudent,publishSignature} from "./actions";
import PhotoUploader from "./photo-uploader";
import SignatureUploader from "./signature-uploader";
import PasskeyManager from "./passkey-manager";
export default async function AdminPage({searchParams}:{searchParams:Promise<{saved?:string,error?:string}>}){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 if(user.email?.toLowerCase()!=="admin@example.com"){await supabase.auth.signOut();redirect("/login");}
 const {data:admin}=await supabase.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
 if(!admin)return <main><Header/><section className="admin-shell"><h1>Access <em>pending.</em></h1><p>This email has not been added to the administrator allowlist.</p></section></main>;
 const [{data:messages},{data:albums},{data:photos},{data:students},{data:signatures}]=await Promise.all([
  supabase.from("messages").select("id,author_name,body,published,created_at").order("created_at",{ascending:false}).limit(50),
  supabase.from("albums").select("id,title,description,published").order("created_at",{ascending:false}),
  supabase.from("photos").select("id,title,image_path,published").order("created_at",{ascending:false}).limit(100),
  supabase.from("students").select("id,display_name,sort_order").order("sort_order"),
  supabase.from("signatures").select("id,student_id,published,students(display_name)").order("created_at",{ascending:false})
 ]);
 const state=await searchParams;
 return <main><Header/><section className="admin-shell admin-dashboard"><div className="admin-title"><div><span className="eyebrow">PRIVATE DASHBOARD</span><h1>Control <em>room.</em></h1><p>Signed in as {user.email}</p></div><form action={signOut}><button className="quiet-button">Sign out</button></form></div>
 <PasskeyManager/>
 {state.saved&&<p className="notice">Saved successfully.</p>}{state.error&&<p className="notice error">Could not save. Check the fields and try again.</p>}
 <div className="admin-grid">
 <section className="admin-panel"><span className="eyebrow">01 · CLASS ROSTER</span><h2>Add a student</h2><form action={addStudent} className="admin-form"><label>Student name<input name="display_name" maxLength={80} required/></label><label>Position (1–39)<input name="sort_order" type="number" min="1" max="39" required/></label><button>Add to roster</button></form><p>{students?.length??0} of 39 students added.</p></section>
 <section className="admin-panel"><span className="eyebrow">02 · SIGNATURE WALL</span><h2>Upload signature</h2><p>Only safe SVG elements and attributes are accepted.</p><SignatureUploader students={(students??[]).map(s=>({id:s.id,display_name:s.display_name}))}/>{signatures?.map(s=><article className="message-row" key={s.id}><div><b>{(s.students as unknown as {display_name:string})?.display_name}</b><small>{s.published?"Published":"Draft"}</small></div><form action={publishSignature}><input type="hidden" name="id" value={s.id}/><input type="hidden" name="published" value={String(!s.published)}/><button className="quiet-button">{s.published?"Unpublish":"Publish"}</button></form></article>)}</section>
 <section className="admin-panel"><span className="eyebrow">03 · CLASS MESSAGES</span><h2>Add a message</h2><form action={addMessage} className="admin-form"><label>Display name<input name="author" maxLength={80} placeholder="A classmate"/></label><label>Message<textarea name="body" rows={5} maxLength={1200} required placeholder="A note to the class…"/></label><button>Save as draft</button></form></section>
 <section className="admin-panel"><span className="eyebrow">04 · ALBUMS</span><h2>Create an album</h2><form action={addAlbum} className="admin-form"><label>Album title<input name="title" maxLength={100} required/></label><label>Description<textarea name="description" rows={2} maxLength={500}/></label><button>Create draft album</button></form>{albums?.map(a=><article className="message-row" key={a.id}><div><b>{a.title}</b><small>{a.published?"Published":"Draft"}</small></div><form action={publishAlbum}><input type="hidden" name="id" value={a.id}/><input type="hidden" name="published" value={String(!a.published)}/><button className="quiet-button">{a.published?"Unpublish":"Publish"}</button></form></article>)}</section>
 <section className="admin-panel"><span className="eyebrow">05 · PHOTO UPLOAD</span><h2>Keep a moment</h2><p>Images are converted to WebP before upload. New photos stay unpublished until reviewed.</p><PhotoUploader albums={(albums??[]).map(a=>({id:a.id,title:a.title}))}/></section>
 <section className="admin-panel"><span className="eyebrow">06 · PUBLISHING</span><h2>Review content</h2><h3>Messages</h3>{messages?.map(m=><article className="message-row" key={m.id}><div><b>{m.author_name}</b><p>{m.body}</p><small>{m.published?"Published":"Draft"}</small></div><form action={publishMessage}><input type="hidden" name="id" value={m.id}/><input type="hidden" name="published" value={String(!m.published)}/><button className="quiet-button">{m.published?"Unpublish":"Publish"}</button></form></article>)}<h3>Photos</h3>{photos?.map(ph=><article className="message-row" key={ph.id}><div><b>{ph.title||"Untitled photo"}</b><small>{ph.published?"Published":"Draft"}</small></div><form action={publishPhoto}><input type="hidden" name="id" value={ph.id}/><input type="hidden" name="published" value={String(!ph.published)}/><button className="quiet-button">{ph.published?"Unpublish":"Publish"}</button></form></article>)}</section>
 </div><p className="admin-footnote">Public visitors can only read published content. No public upload, comments, likes, or sign-up are enabled.</p><Link className="back" href="/">? View public site</Link></section></main>;
}

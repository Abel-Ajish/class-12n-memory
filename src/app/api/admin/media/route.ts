import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {ADMIN_EMAIL} from "@/lib/admin";
import {randomUUID} from "node:crypto";
export const runtime="nodejs";
const OWNER="Abel-Ajish",REPO="class-12n-memory-photos";
async function github(method:"PUT"|"DELETE",path:string,body:unknown){const token=process.env.GITHUB_MEDIA_TOKEN;if(!token)throw new Error("Media storage is not configured.");return fetch("https://api.github.com/repos/"+OWNER+"/"+REPO+"/contents/"+path,{method,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});}
export async function POST(req:NextRequest){
 if(req.headers.get("origin")!==req.nextUrl.origin)return NextResponse.json({error:"Origin rejected"},{status:403});
 const supabase=await createClient(),{data:{user}}=await supabase.auth.getUser();
 if(!user||!ADMIN_EMAIL||user.email?.toLowerCase()!==ADMIN_EMAIL)return NextResponse.json({error:"Unauthorised"},{status:401});
 const {data:admin}=await supabase.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
 if(!admin)return NextResponse.json({error:"Unauthorised"},{status:403});
 const form=await req.formData(),file=form.get("image"),thumb=form.get("thumbnail"),title=String(form.get("title")??"").slice(0,120),albumId=String(form.get("albumId")??"");
 if(!(file instanceof File)||!(thumb instanceof File)||file.size>8*1024*1024||thumb.size>1*1024*1024||file.type!=="image/webp"||thumb.type!=="image/webp")return NextResponse.json({error:"Upload must be WebP (max 8 MB; thumbnail max 1 MB)."},{status:400});
 const full=new Uint8Array(await file.arrayBuffer()),small=new Uint8Array(await thumb.arrayBuffer());
 const isWebp=(b:Uint8Array)=>b.length>12&&String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP";
 if(!isWebp(full)||!isWebp(small))return NextResponse.json({error:"Invalid WebP file."},{status:400});
 if(albumId){const {data:album}=await supabase.from("albums").select("id").eq("id",albumId).maybeSingle();if(!album)return NextResponse.json({error:"Album not found."},{status:400});}
 const id=randomUUID(),base="photos/"+id,fullPath=base+".webp",thumbPath=base+"-thumb.webp";
 const put1=await github("PUT",fullPath,{message:"Add class memory photo",content:Buffer.from(full).toString("base64")});
 if(!put1.ok)return NextResponse.json({error:"Could not save the photo to private media storage."},{status:502});
 const fullData=await put1.json();
 const put2=await github("PUT",thumbPath,{message:"Add class memory thumbnail",content:Buffer.from(small).toString("base64")});
 if(!put2.ok){await github("DELETE",fullPath,{message:"Rollback incomplete media upload",sha:fullData.content.sha});return NextResponse.json({error:"Thumbnail upload failed; original was rolled back."},{status:502});}
 const {error}=await supabase.from("photos").insert({id,album_id:albumId||null,title,image_path:fullPath,thumbnail_path:thumbPath,alt_text:title,published:false});
 if(error){const thumbData=await put2.json();await github("DELETE",fullPath,{message:"Rollback failed database insert",sha:fullData.content.sha});await github("DELETE",thumbPath,{message:"Rollback failed database insert",sha:thumbData.content.sha});return NextResponse.json({error:"Database save failed; media files were rolled back."},{status:500});}
 return NextResponse.json({ok:true,id});
}

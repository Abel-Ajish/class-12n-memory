import {NextRequest,NextResponse} from "next/server";
import {createClient,isSupabaseConfigured} from "@/lib/supabase/server";
export const runtime="nodejs";
const OWNER="Abel-Ajish",REPO="class-12n-memory-photos";
export async function GET(_req:NextRequest,{params}:{params:Promise<{path:string[]}>}){
 const path=(await params).path.join("/");
 if(!/^(photos|signatures)\/[a-zA-Z0-9._-]+$/.test(path))return new NextResponse("Not found",{status:404});
 if(!isSupabaseConfigured())return new NextResponse("Media unavailable",{status:503});
 const supabase=await createClient();
 const photo=await supabase.from("photos").select("id,album_id").eq("image_path",path).eq("published",true).maybeSingle();
 const thumb=await supabase.from("photos").select("id,album_id").eq("thumbnail_path",path).eq("published",true).maybeSingle();
 const signature=await supabase.from("signatures").select("id").eq("svg_path",path).eq("published",true).maybeSingle();
 let allowed=!!signature.data;
 for(const item of [photo.data,thumb.data]){if(item){if(!item.album_id)allowed=true;else{const {data:album}=await supabase.from("albums").select("id").eq("id",item.album_id).eq("published",true).maybeSingle();if(album)allowed=true;}}}
 if(!allowed)return new NextResponse("Not found",{status:404});
 const token=process.env.GITHUB_MEDIA_TOKEN;if(!token)return new NextResponse("Media unavailable",{status:503});
 const upstream=await fetch("https://api.github.com/repos/"+OWNER+"/"+REPO+"/contents/"+path,{headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github.raw+json","X-GitHub-Api-Version":"2022-11-28"},cache:"no-store"});
 if(!upstream.ok)return new NextResponse("Media unavailable",{status:502});
 return new NextResponse(await upstream.arrayBuffer(),{headers:{"Content-Type":path.endsWith(".svg")?"image/svg+xml":"image/webp","Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
}

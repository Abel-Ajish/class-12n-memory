import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export async function GET(request:NextRequest){
 const {searchParams,origin}=new URL(request.url),code=searchParams.get("code");
 if(code){const supabase=await createClient();const {error}=await supabase.auth.exchangeCodeForSession(code);if(!error)return NextResponse.redirect(new URL("/admin",origin));}
 return NextResponse.redirect(new URL("/login?error=verification",origin));
}

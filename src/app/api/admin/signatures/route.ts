import {NextRequest,NextResponse} from "next/server";
import {DOMParser,XMLSerializer,type Node as XmlNode,type Element as XmlElement} from "@xmldom/xmldom";
import {randomUUID} from "node:crypto";
import {createClient} from "@/lib/supabase/server";
import {ADMIN_EMAIL} from "@/lib/admin";
export const runtime="nodejs";
const allowedTags=new Set(["svg","g","path","circle","rect","line","polyline","polygon","ellipse"]);
const allowedAttrs=new Set(["xmlns","viewBox","width","height","d","fill","stroke","stroke-width","stroke-linecap","stroke-linejoin","stroke-miterlimit","opacity","cx","cy","r","rx","ry","x","y","x1","x2","y1","y2","points","transform"]);
function cleanSvg(input:string){
 if(input.length>250000||/<!DOCTYPE|<!ENTITY|<\?xml|<script|foreignObject|javascript:|data:|https?:|url\s*\(/i.test(input))throw new Error("SVG contains unsupported content.");
 const doc=new DOMParser({errorHandler:(level)=>{if(level!=="warning")throw new Error("Malformed SVG.");}}).parseFromString(input,"image/svg+xml");
 const root=doc.documentElement;if(!root||root.tagName!=="svg")throw new Error("File must contain one SVG root.");
 function walk(node:XmlNode){if(node.nodeType===1){const el=node as XmlElement;if(!allowedTags.has(el.tagName))throw new Error("Unsupported SVG element: "+el.tagName);for(let i=0;i<el.attributes.length;i++){const a=el.attributes.item(i)!;if(!allowedAttrs.has(a.name)||/^on/i.test(a.name))throw new Error("Unsupported SVG attribute.");const v=a.value;if(a.name==="d"&&!/^[MmZzLlHhVvCcSsQqTtAa0-9.,+\-\s]*$/.test(v))throw new Error("Invalid SVG path.");if(["width","height","stroke-width","opacity","cx","cy","r","rx","ry","x","y","x1","x2","y1","y2"].includes(a.name)&&!/^[0-9.]+$/.test(v))throw new Error("Invalid SVG measurement.");if(["fill","stroke"].includes(a.name)&&!/^(none|currentColor|#[0-9a-fA-F]{3,8}|[a-zA-Z]{1,20})$/.test(v))throw new Error("Invalid SVG colour.");if(a.name==="viewBox"&&!/^[0-9.,\s+-]+$/.test(v))throw new Error("Invalid SVG viewBox.");if(a.name==="xmlns"&&v!=="http://www.w3.org/2000/svg")throw new Error("Invalid SVG namespace.");if(a.name==="transform"&&!/^[a-zA-Z0-9(),.\s+-]+$/.test(v))throw new Error("Invalid SVG transform.");}}
 else if(node.nodeType===3){if((node.nodeValue||"").trim())throw new Error("Unexpected SVG text.");}
 else throw new Error("Unsupported SVG node.");
 for(let c=node.firstChild;c;c=c.nextSibling)walk(c);
 }
 walk(root);return new XMLSerializer().serializeToString(doc);
}
export async function POST(req:NextRequest){
 if(req.headers.get("origin")!==req.nextUrl.origin)return NextResponse.json({error:"Origin rejected"},{status:403});
 const supabase=await createClient(),{data:{user}}=await supabase.auth.getUser();
 if(!user||!ADMIN_EMAIL||user.email?.toLowerCase()!==ADMIN_EMAIL)return NextResponse.json({error:"Unauthorised"},{status:401});
 const {data:admin}=await supabase.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();if(!admin)return NextResponse.json({error:"Unauthorised"},{status:403});
 const form=await req.formData(),file=form.get("signature"),studentId=String(form.get("studentId")??"");
 if(!(file instanceof File)||file.size>250000||file.type!=="image/svg+xml"||!studentId)return NextResponse.json({error:"Choose an SVG under 250 KB and a student."},{status:400});
 const {data:student}=await supabase.from("students").select("id").eq("id",studentId).maybeSingle();if(!student)return NextResponse.json({error:"Student not found."},{status:400});
 let svg:string;try{svg=cleanSvg(await file.text());}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Invalid SVG."},{status:400});}
 const token=process.env.GITHUB_MEDIA_TOKEN;if(!token)return NextResponse.json({error:"Private media storage is not configured."},{status:503});
 const path="signatures/"+studentId+"-"+randomUUID()+".svg";
 const saved=await fetch("https://api.github.com/repos/Abel-Ajish/class-12n-memory-photos/contents/"+path,{method:"PUT",headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:JSON.stringify({message:"Add class signature",content:Buffer.from(svg).toString("base64")})});
 if(!saved.ok)return NextResponse.json({error:"Could not save SVG to private media storage."},{status:502});
 const {error}=await supabase.from("signatures").upsert({student_id:studentId,svg_path:path,published:false},{onConflict:"student_id"});
 if(error)return NextResponse.json({error:"Signature file saved but database update failed. Re-upload after checking the database."},{status:500});
 return NextResponse.json({ok:true});
}


"use client";
import {useState} from "react";
export default function PhotoUploader({albums}:{albums:{id:string;title:string}[]}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setMessage("");
  try{
   const form=e.currentTarget,file=(form.elements.namedItem("photo") as HTMLInputElement).files?.[0];
   if(!file)throw new Error("Choose a photo first.");
   const bitmap=await createImageBitmap(file);
   const encode=(max:number,quality:number)=>new Promise<Blob>((resolve,reject)=>{const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);const ctx=canvas.getContext("2d");if(!ctx)return reject(new Error("Image processing failed."));ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);canvas.toBlob(b=>b?resolve(b):reject(new Error("WebP conversion failed.")),"image/webp",quality);});
   const [image,thumbnail]=await Promise.all([encode(1600,.82),encode(480,.72)]);bitmap.close();
   if(image.size>8*1024*1024)throw new Error("The compressed image is over 8 MB.");
   const data=new FormData(form);data.delete("photo");data.append("image",image,"photo.webp");data.append("thumbnail",thumbnail,"thumbnail.webp");
   const response=await fetch("/api/admin/media",{method:"POST",body:data});const result=await response.json();if(!response.ok)throw new Error(result.error||"Upload failed.");
   setMessage("Photo saved as a draft. Publish it after checking the consent and caption.");form.reset();
  }catch(err){setMessage(err instanceof Error?err.message:"Upload failed.");}
  finally{setBusy(false);}
 }
 return <form className="admin-form" onSubmit={submit}><label>Photo title<input name="title" maxLength={120} placeholder="Optional caption"/></label><label>Album<select name="albumId"><option value="">No album</option>{albums.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label><label>Photo file<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required/></label><button disabled={busy}>{busy?"Optimising and uploading…":"Upload photo as draft"}</button>{message&&<p role="status">{message}</p>}</form>;
}

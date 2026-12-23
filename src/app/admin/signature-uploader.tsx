"use client";
import {useState} from "react";
export default function SignatureUploader({students}:{students:{id:string;display_name:string}[]}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");try{const form=new FormData(e.currentTarget),res=await fetch("/api/admin/signatures",{method:"POST",body:form}),data=await res.json();if(!res.ok)throw new Error(data.error||"Upload failed.");setMessage("Signature saved as a draft.");e.currentTarget.reset();}catch(err){setMessage(err instanceof Error?err.message:"Upload failed.");}finally{setBusy(false);}}
 return <form className="admin-form" onSubmit={submit}><label>Student<select name="studentId" required defaultValue=""><option value="" disabled>Select student</option>{students.map(s=><option key={s.id} value={s.id}>{s.display_name}</option>)}</select></label><label>SVG signature<input name="signature" type="file" accept=".svg,image/svg+xml" required/></label><button disabled={busy||students.length===0}>{busy?"Checking and uploading…":"Upload signature as draft"}</button>{message&&<p role="status">{message}</p>}</form>;
}

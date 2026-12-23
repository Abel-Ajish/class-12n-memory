"use client";
import {useState} from "react";
import {createClient} from "@/lib/supabase/client";
export default function LoginForm(){
 const [email,setEmail]=useState("admin@example.com"),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");if(email.trim().toLowerCase()!=="admin@example.com"){setMessage("This account is not authorised.");setBusy(false);return;}const supabase=createClient();const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:process.env.NEXT_PUBLIC_AUTH_REDIRECT_URL!,shouldCreateUser:true}});setMessage(error?error.message:"Check your inbox for your secure sign-in link.");setBusy(false);}
 return <form className="login-form" onSubmit={submit}><label htmlFor="email">Administrator email</label><input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/><button disabled={busy}>{busy?"Sendingâ€¦":"Send secure sign-in link"}</button>{message&&<p role="status">{message}</p>}</form>;
}


import Link from "next/link";
const items = [{href:"/signatures",label:"Signatures"},{href:"/memories",label:"Memories"},{href:"/messages",label:"Messages"}];
export function Header(){return <nav className="nav"><Link className="brand" href="/">12<span>—</span>N</Link><div className="navlinks">{items.map(x=><Link href={x.href} key={x.href}>{x.label}</Link>)}</div><Link className="admin-link" href="/admin">Admin ↗</Link></nav>}
export function EmptyState({title,body}:{title:string;body:string}){return <div className="empty"><span className="eyebrow">COMING TOGETHER</span><h2>{title}</h2><p>{body}</p><Link className="back" href="/">← Back home</Link></div>}

"use client"
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HiMenu, HiX } from "react-icons/hi";

export default function Navbar() {
  const [open, setOpen] = useState(false); const [user, setUser] = useState(null); const [ready, setReady] = useState(false); const pathname = usePathname();
  const checkUser = () => fetch("/api/auth/me").then(r => r.json()).then(r => setUser(r.success ? r.user : null)).catch(() => setUser(null)).finally(() => setReady(true));
  useEffect(() => { checkUser(); window.addEventListener("auth-changed", checkUser); return () => window.removeEventListener("auth-changed", checkUser); }, []);
  useEffect(() => setOpen(false), [pathname]);
  const logout = async () => { const r = await fetch("/api/auth/logout", { method: "POST" }).then(x => x.json()); if (r.success) { setUser(null); window.location.href = "/"; } };
  const nav = <><Link href="/shorten">Shorten</Link><Link href="/dashboard">Dashboard</Link><Link href="/about">About</Link></>;
  return <nav className="sticky top-0 z-30 h-16 border-b border-zinc-200 bg-white/95 backdrop-blur-sm"><div className="lp-shell flex h-full items-center justify-between gap-4"><Link href="/" className="flex items-center gap-2 rounded-md px-1 text-lg font-semibold tracking-tight focus-ring"><span className="grid size-7 place-items-center rounded-md bg-zinc-900 text-xs text-white">LP</span>LinkPulse</Link><div className="hidden items-center gap-6 text-sm font-medium text-zinc-600 md:flex">{nav}</div><div className="hidden items-center gap-2 md:flex">{ready && (user ? <><span className="max-w-28 truncate text-xs text-zinc-500">{user.name || user.email}</span><button onClick={logout} className="lp-secondary">Log out</button></> : <><Link className="lp-secondary" href="/login">Log in</Link><Link className="lp-primary" href="/register">Get started</Link></>)}</div><button onClick={() => setOpen(!open)} aria-label="Toggle navigation" className="rounded-md p-2 focus-ring md:hidden">{open ? <HiX size={22}/> : <HiMenu size={22}/>}</button></div>{open && <div className="border-t border-zinc-200 bg-white px-4 py-4 md:hidden"><div className="mx-auto flex max-w-md flex-col gap-3 text-sm font-medium text-zinc-700">{nav}{ready && (user ? <button onClick={logout} className="lp-secondary">Log out</button> : <><Link href="/login">Log in</Link><Link className="lp-primary" href="/register">Get started</Link></>)}</div></div>}</nav>;
}

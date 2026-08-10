"use client"
import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation';
import { HiMenu, HiX } from 'react-icons/hi';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const pathname = usePathname();

  const toggleMenu = () => setIsOpen(!isOpen);
  
  const checkUser = () => {
    fetch("/api/auth/me")
      .then(res => res.json())
      .then(result => {
        if (result.success) {
          setUser(result.user);
        } else {
          setUser(null);
        }
        setAuthLoading(false);
      })
      .catch(err => {
        console.error("Auth status lookup error:", err);
        setUser(null);
        setAuthLoading(false);
      });
  };

  useEffect(() => {
    checkUser();
    // Refresh session indicators when auth status updates
    window.addEventListener("auth-changed", checkUser);
    return () => {
      window.removeEventListener("auth-changed", checkUser);
    };
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      const result = await res.json();
      if (result.success) {
        setUser(null);
        window.dispatchEvent(new Event("auth-changed"));
        window.location.href = "/";
      }
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <>
      <nav className='relative z-30 h-16 bg-white border-b border-slate-200 text-slate-900 flex justify-between items-center px-4 md:px-8'>
          
          <div className='flex justify-between items-center w-full md:w-auto'>
            <Link href="/" className="text-xl font-bold tracking-tight text-slate-900 flex items-center focus-ring rounded-lg px-2 py-1">
              <img className='w-6 h-6 rounded-full mr-2' src='/favicon.ico' alt='logo' />
              <span>LinkPulse</span>
            </Link>
            <div className="md:hidden">
              <button
                onClick={toggleMenu}
                aria-label="Toggle navigation menu"
                className="text-slate-700 hover:text-slate-900 focus-ring rounded-lg p-1.5 cursor-pointer"
              >
                {isOpen ? <HiX size={24} /> : <HiMenu size={24} />}
              </button>
            </div>
          </div>

          <div className={`${isOpen ? 'absolute top-16 left-0 w-full bg-white border-b border-slate-250 p-6 flex flex-col' : 'hidden'} md:flex md:relative md:top-0 md:w-auto md:p-0 md:bg-transparent md:border-none md:flex-row items-center`}>
            <ul className='flex flex-col md:flex-row gap-6 md:gap-8 items-stretch md:items-center font-medium text-sm text-slate-600 w-full md:w-auto'>
              <li>
                <Link href="/" className="hover:text-slate-950 transition duration-150 focus-ring rounded-lg px-2.5 py-1.5 block">Home</Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-slate-950 transition duration-150 focus-ring rounded-lg px-2.5 py-1.5 block">About</Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-slate-950 transition duration-150 focus-ring rounded-lg px-2.5 py-1.5 block">Contact</Link>
              </li>
              {user && (
                <li>
                  <Link href="/dashboard" className="hover:text-slate-950 transition duration-150 focus-ring rounded-lg px-2.5 py-1.5 block">Dashboard</Link>
                </li>
              )}
              <li>
                <Link href="/shorten" className="hover:text-slate-950 transition duration-150 focus-ring rounded-lg px-2.5 py-1.5 block">Shorten Links</Link>
              </li>
              
              {!authLoading && (
                <li className='border-t border-slate-100 md:border-none pt-4 md:pt-0 flex flex-col md:flex-row items-stretch md:items-center gap-3 w-full md:w-auto'>
                  {user ? (
                    <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 w-full">
                      <span className="text-xs font-semibold text-slate-500 truncate max-w-[120px] px-2" title={user.email}>
                        👤 {user.name || user.email.split("@")[0]}
                      </span>
                      <button 
                        onClick={handleLogout}
                        className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition duration-150 shadow-xs cursor-pointer focus-ring w-full text-center"
                      >
                        Logout
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col md:flex-row gap-2 w-full">
                      <Link href="/login" className="w-full">
                        <button className="text-slate-700 hover:bg-slate-50 font-bold px-3.5 py-2 rounded-xl transition duration-150 text-xs w-full text-center cursor-pointer border border-slate-200">
                          Login
                        </button>
                      </Link>
                      <Link href="/register" className="w-full">
                        <button className="bg-violet-600 hover:bg-violet-700 text-white font-bold px-3.5 py-2 rounded-xl transition duration-150 text-xs w-full text-center cursor-pointer shadow-xs focus-ring">
                          Register
                        </button>
                      </Link>
                    </div>
                  )}
                </li>
              )}
            </ul>
          </div>
      </nav>  
  
      { isOpen && (
         <div
           className="fixed inset-0 bg-slate-900/30 z-20 md:hidden"
           onClick={toggleMenu}
         ></div>
      )}
    </>
  )
}

export default Navbar;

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
    // Refresh header dynamic session indicators when auth status updates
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
        // Dispatch event to inform other active hooks
        window.dispatchEvent(new Event("auth-changed"));
        window.location.href = "/";
      }
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <>
      <nav className='relative z-10 h-15 bg-slate-950 text-white md:flex justify-between items-center px-3'>
          
          <div className='flex pt-3 md:pt-0 justify-between'>
          <div className='text-4xl md:text-2xl text-purple-800 font-black font-serif flex justify-center'>
            <img className='w-7 rounded-full mr-2 border-[0.5] border-purple' src='/favicon.ico' alt='logo'></img>
            LinkPulse
          </div>
          <div className="md:hidden">
            <button
              onClick={toggleMenu}
              className="text-white focus:outline-none"
            >
              {isOpen ? <HiX size={30} /> : <HiMenu size={30} />}
            </button>
          </div></div>
          <div className={`${isOpen ? 'block' : 'hidden'} md:block`}>
          <ul className='md:flex justify-center gap-5 items-center font-semibold mt-7 md:mt-0 px-5 md:px-0 text-2xl md:text-base'>
              <Link href="/"><li className='hover:text-purple-500 my-3 hover:cursor-pointer'>Home</li></Link> 
              <Link href="/about"><li className='hover:text-purple-500 my-3 hover:cursor-pointer'>About</li></Link> 
              <Link href="/contact"><li className='hover:text-purple-500 my-3 hover:cursor-pointer'>Contact</li></Link> 
              {user && (
                <Link href="/dashboard"><li className='hover:text-purple-500 my-3 hover:cursor-pointer'>Dashboard</li></Link>
              )}
              <Link href="/shorten"><li className='hover:text-purple-500 my-3 mb-4 md:mb-3 hover:cursor-pointer'>Shorten Links</li></Link>  
              
              {!authLoading && (
                <li className='flex flex-col md:flex-row gap-3 pt-3 md:pt-0 pb-4 md:pb-0'>
                  {user ? (
                    <div className="flex flex-col md:flex-row items-center gap-3">
                      <span className="text-xs md:text-sm text-purple-400 font-bold max-w-[150px] truncate" title={user.email}>
                        👤 {user.name || user.email.split("@")[0]}
                      </span>
                      <button 
                        onClick={handleLogout}
                        className="bg-red-700 hover:bg-red-800 text-white font-bold px-3 py-1.5 rounded-xl hover:cursor-pointer transition duration-200 text-xs w-full md:w-auto text-center"
                      >
                        Logout
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2 w-full md:w-auto">
                      <Link href="/login" className="w-full md:w-auto">
                        <button className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-3.5 py-1.5 rounded-xl hover:cursor-pointer transition duration-200 text-xs w-full">
                          Login
                        </button>
                      </Link>
                      <Link href="/register" className="w-full md:w-auto">
                        <button className="bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold px-3.5 py-1.5 rounded-xl hover:cursor-pointer transition duration-200 text-xs w-full">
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
          className="fixed inset-0 bg-slate-900 bg-opacity-90 z-2 md:hidden"
          onClick={toggleMenu}
        ></div>
     )}
    </>
  )
}

export default Navbar;

import React from 'react'
import Link from 'next/link'

const Footer = () => {
  return (
    <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 text-sm py-12 px-6 md:px-8 mt-auto">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Brand info */}
        <div className="space-y-3 md:col-span-1">
          <div className="text-white font-bold text-lg flex items-center gap-2 font-serif">
            <img className="w-5 h-5 rounded-full" src="/favicon.ico" alt="logo" />
            <span>LinkPulse</span>
          </div>
          <p className="text-xs text-slate-450 leading-relaxed">
            Smart links. Powerful insights. Premium, safe, and efficient URL shortening and analytics tracking for modern teams.
          </p>
        </div>

        {/* Links Grid */}
        <div>
          <h4 className="text-white font-semibold text-xs uppercase tracking-wider mb-4 font-serif">Product</h4>
          <ul className="space-y-2 text-xs">
            <li><Link href="/shorten" className="hover:text-white transition duration-150">Url Shortener</Link></li>
            <li><Link href="/dashboard" className="hover:text-white transition duration-150">Analytics Dashboard</Link></li>
            <li><Link href="/#security" className="hover:text-white transition duration-150">Security Gate</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-xs uppercase tracking-wider mb-4 font-serif">Company</h4>
          <ul className="space-y-2 text-xs">
            <li><Link href="/about" className="hover:text-white transition duration-150">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-white transition duration-150">Contact Support</Link></li>
            <li><a href="https://github.com/Abad-Ali" target="_blank" rel="noreferrer" className="hover:text-white transition duration-150">Github Origin</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-xs uppercase tracking-wider mb-4 font-serif">Contact</h4>
          <ul className="space-y-2 text-xs">
            <li>Email: <a href="mailto:support@linkpulse.com" className="hover:text-white transition duration-150 underline">support@linkpulse.com</a></li>
            <li>Follow: <a href="https://github.com/Abad-Ali" target="_blank" rel="noreferrer" className="hover:text-white transition duration-150 underline">Github Profile</a></li>
          </ul>
        </div>

      </div>

      <div className="max-w-6xl mx-auto border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-4">
        <span>&copy; {new Date().getFullYear()} LinkPulse. All rights reserved.</span>
        <div className="flex gap-4">
          <Link href="/about" className="hover:text-slate-350">Privacy Policy</Link>
          <Link href="/about" className="hover:text-slate-350">Terms of Service</Link>
        </div>
      </div>
    </footer>
  )
}

export default Footer

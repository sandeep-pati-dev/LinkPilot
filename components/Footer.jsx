import React from 'react'

const Footer = () => {
  return (
    <div className='min-h-30 min-w-full bg-slate-950 text-slate-300 flex justify-center items-center'>
      <div className='text-center w-full text-xs md:text-sm p-10 md:p-0'>
          <p>© 2026 LinkPulse. All rights reserved.</p> 
          <p>Shorten your URLs safely and efficiently. Effortlessly shorten and track your URLs.</p> 
          <p>Privacy Policy | Terms of Service | Contact Us: support@linkpulse.com</p>
          <p>Follow us on: 
             [Facebook: LinkPulse] 
             [Twitter: LinkPulse_Link]
             [LinkedIn: LinkPulse]
          </p>
          <p className="text-sm text-gray-500 text-center mt-4">
             This is a project created for educational purposes. Some features may be placeholders.
          </p>
        
      </div>
    </div>
  )
}

export default Footer

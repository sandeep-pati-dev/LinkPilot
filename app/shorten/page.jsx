"use client"
import React from 'react'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'

const Shorten = () => {
    const [url, seturl] = useState("")
    const [shorturl, setshorturl] = useState("")
    const [generated, setgenerated] = useState("")
    const [aliasError, setAliasError] = useState("")
    const [expiration, setExpiration] = useState("never")
    const [customExpiresAt, setCustomExpiresAt] = useState("")
    const [history, setHistory] = useState([])

    useEffect(() => {
      setHistory(JSON.parse(localStorage.getItem("linkpulse_history") || "[]"));
    }, []);

    const validateAlias = (val) => {
      if (!val) {
        setAliasError("");
        return;
      }
      if (val.length < 3) {
        setAliasError("Alias must be at least 3 characters long.");
        return;
      }
      if (val.length > 30) {
        setAliasError("Alias must be less than 30 characters.");
        return;
      }
      const aliasRegex = /^[a-zA-Z0-9-_]+$/;
      if (!aliasRegex.test(val)) {
        setAliasError("Alias can only contain letters, numbers, hyphens (-) and underscores (_).");
        return;
      }
      const reserved = new Set([
        "login", "signup", "dashboard", "api", "admin", "about", "contact",
        "shorten", "favicon.ico", "robots.txt", "sitemap.xml"
      ]);
      if (reserved.has(val.toLowerCase().trim())) {
        setAliasError("This alias is a reserved keyword and cannot be used.");
        return;
      }
      setAliasError("");
    };

    const handleAliasChange = (e) => {
      const val = e.target.value;
      setshorturl(val);
      validateAlias(val);
    };

    const generate = () => {
      if (!url.trim()) {
        alert("Please enter a valid destination URL.");
        return;
      }
      if (aliasError) {
        alert("Please fix the validation errors before generating.");
        return;
      }

      if (expiration === "custom" && !customExpiresAt) {
        alert("Please specify a custom expiration date and time.");
        return;
      }

      const myHeaders = new Headers();
      myHeaders.append("Content-Type", "application/json");
       
      const raw = JSON.stringify({
        url: url.trim(),
        customAlias: shorturl.trim(),
        expiration: expiration,
        customExpiresAt: expiration === "custom" ? customExpiresAt : undefined
      });
       
      const requestOptions = {
        method: "POST",
        headers: myHeaders,
        body: raw,
        redirect: "follow"
      };
       
      fetch("/api/users", requestOptions)
        .then((response) => response.json())
        .then((result) => {
           if (result.success) {
              const host = process.env.NEXT_PUBLIC_HOST || window.location.origin;
              const generatedUrl = `${host}/${result.shorturl}`;
              setgenerated(generatedUrl);

              // Update history
              const newHistoryItem = {
                url: url.trim(),
                shorturl: result.shorturl,
                fullShortUrl: generatedUrl,
                expiresAt: result.expiresAt,
                dateCreated: new Date().toISOString()
              };
              const currentHistory = JSON.parse(localStorage.getItem("linkpulse_history") || "[]");
              const updatedHistory = [newHistoryItem, ...currentHistory];
              localStorage.setItem("linkpulse_history", JSON.stringify(updatedHistory));
              setHistory(updatedHistory);

              seturl("");
              setshorturl("");
              setAliasError("");
              setExpiration("never");
              setCustomExpiresAt("");
           } else {
              alert(result.message || "Failed to generate short URL.");
           }
           console.log(result);
         })
        .catch((error) => {
           console.error(error);
           alert("An error occurred. Please try again.");
        });
    };

    const getLinkStatus = (expiresAt) => {
      if (!expiresAt) return { label: "Active", style: "bg-green-700 text-green-150" };
      const expiry = new Date(expiresAt);
      const now = new Date();
      if (expiry <= now) {
        return { label: "Expired", style: "bg-red-600 text-white" };
      }
      const diffMs = expiry - now;
      const diffHours = diffMs / (60 * 60 * 1000);
      if (diffHours <= 24) {
        return { label: "Expiring Soon", style: "bg-amber-600 text-white" };
      }
      return { label: "Active", style: "bg-green-700 text-green-150" };
    };

    const copyToClipboard = (text) => {
      navigator.clipboard.writeText(text);
      alert("Copied to clipboard!");
    };

  return (
    <div className='min-h-[50vh] md:min-h-[120vh] bg-purple-400 p-15 pb-60'>
      <div className='flex justify-center pb-10'><h1 className='text-4xl text-purple-800 font-black text-center'>LinkPulse - Smart links. Powerful insights.</h1></div>
        <div className='mx-auto max-w-xl bg-purple-300 p-10 rounded-2xl'>
          <h1 className='flex justify-center font-bold font-serif text-3xl mb-5'>Generate your short URLs</h1>
            <div className='mt-3'>
              <label className="block text-sm font-bold mb-1 font-serif text-slate-800">Destination URL</label>
              <input className='px-3 py-2 outline-purple-600 w-full border rounded-2xl mb-5 font-semibold bg-white' type='text' placeholder='Enter your full URL to shorten (e.g. google.com)' value={url} onChange={e=>{seturl(e.target.value)}} />
              
              <label className="block text-sm font-bold mb-1 font-serif text-slate-800">Custom Alias (optional)</label>
              <input className='px-3 py-2 outline-purple-600 w-full border rounded-2xl mb-5 font-semibold bg-white' type='text' placeholder='Pick your custom short link (optional)' value={shorturl} onChange={handleAliasChange}/>
              {aliasError && <p className='text-red-700 text-xs font-bold -mt-4 mb-4 px-2'>{aliasError}</p>}
              
              <label className="block text-sm font-bold mb-1 font-serif text-slate-800">Link Expiration</label>
              <select 
                value={expiration} 
                onChange={e => setExpiration(e.target.value)} 
                className="px-3 py-2 outline-purple-600 w-full border rounded-2xl mb-5 font-semibold bg-white cursor-pointer"
              >
                <option value="never">Never expires</option>
                <option value="1h">1 hour</option>
                <option value="24h">24 hours</option>
                <option value="7d">7 days</option>
                <option value="30d">30 days</option>
                <option value="custom">Custom expiration date/time</option>
              </select>

              {expiration === "custom" && (
                <div className="mb-5">
                  <label className="block text-sm font-bold mb-1 font-serif text-slate-800">Choose Custom Date/Time</label>
                  <input 
                    type="datetime-local" 
                    min={new Date(new Date().getTime() + 60 * 1000).toISOString().slice(0, 16)} 
                    value={customExpiresAt}
                    onChange={e => setCustomExpiresAt(e.target.value)}
                    className="px-3 py-2 outline-purple-600 w-full border rounded-2xl font-semibold bg-white cursor-pointer"
                  />
                </div>
              )}

              <button onClick={generate} disabled={!!aliasError} className={`bg-purple-700 p-3 rounded-2xl text-white font-bold w-full mt-2 mb-3 ${aliasError ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer"}`}>Generate Short URL</button>
            </div>

            {generated && <div className='mb-5'><span className='font-bold text-xl'>Your Link:</span><code> <Link 
            target="_blank" href={generated}>{generated}</Link>
            </code></div>}
            
            <div className="relative w-full h-65">
              <Image className="mix-blend-darken rounded-2xl" src="/generate.jpg" alt="generate_img" width={500} height={500} />
            </div>
        </div>

        {history.length > 0 && (
          <div className='mx-auto max-w-4xl bg-purple-300 p-8 rounded-2xl mt-10 shadow-lg'>
            <h2 className='text-2xl font-bold font-serif mb-5 text-center text-purple-900'>Recently Shortened Links</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs md:text-sm">
                <thead>
                  <tr className="border-b border-purple-400 text-purple-950 font-bold font-serif">
                    <th className="p-3">Original Link</th>
                    <th className="p-3">Short URL</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item, index) => {
                    const status = getLinkStatus(item.expiresAt);
                    return (
                      <tr key={index} className="border-b border-purple-400 hover:bg-purple-250 transition-colors">
                        <td className="p-3 truncate max-w-[200px] font-medium text-slate-800" title={item.url}>{item.url}</td>
                        <td className="p-3">
                          <Link target="_blank" href={item.fullShortUrl} className="text-purple-800 font-bold underline break-all">
                            {item.shorturl}
                          </Link>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${status.style}`}>
                            {status.label}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button 
                            onClick={() => copyToClipboard(item.fullShortUrl)} 
                            className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-200"
                          >
                            Copy Link
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
    </div>  
  )
}

export default Shorten

"use client"
import React from 'react'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import QRCode from 'qrcode'

const Shorten = () => {
    const [url, seturl] = useState("")
    const [shorturl, setshorturl] = useState("")
    const [generated, setgenerated] = useState("")
    const [aliasError, setAliasError] = useState("")
    const [expiration, setExpiration] = useState("never")
    const [customExpiresAt, setCustomExpiresAt] = useState("")
    const [passwordEnabled, setPasswordEnabled] = useState(false)
    const [linkPassword, setLinkPassword] = useState("")
    const [selectedTags, setSelectedTags] = useState([])
    const [history, setHistory] = useState([])
    const [activeQrLink, setActiveQrLink] = useState(null)
    const [qrDataUrl, setQrDataUrl] = useState("")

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

    const handleTagToggle = (tag) => {
      if (selectedTags.includes(tag)) {
        setSelectedTags(prev => prev.filter(t => t !== tag));
      } else {
        setSelectedTags(prev => [...prev, tag]);
      }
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

      if (passwordEnabled && !linkPassword.trim()) {
        alert("Please enter a password for protection.");
        return;
      }

      const myHeaders = new Headers();
      myHeaders.append("Content-Type", "application/json");
       
      const raw = JSON.stringify({
        url: url.trim(),
        customAlias: shorturl.trim(),
        expiration: expiration,
        customExpiresAt: expiration === "custom" ? customExpiresAt : undefined,
        passwordEnabled,
        password: passwordEnabled ? linkPassword.trim() : undefined,
        tags: selectedTags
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
                isProtected: passwordEnabled,
                tags: selectedTags,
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
              setPasswordEnabled(false);
              setLinkPassword("");
              setSelectedTags([]);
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

    const openQrModal = (item) => {
      QRCode.toDataURL(item.fullShortUrl, { width: 300, margin: 2 })
        .then((url) => {
          setQrDataUrl(url);
          setActiveQrLink(item);
        })
        .catch((err) => {
          console.error("Failed to generate QR Code:", err);
          alert("Could not generate QR Code.");
        });
    };

    const downloadQr = () => {
      if (!qrDataUrl || !activeQrLink) return;
      const link = document.createElement("a");
      link.href = qrDataUrl;
      link.download = `qr-${activeQrLink.shorturl}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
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

              {/* Tags Selector Options */}
              <div className="mb-5">
                <label className="block text-sm font-bold mb-1.5 font-serif text-slate-800">Tags / Categories (optional)</label>
                <div className="flex flex-wrap gap-2">
                  {["Work", "Personal", "Marketing", "College", "Projects", "Social"].map(tag => {
                    const isSelected = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleTagToggle(tag)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition duration-200 border cursor-pointer ${isSelected ? "bg-purple-700 text-white border-purple-700 shadow-sm" : "bg-white text-purple-900 border-purple-400 hover:bg-purple-250"}`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Password Protection Toggle */}
              <div className="mb-5">
                <label className="flex items-center gap-2 font-bold font-serif text-slate-800 hover:cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={passwordEnabled} 
                    onChange={e => {
                      setPasswordEnabled(e.target.checked);
                      if (!e.target.checked) setLinkPassword(""); // Clear password input if disabled
                    }}
                    className="w-4 h-4 rounded text-purple-700 bg-white border border-purple-400 cursor-pointer"
                  />
                  Protect this link with a password
                </label>
                {passwordEnabled && (
                  <input
                    type="password"
                    placeholder="Enter Access Password"
                    value={linkPassword}
                    onChange={e => setLinkPassword(e.target.value)}
                    className="px-3.5 py-2.5 outline-purple-600 w-full border rounded-2xl font-semibold bg-white text-sm mt-2"
                    required
                  />
                )}
              </div>

              <button onClick={generate} disabled={!!aliasError} className={`bg-purple-700 p-3 rounded-2xl text-white font-bold w-full mt-2 mb-3 ${aliasError ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer"}`}>Generate Short URL</button>
            </div>

            {generated && (
              <div className='mb-5 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between bg-purple-250 p-4 rounded-xl border border-purple-400'>
                <div className="truncate max-w-[280px]">
                  <span className='font-bold text-lg text-purple-950 block'>Your Link:</span>
                  <code> 
                    <Link target="_blank" href={generated} className="text-purple-800 font-bold underline break-all">{generated}</Link>
                  </code>
                </div>
                <button 
                  onClick={() => openQrModal({ shorturl: generated.split("/").pop(), fullShortUrl: generated })}
                  className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-200 shrink-0"
                >
                  📱 QR Code
                </button>
              </div>
            )}
            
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
                      <tr key={index} className="border-b border-purple-455 hover:bg-purple-250 transition-colors">
                        <td className="p-3 truncate max-w-[200px] font-medium text-slate-800" title={item.url}>{item.url}</td>
                        <td className="p-3">
                          <Link target="_blank" href={item.fullShortUrl} className="text-purple-800 font-bold underline break-all font-serif">
                            /{item.shorturl}
                          </Link>
                          {item.isProtected && <span className="ml-2 text-xs" title="Password Protected">🔒</span>}
                          
                          {/* Render tags */}
                          {item.tags && item.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {item.tags.map(t => (
                                <span key={t} className="bg-purple-200 text-purple-900 text-[9px] font-bold px-1.5 py-0.5 rounded border border-purple-300">
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${status.style}`}>
                            {status.label}
                          </span>
                        </td>
                        <td className="p-3 text-center flex justify-center gap-2">
                          <button 
                            onClick={() => copyToClipboard(item.fullShortUrl)} 
                            className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-200"
                          >
                            Copy
                          </button>
                          <button 
                            onClick={() => openQrModal(item)} 
                            className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-200"
                          >
                            QR Code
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

        {/* QR Code Modal Overlay Dialog */}
        {activeQrLink && (
          <div className="fixed inset-0 bg-slate-900/70 flex justify-center items-center z-50 p-4">
            <div className="bg-purple-300 p-8 rounded-3xl max-w-sm w-full shadow-2xl border border-purple-400 text-center relative">
              <h3 className="text-2xl font-bold font-serif text-purple-950 mb-1">QR Code</h3>
              <p className="text-sm font-semibold text-purple-900 mb-5 truncate px-4" title={activeQrLink.fullShortUrl}>
                /{activeQrLink.shorturl}
              </p>
              
              <div className="bg-white p-3 rounded-2xl inline-block shadow-inner mb-6">
                <img src={qrDataUrl} alt="QR Code" className="w-52 h-52 mx-auto rounded-lg" />
              </div>
              
              <div className="flex flex-col gap-3">
                <button 
                  onClick={downloadQr}
                  className="bg-purple-700 hover:bg-purple-800 text-white font-bold py-2.5 rounded-xl text-sm transition duration-200 hover:cursor-pointer"
                >
                  📥 Download PNG
                </button>
                <button 
                  onClick={() => { setActiveQrLink(null); setQrDataUrl(""); }}
                  className="bg-slate-800 hover:bg-slate-950 text-white font-bold py-2.5 rounded-xl text-sm transition duration-200 hover:cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
    </div>  
  )
}

export default Shorten

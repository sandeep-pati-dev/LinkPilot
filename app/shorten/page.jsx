"use client"
import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import QRCode from 'qrcode'
import { getShortUrl } from '@/lib/shortUrl'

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
              const generatedUrl = getShortUrl(result.shorturl);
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
         })
        .catch((error) => {
           console.error(error);
           alert("An error occurred. Please try again.");
        });
    };

    const getLinkStatus = (expiresAt) => {
      if (!expiresAt) return { label: "Active", style: "bg-green-100 text-green-800" };
      const expiry = new Date(expiresAt);
      const now = new Date();
      if (expiry <= now) {
        return { label: "Expired", style: "bg-red-100 text-red-800" };
      }
      const diffMs = expiry - now;
      const diffHours = diffMs / (60 * 60 * 1000);
      if (diffHours <= 24) {
        return { label: "Expiring Soon", style: "bg-amber-100 text-amber-800" };
      }
      return { label: "Active", style: "bg-green-100 text-green-800" };
    };

    const copyToClipboard = (text) => {
      navigator.clipboard.writeText(text);
      alert("Copied to clipboard!");
    };

    const openQrModal = (item) => {
      const qrLink = { ...item, fullShortUrl: getShortUrl(item.shorturl) };
      QRCode.toDataURL(qrLink.fullShortUrl, { width: 300, margin: 2 })
        .then((url) => {
          setQrDataUrl(url);
          setActiveQrLink(qrLink);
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
    <div className='min-h-[80vh] bg-zinc-50 py-12 px-4 md:px-8 max-w-5xl mx-auto'>
      
      {/* Title */}
      <div className='text-center mb-10'>
        <h1 className='text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight font-serif'>Generate Short URL</h1>
        <p className='text-slate-500 text-sm mt-2'>Smart links. Powerful insights.</p>
      </div>

      {/* Main Creation Card */}
      <div className='max-w-xl mx-auto bg-white border border-slate-200 p-8 rounded-3xl shadow-sm'>
        <div className='space-y-5'>
          
          {/* Destination URL */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-serif">Destination URL</label>
            <input 
              type='text' 
              placeholder='Enter your full URL (e.g. google.com)' 
              value={url} 
              onChange={e => seturl(e.target.value)} 
              className='px-3.5 py-2.5 outline-violet-500 w-full border border-slate-250 rounded-xl font-medium bg-white text-sm text-slate-800'
            />
          </div>
          
          {/* Custom Alias */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-serif">Custom Alias (optional)</label>
            <input 
              type='text' 
              placeholder='Pick your custom short link' 
              value={shorturl} 
              onChange={handleAliasChange}
              className='px-3.5 py-2.5 outline-violet-500 w-full border border-slate-250 rounded-xl font-medium bg-white text-sm text-slate-800'
            />
            {aliasError && <p className='text-red-700 text-xs font-bold mt-1.5 px-1'>{aliasError}</p>}
          </div>
          
          {/* Link Expiration */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-serif">Link Expiration</label>
            <select 
              value={expiration} 
              onChange={e => setExpiration(e.target.value)} 
              className="px-3.5 py-2.5 outline-violet-500 w-full border border-slate-250 rounded-xl font-bold bg-white text-sm cursor-pointer text-slate-850"
            >
              <option value="never">Never expires</option>
              <option value="1h">1 hour</option>
              <option value="24h">24 hours</option>
              <option value="7d">7 days</option>
              <option value="30d">30 days</option>
              <option value="custom">Custom expiration date/time</option>
            </select>

            {expiration === "custom" && (
              <div className="mt-3">
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5 font-serif">Choose Custom Date/Time</label>
                <input 
                  type="datetime-local" 
                  min={new Date(new Date().getTime() + 60 * 1000).toISOString().slice(0, 16)} 
                  value={customExpiresAt}
                  onChange={e => setCustomExpiresAt(e.target.value)}
                  className="px-3.5 py-2.5 outline-violet-500 w-full border border-slate-250 rounded-xl font-semibold bg-white text-sm cursor-pointer text-slate-800"
                />
              </div>
            )}
          </div>

          {/* Tags Categories */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-serif">Tags / Categories (optional)</label>
            <div className="flex flex-wrap gap-2">
              {["Work", "Personal", "Marketing", "College", "Projects", "Social"].map(tag => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleTagToggle(tag)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition duration-150 border cursor-pointer ${isSelected ? "bg-violet-600 text-white border-violet-600 shadow-xs" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Password Protection */}
          <div className="border-t border-slate-100 pt-4 mt-4">
            <label className="flex items-center gap-2 font-bold font-serif text-slate-700 hover:cursor-pointer select-none text-sm">
              <input 
                type="checkbox" 
                checked={passwordEnabled} 
                onChange={e => {
                  setPasswordEnabled(e.target.checked);
                  if (!e.target.checked) setLinkPassword("");
                }}
                className="w-4 h-4 rounded text-violet-600 bg-white border border-slate-300 cursor-pointer focus-ring"
              />
              Protect this link with a password
            </label>
            {passwordEnabled && (
              <input
                type="password"
                placeholder="Enter Access Password"
                value={linkPassword}
                onChange={e => setLinkPassword(e.target.value)}
                className="px-3.5 py-2.5 outline-violet-500 w-full border border-slate-250 rounded-xl font-medium bg-white text-sm mt-3 text-slate-800"
                required
              />
            )}
          </div>

          <button 
            onClick={generate} 
            disabled={!!aliasError} 
            className={`bg-violet-600 hover:bg-violet-700 text-white font-bold py-3 rounded-xl w-full text-sm mt-3 transition duration-150 shadow-md focus-ring ${aliasError ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer"}`}
          >
            Generate Short URL
          </button>
        </div>

        {/* Shorten Success Card */}
        {generated && (
          <div className='mt-6 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between bg-violet-50 border border-violet-100 p-5 rounded-2xl animate-fade-in'>
            <div className="truncate max-w-[280px]">
              <span className='font-bold text-xs text-violet-800 uppercase block tracking-wider font-serif'>Short Link Created:</span>
              <code> 
                <Link target="_blank" href={generated} className="text-violet-700 font-extrabold text-sm underline break-all">{generated}</Link>
              </code>
            </div>
            <button 
              onClick={() => openQrModal({ shorturl: generated.split("/").pop(), fullShortUrl: generated })}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold px-4 py-2 rounded-xl text-xs hover:cursor-pointer transition duration-150 shadow-xs shrink-0 focus-ring"
            >
              📱 QR Code
            </button>
          </div>
        )}
      </div>

      {/* Recent Activity Table (Requirement 10) */}
      {history.length > 0 && (
        <div className='bg-white border border-slate-200 p-6 md:p-8 rounded-3xl shadow-sm mt-12 max-w-4xl mx-auto'>
          <h2 className='text-xl font-bold font-serif mb-5 text-slate-900'>Recently Shortened Links</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs md:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-bold font-serif uppercase tracking-wider text-[10px]">
                  <th className="p-3 pl-0">Original Link</th>
                  <th className="p-3">Short URL</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center pr-0">Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item, index) => {
                  const status = getLinkStatus(item.expiresAt);
                  return (
                    <tr key={index} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="p-3 pl-0 truncate max-w-[220px] font-medium text-slate-650" title={item.url}>{item.url}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <Link target="_blank" href={getShortUrl(item.shorturl)} className="text-violet-650 font-bold underline break-all">
                            /{item.shorturl}
                          </Link>
                          {item.isProtected && <span className="text-xs" title="Password Protected">🔒</span>}
                        </div>
                        {item.tags && item.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {item.tags.map(t => (
                              <span key={t} className="bg-slate-100 text-slate-600 text-[9px] font-bold px-1.5 py-0.5 rounded border border-slate-200">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${status.style}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="p-3 text-center pr-0">
                        <div className="flex justify-center gap-2">
                          <button 
                            onClick={() => copyToClipboard(getShortUrl(item.shorturl))} 
                            className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-150 shadow-xs focus-ring"
                          >
                            Copy
                          </button>
                          <button 
                            onClick={() => openQrModal(item)} 
                            className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-150 shadow-xs focus-ring"
                          >
                            QR Code
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* QR Code Modal Overlay */}
      {activeQrLink && (
        <div className="fixed inset-0 bg-slate-900/30 flex justify-center items-center z-50 p-4">
          <div className="bg-white p-8 rounded-3xl max-w-sm w-full shadow-lg border border-slate-200 text-center relative animate-fade-in">
            <h3 className="text-xl font-bold font-serif text-slate-900 mb-1">QR Code</h3>
            <p className="text-xs font-semibold text-slate-500 mb-5 truncate px-4" title={activeQrLink.fullShortUrl}>
              /{activeQrLink.shorturl}
            </p>
            
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 inline-block shadow-inner mb-6">
              <img src={qrDataUrl} alt="QR Code" className="w-48 h-48 mx-auto rounded-lg" />
            </div>
            
            <div className="flex flex-col gap-2">
              <button 
                onClick={downloadQr}
                className="bg-violet-600 hover:bg-violet-700 text-white font-bold py-2.5 rounded-xl text-xs transition duration-150 cursor-pointer shadow-xs focus-ring"
              >
                📥 Download PNG
              </button>
              <button 
                onClick={() => { setActiveQrLink(null); setQrDataUrl(""); }}
                className="text-slate-500 hover:bg-slate-50 border border-slate-200 font-bold py-2.5 rounded-xl text-xs transition duration-150 cursor-pointer focus-ring"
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

"use client"
import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function Dashboard() {
  const router = useRouter()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const loadLinks = () => {
      setLoading(true)
      setError("")
      fetch("/api/links")
        .then(res => {
          if (res.status === 401) {
            // Unauthorized: redirect to login
            router.push("/login")
            return null;
          }
          return res.json()
        })
        .then(result => {
          if (!result) return;
          if (result.success) {
            setHistory(result.links)
          } else {
            setError(result.message || "Failed to load links.")
          }
          setLoading(false)
        })
        .catch(err => {
          console.error(err)
          setError("An error occurred while loading dashboard.")
          setLoading(false)
        })
    }
    loadLinks()
  }, [router])

  const handleDelete = async (shorturl) => {
    if (!confirm(`Are you sure you want to delete /${shorturl}? This will permanently delete the short link and all click analytics.`)) {
      return;
    }
    
    try {
      const res = await fetch(`/api/links?shorturl=${shorturl}`, {
        method: "DELETE"
      });
      const result = await res.json();
      
      if (result.success) {
        setHistory(prev => prev.filter(item => item.shorturl !== shorturl))
      } else {
        alert(result.message || "Failed to delete link.")
      }
    } catch (err) {
      console.error(err)
      alert("An unexpected error occurred.")
    }
  }

  const getLinkStatus = (expiresAt) => {
    if (!expiresAt) return { label: "Active", style: "bg-green-700 text-green-150" }
    const expiry = new Date(expiresAt)
    const now = new Date()
    if (expiry <= now) {
      return { label: "Expired", style: "bg-red-600 text-white" }
    }
    const diffMs = expiry - now
    const diffHours = diffMs / (60 * 60 * 1000)
    if (diffHours <= 24) {
      return { label: "Expiring Soon", style: "bg-amber-600 text-white" }
    }
    return { label: "Active", style: "bg-green-700 text-green-150" }
  }

  const totalLinks = history.length
  const totalClicks = history.reduce((sum, item) => sum + (item.clicks || 0), 0)

  if (loading) {
    return (
      <div className="min-h-screen bg-purple-200 flex flex-col justify-center items-center p-5">
        <div className="w-12 h-12 border-4 border-purple-700 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-purple-950 font-serif font-bold text-lg">Loading your dashboard...</p>
      </div>
    )
  }

  if (history.length === 0) {
    return (
      <div className="min-h-screen bg-purple-200 flex flex-col justify-center items-center p-5">
        <div className="max-w-md w-full bg-purple-300 p-8 rounded-3xl shadow-xl text-center border border-purple-400">
          <div className="text-6xl mb-4">📊</div>
          <h1 className="text-3xl font-extrabold text-purple-950 mb-3 font-serif">No Shortened Links</h1>
          <p className="text-slate-800 text-base font-medium mb-6 leading-relaxed">
            You don&apos;t have any shortened links yet. Shorten a link and track detailed analytics!
          </p>
          <Link href="/shorten" className="inline-block bg-purple-700 hover:bg-purple-800 text-white font-bold py-3.5 px-7 rounded-2xl transition duration-200 hover:cursor-pointer shadow-md">
            Shorten a Link Now
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-purple-200 p-6 md:p-15">
      <div className="max-w-6xl mx-auto animate-fade-in">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-extrabold text-purple-950 font-serif">Analytics Dashboard</h1>
            <p className="text-purple-900 font-medium mt-1">Smart links. Powerful insights.</p>
          </div>
          <Link href="/shorten" className="bg-purple-700 hover:bg-purple-800 text-white font-bold py-3 px-6 rounded-2xl transition duration-200 hover:cursor-pointer shadow-md text-sm">
            + Shorten New Link
          </Link>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-405 text-red-700 rounded-2xl font-semibold">
            ⚠️ {error}
          </div>
        )}

        {/* Global Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          <div className="bg-purple-300 p-6 rounded-2xl shadow-md border border-purple-400">
            <span className="text-purple-900 text-sm font-bold block uppercase tracking-wider font-serif">Total Shortened Links</span>
            <span className="text-4xl font-black text-purple-950 mt-1 block">{totalLinks}</span>
          </div>
          <div className="bg-purple-300 p-6 rounded-2xl shadow-md border border-purple-400">
            <span className="text-purple-900 text-sm font-bold block uppercase tracking-wider font-serif">Total Clicks (Human)</span>
            <span className="text-4xl font-black text-purple-950 mt-1 block">
              {totalClicks.toLocaleString()}
            </span>
          </div>
          <div className="bg-purple-300 p-6 rounded-2xl shadow-md border border-purple-400 sm:col-span-2 lg:col-span-1">
            <span className="text-purple-900 text-sm font-bold block uppercase tracking-wider font-serif">Status Summary</span>
            <span className="text-lg font-bold text-purple-950 mt-2 flex items-center gap-3">
              <span className="px-2 py-0.5 rounded bg-green-700 text-green-150 text-xs">Active Links</span>
              <span>{history.filter(item => getLinkStatus(item.expiresAt).label === "Active").length}</span>
            </span>
          </div>
        </div>

        {/* Links Table */}
        <div className="bg-purple-300 p-6 rounded-2xl shadow-lg border border-purple-400">
          <h2 className="text-2xl font-bold font-serif text-purple-950 mb-5">Your Shortened Links</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs md:text-sm">
              <thead>
                <tr className="border-b border-purple-400 text-purple-950 font-bold font-serif">
                  <th className="p-4">Original Destination</th>
                  <th className="p-4">Short Link</th>
                  <th className="p-4 text-center">Clicks</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item, index) => {
                  const status = getLinkStatus(item.expiresAt);
                  const host = typeof window !== 'undefined' ? window.location.origin : '';
                  const fullShortUrl = `${host}/${item.shorturl}`;
                  return (
                    <tr key={index} className="border-b border-purple-450 hover:bg-purple-250 transition-colors">
                      <td className="p-4 max-w-[240px] truncate text-slate-800 font-medium" title={item.url}>
                        {item.url}
                      </td>
                      <td className="p-4 font-bold text-purple-900">
                        <Link target="_blank" href={fullShortUrl} className="underline break-all">
                          /{item.shorturl}
                        </Link>
                      </td>
                      <td className="p-4 text-center font-bold text-purple-950">
                        {(item.clicks || 0).toLocaleString()}
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${status.style}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="p-4 text-center flex justify-center gap-2">
                        <Link 
                          href={`/dashboard/links/${item.shorturl}/analytics`}
                          className="inline-block bg-purple-700 hover:bg-purple-800 text-white font-bold px-3 py-2 rounded-xl text-xs hover:cursor-pointer transition duration-200 shadow-sm"
                        >
                          📊 Analytics
                        </Link>
                        <button 
                          onClick={() => handleDelete(item.shorturl)}
                          className="inline-block bg-red-700 hover:bg-red-800 text-white font-bold px-3 py-2 rounded-xl text-xs hover:cursor-pointer transition duration-200 shadow-sm"
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

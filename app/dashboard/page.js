"use client"
import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { TableRowSkeleton, CardSkeleton } from '@/components/SkeletonLoader'

export default function Dashboard() {
  const router = useRouter()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Filter & Search States
  const [searchVal, setSearchVal] = useState("")
  const [search, setSearch] = useState("")
  const [tag, setTag] = useState("")
  const [status, setStatus] = useState("all")
  const [sortBy, setSortBy] = useState("newest")
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 1, currentPage: 1, limit: 10 })

  // Edit Modal States
  const [editingLink, setEditingLink] = useState(null)
  const [editUrl, setEditUrl] = useState("")
  const [editExpiresAt, setEditExpiresAt] = useState("")
  const [editPasswordEnabled, setEditPasswordEnabled] = useState(false)
  const [editPassword, setEditPassword] = useState("")
  const [editTags, setEditTags] = useState([])
  const [saving, setSaving] = useState(false)

  // Fetch paginated and filtered links
  const loadLinks = useCallback(() => {
    setLoading(true)
    setError("")
    
    const queryParams = new URLSearchParams({
      search,
      tag,
      status,
      sortBy,
      page: page.toString(),
      limit: "10"
    })

    fetch(`/api/links?${queryParams.toString()}`)
      .then(res => {
        if (res.status === 401) {
          router.push("/login")
          return null
        }
        return res.json()
      })
      .then(result => {
        if (!result) return
        if (result.success) {
          setHistory(result.links)
          setPagination(result.pagination)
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
  }, [router, search, tag, status, sortBy, page])

  useEffect(() => {
    loadLinks()
  }, [loadLinks])

  // Trigger search filters
  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    setSearch(searchVal)
  }

  const handleFilterChange = (val, type) => {
    setPage(1)
    if (type === "tag") setTag(val)
    if (type === "status") setStatus(val)
    if (type === "sortBy") setSortBy(val)
  }

  const handleDelete = async (shorturl) => {
    if (!confirm(`Are you sure you want to delete /${shorturl}? This will permanently delete the short link and all click analytics.`)) {
      return
    }
    
    try {
      const res = await fetch(`/api/links?shorturl=${shorturl}`, {
        method: "DELETE"
      })
      const result = await res.json()
      
      if (result.success) {
        loadLinks()
      } else {
        alert(result.message || "Failed to delete link.")
      }
    } catch (err) {
      console.error(err)
      alert("An unexpected error occurred.")
    }
  }

  const openEditModal = (item) => {
    setEditingLink(item)
    setEditUrl(item.url)
    setEditExpiresAt(item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : "")
    setEditPasswordEnabled(item.isProtected)
    setEditPassword("")
    setEditTags(item.tags || [])
  }

  const handleEditTagToggle = (tagItem) => {
    if (editTags.includes(tagItem)) {
      setEditTags(prev => prev.filter(t => t !== tagItem))
    } else {
      setEditTags(prev => [...prev, tagItem])
    }
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      const res = await fetch("/api/links", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shorturl: editingLink.shorturl,
          url: editUrl.trim(),
          expiresAt: editExpiresAt === "" ? null : editExpiresAt,
          passwordEnabled: editPasswordEnabled,
          password: editPasswordEnabled ? editPassword.trim() : "",
          tags: editTags
        })
      })
      const result = await res.json()

      if (result.success) {
        setEditingLink(null)
        loadLinks()
      } else {
        alert(result.message || "Failed to save changes.")
      }
    } catch (err) {
      console.error(err)
      alert("An error occurred while saving updates.")
    } finally {
      setSaving(false)
    }
  }

  const getLinkStatus = (expiresAt) => {
    if (!expiresAt) return { label: "Active", style: "bg-green-50 text-green-700 border border-green-200" }
    const expiry = new Date(expiresAt)
    const now = new Date()
    if (expiry <= now) {
      return { label: "Expired", style: "bg-red-50 text-red-700 border border-red-200" }
    }
    const diffMs = expiry - now
    const diffHours = diffMs / (60 * 60 * 1000)
    if (diffHours <= 24) {
      return { label: "Expiring Soon", style: "bg-amber-50 text-amber-700 border border-amber-200" }
    }
    return { label: "Active", style: "bg-green-50 text-green-700 border border-green-200" }
  }

  const totalLinks = history.length
  const totalClicks = history.reduce((sum, item) => sum + (item.clicks || 0), 0)

  return (
    <div className="bg-zinc-50 py-12 px-4 md:px-8 max-w-6xl mx-auto">
      <div className="animate-fade-in">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 font-serif tracking-tight">Analytics Dashboard</h1>
            <p className="text-slate-500 text-xs md:text-sm mt-1">Smart links. Powerful insights.</p>
          </div>
          <Link href="/shorten" className="bg-violet-600 hover:bg-violet-700 text-white font-bold py-2.5 px-5 rounded-xl transition duration-150 shadow-xs text-xs shrink-0 cursor-pointer focus-ring">
            + Shorten New Link
          </Link>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-sm font-semibold">
            ⚠️ {error}
          </div>
        )}

        {/* Global Summary Metrics (Pulsing Card Skeletons on loading) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {loading && history.length === 0 ? (
            Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)
          ) : (
            <>
              <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-xs">
                <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-wider block font-serif">Total Shortened Links</span>
                <span className="text-3xl font-black text-slate-900 mt-2 block">{totalLinks}</span>
              </div>
              <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-xs">
                <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-wider block font-serif">Total Clicks (Human)</span>
                <span className="text-3xl font-black text-slate-900 mt-2 block">
                  {totalClicks.toLocaleString()}
                </span>
              </div>
              <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-xs sm:col-span-2 lg:col-span-1">
                <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-wider block font-serif">Status Summary</span>
                <div className="text-sm font-bold text-slate-900 mt-3 flex items-center gap-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200 text-xs font-black">Active Links</span>
                  <span>{history.filter(item => getLinkStatus(item.expiresAt).label === "Active").length}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Filter Toolbar Panel */}
        <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs mb-8 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          
          {/* Search form */}
          <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 max-w-sm shrink-0">
            <input 
              type="text" 
              placeholder="Search destination or alias..." 
              value={searchVal}
              onChange={e => setSearchVal(e.target.value)}
              className="px-3.5 py-2.5 outline-violet-500 w-full border border-slate-200 rounded-xl bg-white text-xs md:text-sm font-semibold text-slate-800 focus-ring"
            />
            <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs hover:cursor-pointer transition duration-150 shadow-xs shrink-0 focus-ring">
              Search
            </button>
          </form>

          {/* Filtering selectors */}
          <div className="flex flex-wrap gap-3 items-center">
            
            {/* Tag Filter */}
            <div className="flex flex-col">
              <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider mb-1 font-serif">Filter by Tag</label>
              <select 
                value={tag} 
                onChange={e => handleFilterChange(e.target.value, "tag")}
                className="px-3 py-2 outline-violet-500 rounded-xl border border-slate-200 bg-white font-bold text-xs cursor-pointer text-slate-800"
              >
                <option value="">All Tags</option>
                <option value="Work">Work</option>
                <option value="Personal">Personal</option>
                <option value="Marketing">Marketing</option>
                <option value="College">College</option>
                <option value="Projects">Projects</option>
                <option value="Social">Social</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex flex-col">
              <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider mb-1 font-serif">Filter by Status</label>
              <select 
                value={status} 
                onChange={e => handleFilterChange(e.target.value, "status")}
                className="px-3 py-2 outline-violet-500 rounded-xl border border-slate-200 bg-white font-bold text-xs cursor-pointer text-slate-800"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="expiring_soon">Expiring Soon</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            {/* Sort Filter */}
            <div className="flex flex-col">
              <label className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider mb-1 font-serif">Sort Listings</label>
              <select 
                value={sortBy} 
                onChange={e => handleFilterChange(e.target.value, "sortBy")}
                className="px-3 py-2 outline-violet-500 rounded-xl border border-slate-200 bg-white font-bold text-xs cursor-pointer text-slate-800"
              >
                <option value="newest">Newest First</option>
                <option value="clicks">Most Clicks</option>
                <option value="expiration">Expiration Date</option>
              </select>
            </div>

          </div>
        </div>

        {/* Links Table/Listings Panel */}
        <div className="bg-white border border-slate-200 p-6 md:p-8 rounded-3xl shadow-xs mb-8">
          <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-3">
            <h2 className="text-xl font-bold font-serif text-slate-900">Shortened Links ({pagination.total})</h2>
            {tag && <span className="bg-violet-100 text-violet-850 font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wide">Tag: {tag}</span>}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs md:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-bold font-serif uppercase tracking-wider text-[10px]">
                  <th className="p-4 pl-0">Short URL & Expiration</th>
                  <th className="p-4">Destination URL</th>
                  <th className="p-4 text-center">Tags</th>
                  <th className="p-4 text-center">Clicks</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-center pr-0">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  // Pulse skeleton rows during API load (Requirement 6)
                  Array.from({ length: 5 }).map((_, idx) => <TableRowSkeleton key={idx} />)
                ) : history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-20 text-slate-500 font-medium font-serif bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      📭 No links found matching the filter selection.
                    </td>
                  </tr>
                ) : (
                  history.map((item, index) => {
                    const status = getLinkStatus(item.expiresAt);
                    const host = typeof window !== 'undefined' ? window.location.origin : '';
                    const fullShortUrl = `${host}/${item.shorturl}`;
                    const expLabel = item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : "Never Expires";

                    return (
                      <tr key={index} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                        
                        {/* Short URL alias & expiration */}
                        <td className="p-4 pl-0">
                          <div className="font-bold text-slate-900 whitespace-nowrap">
                            <Link target="_blank" href={fullShortUrl} className="text-violet-650 hover:text-violet-800 underline break-all focus-ring rounded-md">
                              /{item.shorturl}
                            </Link>
                            {item.isProtected && <span className="ml-1.5 text-xs" title="Password Protected">🔒</span>}
                          </div>
                          <span className="text-[10px] text-slate-500 block font-semibold mt-1">Expiry: {expLabel}</span>
                        </td>

                        {/* Destination URL */}
                        <td className="p-4 max-w-[200px] truncate text-slate-600 font-medium font-mono" title={item.url}>
                          {item.url}
                        </td>

                        {/* Tags display */}
                        <td className="p-4 text-center">
                          {item.tags && item.tags.length > 0 ? (
                            <div className="flex flex-wrap justify-center gap-1">
                              {item.tags.map(t => (
                                <span key={t} className="bg-slate-100 text-slate-700 text-[9px] font-bold px-1.5 py-0.5 rounded border border-slate-200">
                                  {t}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-xs italic">-</span>
                          )}
                        </td>

                        {/* Clicks */}
                        <td className="p-4 text-center font-bold text-slate-800">
                          {(item.clicks || 0).toLocaleString()}
                        </td>

                        {/* Status */}
                        <td className="p-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${status.style}`}>
                            {status.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="p-4 text-center pr-0">
                          <div className="flex justify-center gap-1.5 whitespace-nowrap">
                            <Link 
                              href={`/dashboard/links/${item.shorturl}/analytics`}
                              className="border border-violet-200 text-violet-700 hover:bg-violet-50 bg-white font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-150 focus-ring"
                            >
                              📊 Stats
                            </Link>
                            <button 
                              onClick={() => openEditModal(item)}
                              className="border border-slate-200 text-slate-700 hover:bg-slate-50 bg-white font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-150 focus-ring"
                            >
                              ✏] Edit
                            </button>
                            <button 
                              onClick={() => handleDelete(item.shorturl)}
                              className="border border-red-200 text-red-700 hover:bg-red-50 bg-white font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-150 focus-ring"
                            >
                              🗑] Delete
                            </button>
                          </div>
                        </td>

                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer controls */}
          {!loading && pagination.pages > 1 && (
            <div className="flex justify-between items-center mt-6 pt-4 border-t border-slate-100">
              <span className="text-xs md:text-sm font-semibold text-slate-500">
                Page {pagination.currentPage} of {pagination.pages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                  className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-150 focus-ring"
                >
                  ← Previous
                </button>
                <button
                  disabled={page >= pagination.pages}
                  onClick={() => setPage(prev => Math.min(prev + 1, pagination.pages))}
                  className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed font-bold px-3 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-150 focus-ring"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Link Modal (Requirement 5) */}
      {editingLink && (
        <div className="fixed inset-0 bg-slate-900/30 flex justify-center items-center z-50 p-4 animate-fade-in">
          <div className="bg-white p-8 rounded-3xl max-w-md w-full shadow-lg border border-slate-200">
            <h3 className="text-xl font-bold font-serif text-slate-900 mb-5">Edit Short Link (/{editingLink.shorturl})</h3>
            
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-serif">Original URL</label>
                <input 
                  type="text" 
                  value={editUrl} 
                  onChange={e => setEditUrl(e.target.value)} 
                  className="px-3.5 py-2.5 outline-violet-500 w-full border border-slate-200 rounded-xl font-medium bg-white text-sm text-slate-800 focus-ring"
                  required 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 font-serif">Expiration Date</label>
                <input 
                  type="datetime-local" 
                  value={editExpiresAt} 
                  onChange={e => setEditExpiresAt(e.target.value)} 
                  className="px-3.5 py-2.5 outline-violet-500 w-full border border-slate-200 rounded-xl font-medium bg-white text-sm cursor-pointer text-slate-800 focus-ring"
                />
                <button 
                  type="button" 
                  onClick={() => setEditExpiresAt("")}
                  className="text-[10px] text-violet-700 hover:text-violet-900 font-bold mt-1.5 block cursor-pointer"
                >
                  Clear Expiration (Never Expires)
                </button>
              </div>

              {/* Tag Categories Modifiers */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-serif">Tags / Categories</label>
                <div className="flex flex-wrap gap-1.5">
                  {["Work", "Personal", "Marketing", "College", "Projects", "Social"].map(tagItem => {
                    const isSelected = editTags.includes(tagItem)
                    return (
                      <button
                        key={tagItem}
                        type="button"
                        onClick={() => handleEditTagToggle(tagItem)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition duration-150 cursor-pointer ${isSelected ? "bg-violet-600 text-white border-violet-600 shadow-xs" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}
                      >
                        {tagItem}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 font-bold font-serif text-slate-700 hover:cursor-pointer select-none text-xs md:text-sm">
                  <input 
                    type="checkbox" 
                    checked={editPasswordEnabled} 
                    onChange={e => {
                      setEditPasswordEnabled(e.target.checked);
                      if (!e.target.checked) setEditPassword("");
                    }}
                    className="w-4 h-4 rounded text-violet-650 bg-white border border-slate-300 cursor-pointer focus-ring"
                  />
                  Protect this link with a password
                </label>
                {editPasswordEnabled && (
                  <div className="mt-2.5">
                    <input
                      type="password"
                      placeholder={editingLink.isProtected ? "Enter new password (leave blank to keep current)" : "Enter Access Password"}
                      value={editPassword}
                      onChange={e => setEditPassword(e.target.value)}
                      className="px-3.5 py-2.5 outline-violet-500 w-full border border-slate-200 rounded-xl font-medium bg-white text-sm text-slate-800 focus-ring"
                      required={!editingLink.isProtected}
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-3">
                <button 
                  type="submit" 
                  disabled={saving}
                  className="flex-1 bg-violet-600 hover:bg-violet-700 text-white font-bold py-2.5 rounded-xl text-xs transition duration-150 shadow-xs cursor-pointer focus-ring"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button 
                  type="button" 
                  onClick={() => setEditingLink(null)}
                  className="flex-1 text-slate-500 hover:bg-slate-50 border border-slate-200 font-bold py-2.5 rounded-xl text-xs transition duration-150 cursor-pointer focus-ring"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

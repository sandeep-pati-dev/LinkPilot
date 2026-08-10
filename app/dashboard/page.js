"use client"
import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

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
        // Reload current page links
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

  return (
    <div className="min-h-screen bg-purple-200 p-6 md:p-15">
      <div className="max-w-6xl mx-auto animate-fade-in">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-extrabold text-purple-950 font-serif">Analytics Dashboard</h1>
            <p className="text-purple-900 font-medium mt-1">Smart links. Powerful insights.</p>
          </div>
          <Link href="/shorten" className="bg-purple-700 hover:bg-purple-800 text-white font-bold py-3 px-6 rounded-2xl transition duration-200 hover:cursor-pointer shadow-md text-sm shrink-0">
            + Shorten New Link
          </Link>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-405 text-red-700 rounded-2xl font-semibold">
            ⚠️ {error}
          </div>
        )}

        {/* Filter Toolbar Panel (Requirement 3) */}
        <div className="bg-purple-300 p-6 rounded-3xl shadow-md border border-purple-400 mb-8 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          
          {/* Search form */}
          <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 max-w-sm shrink-0">
            <input 
              type="text" 
              placeholder="Search destination or alias..." 
              value={searchVal}
              onChange={e => setSearchVal(e.target.value)}
              className="px-3.5 py-2.5 outline-purple-600 w-full border border-purple-400 rounded-2xl bg-white text-xs md:text-sm font-semibold text-slate-800"
            />
            <button type="submit" className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-4 py-2 rounded-2xl text-xs hover:cursor-pointer transition duration-200 shadow-sm shrink-0">
              Search
            </button>
          </form>

          {/* Filtering Dropdowns */}
          <div className="flex flex-wrap gap-3 items-center">
            
            {/* Tag Filter */}
            <div className="flex flex-col">
              <label className="text-[10px] font-extrabold uppercase text-purple-900 tracking-wider mb-1 font-serif">Filter by Tag</label>
              <select 
                value={tag} 
                onChange={e => handleFilterChange(e.target.value, "tag")}
                className="px-3 py-2 outline-purple-600 rounded-2xl border border-purple-400 bg-white font-bold text-xs cursor-pointer text-purple-950"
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
              <label className="text-[10px] font-extrabold uppercase text-purple-900 tracking-wider mb-1 font-serif">Filter by Status</label>
              <select 
                value={status} 
                onChange={e => handleFilterChange(e.target.value, "status")}
                className="px-3 py-2 outline-purple-600 rounded-2xl border border-purple-400 bg-white font-bold text-xs cursor-pointer text-purple-950"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="expiring_soon">Expiring Soon</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            {/* Sort Filter */}
            <div className="flex flex-col">
              <label className="text-[10px] font-extrabold uppercase text-purple-900 tracking-wider mb-1 font-serif">Sort Listings</label>
              <select 
                value={sortBy} 
                onChange={e => handleFilterChange(e.target.value, "sortBy")}
                className="px-3 py-2 outline-purple-600 rounded-2xl border border-purple-400 bg-white font-bold text-xs cursor-pointer text-purple-950"
              >
                <option value="newest">Newest First</option>
                <option value="clicks">Most Clicks</option>
                <option value="expiration">Expiration Date</option>
              </select>
            </div>

          </div>
        </div>

        {/* Links Table/Listings Panel */}
        <div className="bg-purple-300 p-6 rounded-2xl shadow-lg border border-purple-400 mb-8">
          <div className="flex justify-between items-center mb-5 border-b border-purple-350 pb-3">
            <h2 className="text-2xl font-bold font-serif text-purple-950">Shortened Links ({pagination.total})</h2>
            {tag && <span className="bg-purple-700 text-white font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wide">Tag: {tag}</span>}
          </div>

          {loading && history.length === 0 ? (
            <div className="flex flex-col justify-center items-center py-20 bg-purple-250 border border-dashed border-purple-400 rounded-2xl">
              <div className="w-10 h-10 border-4 border-purple-700 border-t-transparent rounded-full animate-spin"></div>
              <p className="mt-4 text-purple-950 font-serif font-bold text-sm">Querying matching links...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-20 text-slate-800 font-bold bg-purple-250 border border-dashed border-purple-400 rounded-2xl">
              📭 No links found matching the filter selection.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs md:text-sm">
                <thead>
                  <tr className="border-b border-purple-400 text-purple-950 font-bold font-serif">
                    <th className="p-4">Short URL & Expiration</th>
                    <th className="p-4">Destination URL</th>
                    <th className="p-4 text-center">Tags</th>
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
                    const expLabel = item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : "Never Expires";

                    return (
                      <tr key={index} className="border-b border-purple-455 hover:bg-purple-250 transition-colors">
                        
                        {/* Short URL alias & expiration */}
                        <td className="p-4">
                          <div className="font-bold text-purple-900 whitespace-nowrap">
                            <Link target="_blank" href={fullShortUrl} className="underline break-all">
                              /{item.shorturl}
                            </Link>
                            {item.isProtected && <span className="ml-2 text-xs" title="Password Protected">🔒</span>}
                          </div>
                          <span className="text-[10px] text-slate-700 block font-semibold mt-1">Expiry: {expLabel}</span>
                        </td>

                        {/* Destination URL */}
                        <td className="p-4 max-w-[200px] truncate text-slate-800 font-medium font-mono" title={item.url}>
                          {item.url}
                        </td>

                        {/* Tags display */}
                        <td className="p-4 text-center">
                          {item.tags && item.tags.length > 0 ? (
                            <div className="flex flex-wrap justify-center gap-1">
                              {item.tags.map(t => (
                                <span key={t} className="bg-purple-200 text-purple-900 text-[9px] font-bold px-1.5 py-0.5 rounded border border-purple-355 shadow-sm">
                                  {t}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-600 text-xs italic">-</span>
                          )}
                        </td>

                        {/* Clicks */}
                        <td className="p-4 text-center font-bold text-purple-950">
                          {(item.clicks || 0).toLocaleString()}
                        </td>

                        {/* Status */}
                        <td className="p-4 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${status.style}`}>
                            {status.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="p-4 text-center flex justify-center gap-1.5 whitespace-nowrap">
                          <Link 
                            href={`/dashboard/links/${item.shorturl}/analytics`}
                            className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-200 shadow-sm"
                          >
                            📊 Analytics
                          </Link>
                          <button 
                            onClick={() => openEditModal(item)}
                            className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-200 shadow-sm"
                          >
                            ✏️ Edit
                          </button>
                          <button 
                            onClick={() => handleDelete(item.shorturl)}
                            className="bg-red-700 hover:bg-red-800 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs hover:cursor-pointer transition duration-200 shadow-sm"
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
          )}

          {/* Pagination Footer controls (Requirement 8) */}
          {pagination.pages > 1 && (
            <div className="flex justify-between items-center mt-6 pt-4 border-t border-purple-400">
              <span className="text-xs md:text-sm font-semibold text-purple-900">
                Page {pagination.currentPage} of {pagination.pages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                  className="bg-purple-700 hover:bg-purple-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold px-4 py-2 rounded-2xl text-xs hover:cursor-pointer transition duration-200 shadow-sm"
                >
                  ← Previous
                </button>
                <button
                  disabled={page >= pagination.pages}
                  onClick={() => setPage(prev => Math.min(prev + 1, pagination.pages))}
                  className="bg-purple-700 hover:bg-purple-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold px-4 py-2 rounded-2xl text-xs hover:cursor-pointer transition duration-200 shadow-sm"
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
        <div className="fixed inset-0 bg-slate-900/70 flex justify-center items-center z-50 p-4 animate-fade-in">
          <div className="bg-purple-300 p-8 rounded-3xl max-w-md w-full shadow-2xl border border-purple-400">
            <h3 className="text-2xl font-bold font-serif text-purple-950 mb-5">Edit Short Link (/{editingLink.shorturl})</h3>
            
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1 font-serif">Original URL</label>
                <input 
                  type="text" 
                  value={editUrl} 
                  onChange={e => setEditUrl(e.target.value)} 
                  className="px-3.5 py-2 w-full border rounded-xl font-semibold bg-white text-sm text-slate-800 outline-purple-600"
                  required 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1 font-serif">Expiration Date</label>
                <input 
                  type="datetime-local" 
                  value={editExpiresAt} 
                  onChange={e => setEditExpiresAt(e.target.value)} 
                  className="px-3.5 py-2 w-full border rounded-xl font-semibold bg-white text-sm cursor-pointer text-slate-800 outline-purple-600"
                />
                <button 
                  type="button" 
                  onClick={() => setEditExpiresAt("")}
                  className="text-[10px] text-purple-800 hover:text-purple-950 font-bold mt-1 block"
                >
                  Clear Expiration (Never Expires)
                </button>
              </div>

              {/* Tag Categories Modifiers (Requirement 2) */}
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5 font-serif">Tags / Categories</label>
                <div className="flex flex-wrap gap-1.5">
                  {["Work", "Personal", "Marketing", "College", "Projects", "Social"].map(tagItem => {
                    const isSelected = editTags.includes(tagItem)
                    return (
                      <button
                        key={tagItem}
                        type="button"
                        onClick={() => handleEditTagToggle(tagItem)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition duration-200 cursor-pointer ${isSelected ? "bg-purple-700 text-white border-purple-700 shadow-sm" : "bg-white text-purple-900 border-purple-400 hover:bg-purple-250"}`}
                      >
                        {tagItem}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 font-bold font-serif text-slate-800 hover:cursor-pointer select-none text-xs md:text-sm">
                  <input 
                    type="checkbox" 
                    checked={editPasswordEnabled} 
                    onChange={e => {
                      setEditPasswordEnabled(e.target.checked);
                      if (!e.target.checked) setEditPassword("");
                    }}
                    className="w-4 h-4 rounded text-purple-700 bg-white border border-purple-400 cursor-pointer"
                  />
                  Protect this link with a password
                </label>
                {editPasswordEnabled && (
                  <div className="mt-2">
                    <input
                      type="password"
                      placeholder={editingLink.isProtected ? "Enter new password (leave blank to keep current)" : "Enter Access Password"}
                      value={editPassword}
                      onChange={e => setEditPassword(e.target.value)}
                      className="px-3.5 py-2 w-full border rounded-xl font-semibold bg-white text-sm text-slate-800 outline-purple-600"
                      required={!editingLink.isProtected}
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-3">
                <button 
                  type="submit" 
                  disabled={saving}
                  className="flex-1 bg-purple-700 hover:bg-purple-800 text-white font-bold py-2.5 rounded-xl text-sm transition duration-200 hover:cursor-pointer shadow-md"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button 
                  type="button" 
                  onClick={() => setEditingLink(null)}
                  className="flex-1 bg-slate-800 hover:bg-slate-950 text-white font-bold py-2.5 rounded-xl text-sm transition duration-200 hover:cursor-pointer"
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

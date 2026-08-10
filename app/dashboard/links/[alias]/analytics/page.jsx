"use client"
import React, { useState, useEffect } from 'react'
import Link from 'next/link'

export default function AnalyticsPage({ params }) {
  // Unwrap route params
  const { alias } = React.use(params)

  const [range, setRange] = useState("7d")
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    setLoading(true)
    setError("")

    fetch(`/api/analytics/${alias}?range=${range}`)
      .then(res => res.json())
      .then(result => {
        if (result.success) {
          setData(result)
        } else {
          setError(result.message || "Failed to load link analytics.")
        }
        setLoading(false)
      })
      .catch(err => {
        console.error(err)
        setError("An error occurred while loading analytics details.")
        setLoading(false)
      })
  }, [alias, range])

  const formatTrendLabel = (dateStr, activeRange) => {
    if (!dateStr) return ""
    if (activeRange === "24h") {
      // Return HH:00 from YYYY-MM-DD HH:00
      return dateStr.split(" ").pop()
    }
    // Return MM-DD from YYYY-MM-DD
    const parts = dateStr.split("-")
    if (parts.length >= 3) {
      return `${parts[1]}-${parts[2]}`
    }
    return dateStr
  }

  const formatTimestamp = (isoStr) => {
    if (!isoStr) return ""
    const d = new Date(isoStr)
    return d.toISOString().replace("T", " ").slice(0, 19) + " UTC"
  }

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-purple-200 flex flex-col justify-center items-center p-5">
        <div className="w-12 h-12 border-4 border-purple-700 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-purple-950 font-serif font-bold text-lg">Loading analytics details...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-purple-200 flex flex-col justify-center items-center p-5">
        <div className="max-w-md w-full bg-purple-300 p-8 rounded-3xl shadow-xl text-center border border-purple-400">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-3xl font-extrabold text-purple-950 mb-3 font-serif">Failed to Load</h1>
          <p className="text-slate-800 text-base font-medium mb-6 leading-relaxed">
            {error}
          </p>
          <Link href="/dashboard" className="inline-block bg-purple-700 hover:bg-purple-800 text-white font-bold py-3 px-6 rounded-xl transition duration-200 hover:cursor-pointer shadow-sm">
            Back to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  const { link, stats, rangeStats } = data
  const { totalClicks, clicksToday, clicks7Days, clicks30Days } = stats
  const { trend, devices, browsers, os, referrers, countries, recentClicks } = rangeStats

  // Calculate range total clicks for percentages
  const rangeTotalClicks = devices.reduce((sum, item) => sum + item.count, 0)
  const maxTrendCount = trend.length > 0 ? Math.max(...trend.map(t => t.count), 1) : 1

  return (
    <div className="min-h-screen bg-purple-200 p-6 md:p-15">
      <div className="max-w-6xl mx-auto animate-fade-in">
        {/* Navigation & Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-purple-350 pb-5">
          <div>
            <Link href="/dashboard" className="text-purple-800 hover:text-purple-950 text-sm font-bold flex items-center gap-2 mb-2 transition duration-200">
              ← Back to Dashboard
            </Link>
            <h1 className="text-3xl font-extrabold text-purple-950 font-serif truncate max-w-lg" title={link.url}>
              Analytics for /{link.shorturl}
            </h1>
            <p className="text-slate-700 text-xs md:text-sm truncate mt-1">
              Destination: <a href={link.url} target="_blank" className="underline hover:text-purple-900 font-semibold">{link.url}</a>
            </p>
          </div>

          {/* Date Filter Selector */}
          <div className="bg-purple-300 p-1.5 rounded-2xl flex gap-1 border border-purple-400 shrink-0 shadow-inner">
            {[
              { id: "24h", label: "24 Hours" },
              { id: "7d", label: "7 Days" },
              { id: "30d", label: "30 Days" },
              { id: "all", label: "All Time" }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setRange(f.id)}
                className={`px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all duration-200 hover:cursor-pointer ${range === f.id ? "bg-purple-700 text-white shadow-md" : "text-purple-900 hover:bg-purple-250"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Global Summary Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Clicks (Human)", val: totalClicks },
            { label: "Clicks Today", val: clicksToday },
            { label: "Last 7 Days", val: clicks7Days },
            { label: "Last 30 Days", val: clicks30Days }
          ].map((c, i) => (
            <div key={i} className="bg-purple-300 p-5 rounded-2xl shadow-md border border-purple-400">
              <span className="text-purple-900 text-[10px] md:text-xs font-extrabold uppercase tracking-wider block font-serif leading-none">{c.label}</span>
              <span className="text-2xl md:text-3xl font-black text-purple-950 block mt-2">{c.val.toLocaleString()}</span>
            </div>
          ))}
        </div>

        {/* Trend Panel */}
        <div className="bg-purple-300 p-6 rounded-2xl shadow-md border border-purple-400 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg md:text-xl font-bold font-serif text-purple-950">Clicks Trend ({range === "all" ? "All Time" : range})</h3>
            <span className="text-xs bg-purple-700 text-white font-bold px-3 py-1 rounded-full uppercase">
              {rangeTotalClicks} Clicks in selection
            </span>
          </div>

          {trend.length === 0 ? (
            <div className="h-64 flex justify-center items-center text-slate-800 font-bold border border-dashed border-purple-400 rounded-xl bg-purple-250">
              📭 No click history recorded for this date range.
            </div>
          ) : (
            <div>
              <div className="h-64 flex items-end justify-between gap-1 pt-6 border-b border-purple-450 px-2 overflow-x-auto">
                {trend.map((t, idx) => {
                  const percentageHeight = (t.count / maxTrendCount) * 100
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center group min-w-[20px]">
                      <div 
                        className="w-full bg-purple-700 hover:bg-purple-900 rounded-t transition-all duration-300 relative"
                        style={{ height: `${Math.max(percentageHeight, 5)}%` }}
                      >
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 bg-slate-900 text-white text-[10px] font-semibold px-2 py-1 rounded shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 mb-2 z-10 whitespace-nowrap">
                          {t.count} clicks ({formatTrendLabel(t.date, range)})
                        </div>
                      </div>
                      {/* labels */}
                      <span className="text-[9px] font-bold text-purple-950 mt-2 truncate max-w-full text-center hidden sm:block">
                        {formatTrendLabel(t.date, range)}
                      </span>
                    </div>
                  )
                })}
              </div>
              <p className="text-center text-[10px] text-slate-700 font-semibold mt-3 sm:hidden">
                Tap or hover trend bars to inspect count details.
              </p>
            </div>
          )}
        </div>

        {/* Breakdown Panels Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          
          {/* Referrers */}
          <div className="bg-purple-300 p-6 rounded-2xl shadow-md border border-purple-400">
            <h3 className="text-lg font-bold font-serif text-purple-950 mb-5 border-b border-purple-400 pb-2">Top Referrers</h3>
            {referrers.length === 0 ? (
              <p className="text-sm font-semibold text-slate-800 text-center py-10">No referrer details recorded.</p>
            ) : (
              referrers.map((item, idx) => {
                const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                return (
                  <div key={idx} className="mb-4">
                    <div className="flex justify-between font-bold text-xs md:text-sm text-purple-950 mb-1">
                      <span className="truncate max-w-[200px]" title={item.name}>{item.name}</span>
                      <span>{item.count} ({pct}%)</span>
                    </div>
                    <div className="w-full bg-purple-200 h-3 rounded-full overflow-hidden border border-purple-350">
                      <div className="bg-purple-700 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Countries */}
          <div className="bg-purple-300 p-6 rounded-2xl shadow-md border border-purple-400">
            <h3 className="text-lg font-bold font-serif text-purple-950 mb-5 border-b border-purple-400 pb-2">Geographic Summary</h3>
            {countries.length === 0 ? (
              <p className="text-sm font-semibold text-slate-800 text-center py-10">No geographic data recorded.</p>
            ) : (
              countries.map((item, idx) => {
                const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                return (
                  <div key={idx} className="mb-4">
                    <div className="flex justify-between font-bold text-xs md:text-sm text-purple-950 mb-1">
                      <span>🌍 {item.name}</span>
                      <span>{item.count} ({pct}%)</span>
                    </div>
                    <div className="w-full bg-purple-200 h-3 rounded-full overflow-hidden border border-purple-350">
                      <div className="bg-purple-700 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Devices */}
          <div className="bg-purple-300 p-6 rounded-2xl shadow-md border border-purple-400">
            <h3 className="text-lg font-bold font-serif text-purple-950 mb-5 border-b border-purple-400 pb-2">Devices</h3>
            {devices.length === 0 ? (
              <p className="text-sm font-semibold text-slate-800 text-center py-10">No device data recorded.</p>
            ) : (
              devices.map((item, idx) => {
                const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                return (
                  <div key={idx} className="mb-4">
                    <div className="flex justify-between font-bold text-xs md:text-sm text-purple-950 mb-1">
                      <span>📱 {item.name}</span>
                      <span>{item.count} ({pct}%)</span>
                    </div>
                    <div className="w-full bg-purple-200 h-3 rounded-full overflow-hidden border border-purple-350">
                      <div className="bg-purple-700 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Browsers & OS (Shared block) */}
          <div className="bg-purple-300 p-6 rounded-2xl shadow-md border border-purple-400">
            <h3 className="text-lg font-bold font-serif text-purple-950 mb-5 border-b border-purple-400 pb-2">Browsers & OS</h3>
            {browsers.length === 0 && os.length === 0 ? (
              <p className="text-sm font-semibold text-slate-800 text-center py-10">No browser/OS data recorded.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-bold uppercase text-purple-900 mb-3 font-serif">Top Browsers</h4>
                  {browsers.slice(0, 5).map((item, idx) => {
                    const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                    return (
                      <div key={idx} className="mb-3">
                        <div className="flex justify-between font-bold text-xs text-purple-950 mb-0.5">
                          <span className="truncate max-w-[100px]">{item.name}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="w-full bg-purple-200 h-2 rounded-full overflow-hidden border border-purple-350">
                          <div className="bg-purple-700 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase text-purple-900 mb-3 font-serif">Top Systems</h4>
                  {os.slice(0, 5).map((item, idx) => {
                    const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                    return (
                      <div key={idx} className="mb-3">
                        <div className="flex justify-between font-bold text-xs text-purple-950 mb-0.5">
                          <span className="truncate max-w-[100px]">{item.name}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="w-full bg-purple-200 h-2 rounded-full overflow-hidden border border-purple-350">
                          <div className="bg-purple-700 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Log */}
        <div className="bg-purple-300 p-6 rounded-2xl shadow-md border border-purple-400">
          <h3 className="text-lg font-bold font-serif text-purple-950 mb-5 border-b border-purple-400 pb-2">Recent Click Logs</h3>
          {recentClicks.length === 0 ? (
            <p className="text-sm font-semibold text-slate-800 text-center py-8">No clicks recorded in this range.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs md:text-sm">
                <thead>
                  <tr className="border-b border-purple-400 text-purple-950 font-bold font-serif">
                    <th className="p-3">Timestamp (UTC)</th>
                    <th className="p-3">Referrer</th>
                    <th className="p-3 text-center">Device</th>
                    <th className="p-3 text-center">Browser/OS</th>
                    <th className="p-3 text-center">Country</th>
                  </tr>
                </thead>
                <tbody>
                  {recentClicks.map((click, idx) => (
                    <tr key={idx} className="border-b border-purple-450 hover:bg-purple-250 transition-colors">
                      <td className="p-3 font-semibold text-slate-800 whitespace-nowrap">
                        {formatTimestamp(click.timestamp)}
                      </td>
                      <td className="p-3 max-w-[180px] truncate text-purple-900 font-medium" title={click.referrer}>
                        {click.referrer}
                      </td>
                      <td className="p-3 text-center font-bold text-slate-700">
                        {click.device}
                      </td>
                      <td className="p-3 text-center text-slate-700">
                        {click.browser} on {click.os}
                      </td>
                      <td className="p-3 text-center font-extrabold text-purple-950">
                        🌍 {click.country}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

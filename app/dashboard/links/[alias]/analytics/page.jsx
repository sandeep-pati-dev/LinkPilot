"use client"
import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { CardSkeleton, ChartSkeleton } from '@/components/SkeletonLoader'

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
      return dateStr.split(" ").pop()
    }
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

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col justify-center items-center p-5">
        <div className="max-w-md w-full bg-white border border-slate-200 p-8 rounded-3xl shadow-sm text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h1 className="text-2xl font-extrabold text-slate-900 mb-3 font-serif">Failed to Load</h1>
          <p className="text-slate-600 text-sm font-medium mb-6 leading-relaxed">
            {error}
          </p>
          <Link href="/dashboard" className="inline-block bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-xl transition duration-150 shadow-xs text-xs focus-ring">
            Back to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  const link = data?.link
  const stats = data?.stats
  const rangeStats = data?.rangeStats

  const totalClicks = stats?.totalClicks || 0
  const clicksToday = stats?.clicksToday || 0
  const clicks7Days = stats?.clicks7Days || 0
  const clicks30Days = stats?.clicks30Days || 0

  const trend = rangeStats?.trend || []
  const devices = rangeStats?.devices || []
  const browsers = rangeStats?.browsers || []
  const os = rangeStats?.os || []
  const referrers = rangeStats?.referrers || []
  const countries = rangeStats?.countries || []
  const recentClicks = rangeStats?.recentClicks || []

  const rangeTotalClicks = devices.reduce((sum, item) => sum + item.count, 0)
  const maxTrendCount = trend.length > 0 ? Math.max(...trend.map(t => t.count), 1) : 1

  return (
    <div className="bg-zinc-50 py-12 px-4 md:px-8 max-w-6xl mx-auto min-h-screen">
      <div className="animate-fade-in">
        
        {/* Navigation & Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 border-b border-slate-200 pb-6">
          <div>
            <Link href="/dashboard" className="text-slate-500 hover:text-slate-900 text-xs font-bold flex items-center gap-2 mb-2 transition duration-150 focus-ring rounded">
              ← Back to Dashboard
            </Link>
            <h1 className="text-3xl font-extrabold text-slate-900 font-serif truncate max-w-lg" title={link?.shorturl}>
              Analytics for /{link?.shorturl || alias}
            </h1>
            {link && (
              <p className="text-slate-500 text-xs truncate mt-1">
                Destination: <a href={link.url} target="_blank" className="underline hover:text-violet-700 font-semibold">{link.url}</a>
              </p>
            )}
          </div>

          {/* Date Filter Selector */}
          <div className="bg-white border border-slate-200 p-1 rounded-xl flex gap-1 shrink-0 shadow-xs">
            {[
              { id: "24h", label: "24h" },
              { id: "7d", label: "7d" },
              { id: "30d", label: "30d" },
              { id: "all", label: "All" }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setRange(f.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-150 cursor-pointer ${range === f.id ? "bg-slate-900 text-white shadow-sm" : "text-slate-655 hover:bg-slate-50"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Global Summary Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {loading && !data ? (
            Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
          ) : (
            <>
              {[
                { label: "Total Clicks (Human)", val: totalClicks },
                { label: "Clicks Today", val: clicksToday },
                { label: "Last 7 Days", val: clicks7Days },
                { label: "Last 30 Days", val: clicks30Days }
              ].map((c, i) => (
                <div key={i} className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                  <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-wider block font-serif leading-none">{c.label}</span>
                  <span className="text-2xl md:text-3xl font-black text-slate-900 block mt-2">{c.val.toLocaleString()}</span>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Trend Panel */}
        <div className="mb-8">
          {loading && !data ? (
            <ChartSkeleton />
          ) : (
            <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold font-serif text-slate-900">Clicks Trend ({range === "all" ? "All Time" : range})</h3>
                <span className="text-xs bg-slate-100 text-slate-700 font-bold px-3 py-1 rounded-full border border-slate-200">
                  {rangeTotalClicks} Clicks
                </span>
              </div>

              {trend.length === 0 ? (
                <div className="h-64 flex justify-center items-center text-slate-500 font-medium border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                  📭 No click history recorded for this date range.
                </div>
              ) : (
                <div>
                  <div className="h-64 flex items-end justify-between gap-1 pt-6 border-b border-slate-150 px-2 overflow-x-auto">
                    {trend.map((t, idx) => {
                      const percentageHeight = (t.count / maxTrendCount) * 100
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center group min-w-[20px]">
                          <div 
                            className="w-full bg-violet-600 hover:bg-violet-700 rounded-t transition-all duration-150 relative"
                            style={{ height: `${Math.max(percentageHeight, 5)}%` }}
                          >
                            {/* Tooltip */}
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 bg-slate-900 text-white text-[10px] font-semibold px-2 py-1 rounded shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 mb-2 z-10 whitespace-nowrap">
                              {t.count} clicks ({formatTrendLabel(t.date, range)})
                            </div>
                          </div>
                          <span className="text-[9px] font-bold text-slate-500 mt-2 truncate max-w-full text-center hidden sm:block">
                            {formatTrendLabel(t.date, range)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  <p className="text-center text-[10px] text-slate-400 mt-3 sm:hidden">
                    Tap or hover trend bars to inspect count details.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Breakdown Panels Grid */}
        {!loading && data && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            
            {/* Referrers */}
            <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs">
              <h3 className="text-lg font-bold font-serif text-slate-900 mb-5 border-b border-slate-100 pb-2">Top Referrers</h3>
              {referrers.length === 0 ? (
                <p className="text-xs font-semibold text-slate-400 text-center py-10">No referrer details recorded.</p>
              ) : (
                referrers.map((item, idx) => {
                  const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                  return (
                    <div key={idx} className="mb-4">
                      <div className="flex justify-between font-bold text-xs text-slate-800 mb-1">
                        <span className="truncate max-w-[200px]" title={item.name}>{item.name}</span>
                        <span>{item.count} ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                        <div className="bg-violet-650 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Countries */}
            <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs">
              <h3 className="text-lg font-bold font-serif text-slate-900 mb-5 border-b border-slate-100 pb-2">Geographic Summary</h3>
              {countries.length === 0 ? (
                <p className="text-xs font-semibold text-slate-400 text-center py-10">No geographic data recorded.</p>
              ) : (
                countries.map((item, idx) => {
                  const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                  return (
                    <div key={idx} className="mb-4">
                      <div className="flex justify-between font-bold text-xs text-slate-800 mb-1">
                        <span>🌍 {item.name}</span>
                        <span>{item.count} ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                        <div className="bg-violet-650 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Devices */}
            <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs">
              <h3 className="text-lg font-bold font-serif text-slate-900 mb-5 border-b border-slate-100 pb-2">Devices</h3>
              {devices.length === 0 ? (
                <p className="text-xs font-semibold text-slate-400 text-center py-10">No device data recorded.</p>
              ) : (
                devices.map((item, idx) => {
                  const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                  return (
                    <div key={idx} className="mb-4">
                      <div className="flex justify-between font-bold text-xs text-slate-800 mb-1">
                        <span>📱 {item.name}</span>
                        <span>{item.count} ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                        <div className="bg-violet-650 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Browsers & OS */}
            <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-xs">
              <h3 className="text-lg font-bold font-serif text-slate-900 mb-5 border-b border-slate-100 pb-2">Browsers & OS</h3>
              {browsers.length === 0 && os.length === 0 ? (
                <p className="text-xs font-semibold text-slate-400 text-center py-10">No browser/OS data recorded.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-[10px] font-extrabold uppercase text-slate-500 mb-3 font-serif tracking-wider">Top Browsers</h4>
                    {browsers.slice(0, 5).map((item, idx) => {
                      const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                      return (
                        <div key={idx} className="mb-3">
                          <div className="flex justify-between font-bold text-xs text-slate-700 mb-0.5">
                            <span className="truncate max-w-[100px]">{item.name}</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                            <div className="bg-violet-650 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div>
                    <h4 className="text-[10px] font-extrabold uppercase text-slate-500 mb-3 font-serif tracking-wider">Top Systems</h4>
                    {os.slice(0, 5).map((item, idx) => {
                      const pct = rangeTotalClicks > 0 ? ((item.count / rangeTotalClicks) * 100).toFixed(1) : 0
                      return (
                        <div key={idx} className="mb-3">
                          <div className="flex justify-between font-bold text-xs text-slate-700 mb-0.5">
                            <span className="truncate max-w-[100px]">{item.name}</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                            <div className="bg-violet-650 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

        {/* Recent Activity clicks */}
        {!loading && data && (
          <div className="bg-white border border-slate-200 p-6 md:p-8 rounded-3xl shadow-xs">
            <h3 className="text-xl font-bold font-serif text-slate-900 mb-5">Recent Clicks Activity</h3>
            {recentClicks.length === 0 ? (
              <p className="text-xs font-semibold text-slate-400 text-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                No recent click details logged.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs md:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-bold font-serif uppercase tracking-wider text-[10px]">
                      <th className="p-3 pl-0">Timestamp</th>
                      <th className="p-3">Country</th>
                      <th className="p-3">Referrer</th>
                      <th className="p-3">Device / Browser</th>
                      <th className="p-3 pr-0">OS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentClicks.slice(0, 10).map((click, idx) => (
                      <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50/30 transition-colors">
                        <td className="p-3 pl-0 font-medium text-slate-500 whitespace-nowrap">{formatTimestamp(click.timestamp)}</td>
                        <td className="p-3 font-semibold text-slate-800">🌍 {click.country || "Unknown"}</td>
                        <td className="p-3 font-medium text-slate-600 truncate max-w-[150px]" title={click.referrer}>{click.referrer || "Direct"}</td>
                        <td className="p-3 font-semibold text-slate-700 whitespace-nowrap">
                          {click.device || "Desktop"} / <span className="font-normal text-slate-600 text-xs">{click.browser || "Unknown"}</span>
                        </td>
                        <td className="p-3 pr-0 font-medium text-slate-600">{click.os || "Unknown"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}

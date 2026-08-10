import React from 'react'

export function CardSkeleton() {
  return (
    <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm animate-pulse">
      <div className="h-3 bg-slate-200 rounded-full w-1/3 mb-3"></div>
      <div className="h-7 bg-slate-200 rounded-lg w-1/2"></div>
    </div>
  )
}

export function TableRowSkeleton() {
  return (
    <tr className="border-b border-slate-150 animate-pulse">
      <td className="p-4"><div className="h-4 bg-slate-200 rounded w-2/3"></div></td>
      <td className="p-4"><div className="h-4 bg-slate-200 rounded w-1/2"></div></td>
      <td className="p-4"><div className="h-4 bg-slate-200 rounded w-1/4 mx-auto"></div></td>
      <td className="p-4"><div className="h-4 bg-slate-200 rounded w-12 mx-auto"></div></td>
      <td className="p-4"><div className="h-6 bg-slate-200 rounded-full w-16 mx-auto"></div></td>
      <td className="p-4"><div className="h-8 bg-slate-200 rounded-xl w-24 mx-auto"></div></td>
    </tr>
  )
}

export function ChartSkeleton() {
  return (
    <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm animate-pulse">
      <div className="flex justify-between items-center mb-6">
        <div className="h-4 bg-slate-200 rounded-full w-1/4"></div>
        <div className="h-5 bg-slate-200 rounded-full w-20"></div>
      </div>
      <div className="h-48 bg-slate-50 rounded-xl flex items-end justify-between p-4 gap-2 border border-slate-100">
        <div className="h-8 bg-slate-200 rounded-t w-full"></div>
        <div className="h-20 bg-slate-200 rounded-t w-full"></div>
        <div className="h-14 bg-slate-200 rounded-t w-full"></div>
        <div className="h-32 bg-slate-200 rounded-t w-full"></div>
        <div className="h-24 bg-slate-200 rounded-t w-full"></div>
        <div className="h-10 bg-slate-200 rounded-t w-full"></div>
        <div className="h-28 bg-slate-200 rounded-t w-full"></div>
      </div>
    </div>
  )
}

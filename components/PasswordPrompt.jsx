"use client"
import React, { useState } from 'react'

export default function PasswordPrompt({ alias }) {
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const res = await fetch("/api/users/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alias, password })
      })
      const result = await res.json()

      if (result.success) {
        // Redirection on correct password
        window.location.href = result.url
      } else {
        setError(result.message || "Incorrect password. Please try again.")
        setLoading(false)
      }
    } catch (err) {
      console.error("Unlock request failed:", err)
      setError("An unexpected error occurred. Please try again.")
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-purple-200 flex flex-col justify-center items-center p-5">
      <div className="max-w-md w-full bg-purple-300 p-8 rounded-3xl shadow-xl text-center border border-purple-400">
        <div className="text-5xl mb-4">🔒</div>
        <h1 className="text-3xl font-extrabold text-purple-950 mb-2 font-serif">Protected Link</h1>
        <p className="text-slate-800 text-base font-medium mb-6">This link requires a password to continue.</p>

        {error && (
          <div className="mb-5 p-3.5 bg-red-100 border border-red-405 text-red-700 rounded-xl text-xs font-bold">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            placeholder="Enter Link Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="px-4 py-3 outline-purple-600 w-full border rounded-xl font-semibold bg-white text-sm text-center"
            required
            autoFocus
          />

          <button
            type="submit"
            disabled={loading}
            className={`bg-purple-700 hover:bg-purple-800 text-white font-bold py-3 rounded-xl w-full text-sm transition duration-200 shadow-md ${loading ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer"}`}
          >
            {loading ? "Unlocking..." : "Unlock & Continue"}
          </button>
        </form>
      </div>
    </div>
  )
}

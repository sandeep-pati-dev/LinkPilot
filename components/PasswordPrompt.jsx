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
    <div className="min-h-screen bg-zinc-50 flex flex-col justify-center items-center p-5">
      <div className="lp-card max-w-md w-full p-8 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <h1 className="text-3xl font-semibold text-zinc-950 mb-2">Protected Link</h1>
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
            className="lp-input text-center"
            required
            autoFocus
          />

          <button
            type="submit"
            disabled={loading}
            className={`lp-primary w-full ${loading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
          >
            {loading ? "Unlocking..." : "Unlock & Continue"}
          </button>
        </form>
      </div>
    </div>
  )
}

"use client"
import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    if (!email || !password) {
      setError("Please fill in all fields.")
      setLoading(false)
      return
    }

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      })
      const result = await response.json()

      if (result.success) {
        setSuccess("Login successful! Syncing links...")
        
        // Synchronize local anonymous link history with the user's account
        try {
          const localHistory = JSON.parse(localStorage.getItem("linkpulse_history") || "[]")
          if (localHistory.length > 0) {
            const shorturls = localHistory.map(item => item.shorturl)
            await fetch("/api/auth/sync", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ shorturls })
            })
            // Clear local storage since they are now stored safely in the database
            localStorage.removeItem("linkpulse_history")
          }
        } catch (syncErr) {
          console.error("Local links synchronization failed:", syncErr)
        }

        // Notify Navbar profile mount update
        window.dispatchEvent(new Event("auth-changed"))

        // Redirect user to dashboard
        router.push("/dashboard")
      } else {
        setError(result.message || "Invalid credentials. Please try again.")
        setLoading(false)
      }
    } catch (err) {
      console.error(err)
      setError("An unexpected error occurred. Please try again.")
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] bg-purple-400 flex flex-col justify-center items-center p-6 pb-20">
      <div className="max-w-md w-full bg-purple-300 p-10 rounded-3xl shadow-xl border border-purple-450">
        <h1 className="text-3xl font-extrabold text-purple-950 font-serif text-center mb-1">Welcome Back</h1>
        <p className="text-purple-900 text-center text-sm font-medium mb-8">Access your LinkPulse dashboard</p>

        {error && (
          <div className="mb-5 p-3.5 bg-red-100 border border-red-400 text-red-700 rounded-xl text-xs font-bold">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="mb-5 p-3.5 bg-green-150 border border-green-700 text-green-950 rounded-xl text-xs font-bold">
            ✅ {success}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1 font-serif">Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="px-3.5 py-2.5 outline-purple-600 w-full border rounded-xl font-semibold bg-white text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1 font-serif">Password</label>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="px-3.5 py-2.5 outline-purple-600 w-full border rounded-xl font-semibold bg-white text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`bg-purple-700 hover:bg-purple-800 text-white font-bold py-3 rounded-xl w-full text-sm transition duration-200 shadow-md ${loading ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer"}`}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="text-center text-xs text-purple-950 font-medium mt-6">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="underline hover:text-purple-900 font-bold">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}

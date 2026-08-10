"use client"
import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const handleRegister = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    // Basic Validations
    if (!name || !email || !password || !confirmPassword) {
      setError("Please fill in all fields.")
      setLoading(false)
      return
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.")
      setLoading(false)
      return
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      setLoading(false)
      return
    }

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      })
      const result = await response.json()

      if (result.success) {
        setSuccess("Registration complete! Redirecting to login...")
        setTimeout(() => {
          router.push("/login")
        }, 1500)
      } else {
        setError(result.message || "Failed to create account.")
        setLoading(false)
      }
    } catch (err) {
      console.error(err)
      setError("An unexpected error occurred. Please try again.")
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[85vh] bg-purple-400 flex flex-col justify-center items-center p-6 pb-20">
      <div className="max-w-md w-full bg-purple-300 p-10 rounded-3xl shadow-xl border border-purple-450">
        <h1 className="text-3xl font-extrabold text-purple-950 font-serif text-center mb-1">Create Account</h1>
        <p className="text-purple-900 text-center text-sm font-medium mb-8">Join LinkPulse and track your short URLs</p>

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

        <form onSubmit={handleRegister} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1 font-serif">Full Name</label>
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={e => setName(e.target.value)}
              className="px-3.5 py-2.5 outline-purple-600 w-full border rounded-xl font-semibold bg-white text-sm"
              required
            />
          </div>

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
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1 font-serif">Password (min 6 chars)</label>
            <input
              type="password"
              placeholder="Create password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="px-3.5 py-2.5 outline-purple-600 w-full border rounded-xl font-semibold bg-white text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1 font-serif">Confirm Password</label>
            <input
              type="password"
              placeholder="Repeat password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              className="px-3.5 py-2.5 outline-purple-600 w-full border rounded-xl font-semibold bg-white text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`bg-purple-700 hover:bg-purple-800 text-white font-bold py-3 rounded-xl w-full text-sm transition duration-200 shadow-md ${loading ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer"}`}
          >
            {loading ? "Registering account..." : "Sign Up"}
          </button>
        </form>

        <p className="text-center text-xs text-purple-950 font-medium mt-6">
          Already have an account?{" "}
          <Link href="/login" className="underline hover:text-purple-900 font-bold">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}

"use client"
import { useEffect, useState } from "react"

export default function Page() {
  const [message, setMessage] = useState("loading...")

  useEffect(() => {
    fetch("http://localhost:8000/hello")
      .then(res => res.json())
      .then(data => setMessage(data.message))
  }, [])

  return (
    <div>
      <h1>Backend says:</h1>
      <p>{message}</p>
    </div>
  )
}
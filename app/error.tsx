'use client'

import { useEffect, useState } from 'react'

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  const [message, setMessage] = useState(error.message)
  useEffect(() => {
    setMessage(error.message ?? 'Something went wrong.')
  }, [error])
  return (
    <div
      style={{
        padding: '24px', borderRadius: '8px', background: '#fee2e2', color: '#991b1b',
        textAlign: 'center', maxWidth: '400px', margin: '40px auto',
      }}
    >
      <h2 style={{ margin: '0 0 8px', fontSize: '1.1rem' }}>Something went wrong</h2>
      <p style={{ margin: '0 0 12px', fontSize: '0.9rem' }}>{message}</p>
      <button
        onClick={() => reset()}
        style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}
      >
        Try again
      </button>
    </div>
  )
}

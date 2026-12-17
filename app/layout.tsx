import type React from 'react'

export const metadata = {
  title: 'ATM Finder',
  description: 'Find nearby ATMs and report cash availability.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

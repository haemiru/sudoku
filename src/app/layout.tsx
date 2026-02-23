import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Responsive Sudoku',
  description: 'Mobile-first responsive Sudoku app',
}

import { SettingsProvider } from '@/context/SettingsContext'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className={`${inter.className} bg-gray-100 dark:bg-gray-950 text-gray-900 dark:text-gray-100 min-h-screen text-base`}>
        <SettingsProvider>
          <div className="max-w-md mx-auto min-h-screen bg-white dark:bg-gray-900 shadow-xl overflow-hidden flex flex-col relative w-full transition-colors duration-200">
            {children}
          </div>
        </SettingsProvider>
      </body>
    </html>
  )
}

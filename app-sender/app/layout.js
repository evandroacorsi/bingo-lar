
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'App',
  description: 'App',
}

export default function RootLayout({ children }) {

  return (
    <html lang="pt-br">
      <body>


        {children}

      </body>
    </html>
  )
}


import { Inter } from 'next/font/google'
import Script from 'next/script'
import './globals.css'
import '../public/template/css/sb-admin-2.min.css'
import '../public/template/css/fontawesome-free/css/all.min.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'App',
  description: 'App',
}

export default function RootLayout({ children }) {

  return (
    <html lang="pt-br">
      <body className='bg-gradient-primary' style={{backgroundImage: "linear-gradient(180deg,#ffffff 10%, #A8A8A8 100%)"}}>


        {children}


        <Script src="/template/js/jquery.min.js" strategy="afterInteractive" />
        <Script src="/template/js/bootstrap.bundle.min.js" strategy="afterInteractive" />
        <Script src="/template/js/sb-admin-2.min.js" strategy="afterInteractive" />
      </body>
    </html>
  )
}

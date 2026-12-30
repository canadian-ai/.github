import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { THEME_SCRIPT } from "@/components/theme-script";
import "./globals.css";
const inter = Inter({subsets:["latin"],variable:"--font-inter",display:"swap"});
const playfair = Playfair_Display({subsets:["latin"],variable:"--font-playfair",display:"swap"});
export const metadata: Metadata = {metadataBase:new URL("https://open.canadian-ai.ca"),title:"Canadian AI Open — Open tools for everyone",description:"Explore Canadian AI Solutions' public repositories, open-source tools, and planned releases.",alternates:{canonical:"/"},robots:{index:true,follow:true},icons:{icon:"/favicon.svg"},openGraph:{title:"Canadian AI Open",description:"Open tools and practical research.",type:"website",url:"/"}};
export const viewport:Viewport={themeColor:[{media:"(prefers-color-scheme: light)",color:"#ffffff"},{media:"(prefers-color-scheme: dark)",color:"#161717"}]};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en" suppressHydrationWarning className={inter.variable+" "+playfair.variable}><head><script dangerouslySetInnerHTML={{__html:THEME_SCRIPT}}/></head><body className="font-sans antialiased bg-background text-foreground">{children}<Analytics/></body></html>}

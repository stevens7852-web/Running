import type { Metadata } from 'next';
export const metadata: Metadata = { title:'Half Marathon Build', description:'Personal running training dashboard and AI coach' };
export default function RootLayout({ children }: Readonly<{children:React.ReactNode}>) { return <html lang="en"><body style={{margin:0,fontFamily:'system-ui, sans-serif',background:'#0c1118',color:'#eef3f8'}}>{children}</body></html>; }

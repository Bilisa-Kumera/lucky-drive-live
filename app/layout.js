import './globals.css';
export const metadata = { title: 'GECH CAR EQUB — Win The Car | መኪና እቁብ', description: 'Live car equb lottery in Ethiopia. Pick lucky numbers, pay with telebirr, CBE or COOPay, watch the draw live.' };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#050505' };
export default function RootLayout({ children }) {
  return (<html lang="en"><head><link rel="preload" as="fetch" href="/models/car.glb" crossOrigin="anonymous" /><link rel="preload" as="image" href="/byd-atto1.png" /><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" /><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Noto+Sans+Ethiopic:wght@400;500;600;700;800&display=swap" rel="stylesheet" /></head><body>{children}<script src="https://telegram.org/js/telegram-web-app.js" async /></body></html>);
}

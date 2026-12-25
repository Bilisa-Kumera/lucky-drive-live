import './globals.css';
export const metadata = { title: 'GECH CAR EQUB — Win The Night | መኪና እቁብ', description: 'Live car equb lottery in Ethiopia. Pick lucky numbers, pay with telebirr, CBE or COOPay, watch the draw live. Demo.' };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#070604' };
export default function RootLayout({ children }) {
  return (<html lang="en"><body>{children}<script src="https://telegram.org/js/telegram-web-app.js" async /></body></html>);
}

import './globals.css';
export const metadata = { title: 'LUCKY DRIVE — Win The Night', description: 'Live car lottery in Ethiopia. Pick lucky numbers, pay with telebirr, CBE or COOPay, watch the draw live. Demo.' };
export default function RootLayout({ children }) {
  return (<html lang="en"><body>{children}<script src="https://telegram.org/js/telegram-web-app.js" async /></body></html>);
}

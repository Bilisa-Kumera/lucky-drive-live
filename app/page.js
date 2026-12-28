'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { BACKEND_CONFIGURED, fetchLotteries, fetchWinners, fetchLiveStats, fetchConfig, fetchBoard, fetchQuickPick, createOrder, submitPayment, lookupTicketsApi, connectLiveEvents } from './api';
const CarLoading = () => (
  <div className="absolute inset-0 grid place-items-center">
    <span className="bg-black/70 backdrop-blur border border-[rgba(245,197,66,.5)] text-[#ffdf8a] text-[11px] font-black tracking-widest px-3 py-1.5 rounded-full">
      <span className="inline-block animate-spin mr-1.5">◐</span>3D LOADING…
    </span>
  </div>
);
const World3D = dynamic(() => import('./World3D'), { ssr: false, loading: CarLoading });
const MiniCar3D = dynamic(() => import('./MiniCar3D'), { ssr: false, loading: CarLoading });

const LOT = [
  { name: 'BYD ATTO 1', price: 3000, total: 4500, sold: 3510, part: 2847, tag: 'LIVE', spec: 'Electric city SUV · Cream', filter: 'none', color: '#e8e0cc', img: '/byd-atto1.png' },
  { name: 'Dongfeng M-Hero', price: 7000, total: 3000, sold: 1740, part: 1312, tag: 'PREMIUM', spec: 'Luxury 4×4 · 1,000+ hp', filter: 'hue-rotate(18deg) saturate(1.15)', color: '#0c5c46' },
  { name: 'BYD Sealion 06', price: 3500, total: 4000, sold: 2360, part: 1904, tag: 'NEW', spec: 'Electric SUV · Family size', filter: 'hue-rotate(-14deg) brightness(1.06)', color: '#14467c' },
];
const WINNERS = [
  { n: 'Selam T.', c: 'Hawassa', car: 'BYD Qin Plus', no: 7319, ph: '0911482731', d: 'Yesterday' },
  { n: 'Yonas M.', c: 'Dire Dawa', car: 'BYD Sealion 06', no: 2048, ph: '0922715204', d: '2 days ago' },
  { n: 'Meron A.', c: 'Addis Ababa', car: 'Dongfeng M-Hero', no: 9156, ph: '0933908156', d: '3 days ago' },
  { n: 'Chaltu B.', c: 'Adama', car: 'BYD Qin Plus', no: 4821, ph: '0944126821', d: 'Last week' },
  { n: 'Dawit K.', c: 'Mekelle', car: 'BYD Sealion 06', no: 3377, ph: '0955640377', d: 'Last week' },
];
const PAY = [
  { id: 'telebirr', s: 'Ethio telecom · instant', c: '#00a651', ic: 't' },
  { id: 'CBE Birr', s: 'Commercial Bank of Ethiopia', c: '#7b2d8b', ic: 'C' },
  { id: 'COOPay', s: 'Cooperative Bank of Oromia', c: '#e67e22', ic: 'Co' },
];
const T = {
  en: { home: 'Home', buy: 'Buy', tickets: 'Tickets', winners: 'Winners', profile: 'Profile', win: 'Win', night: 'The Night.', sub: 'Pick your lucky numbers, pay in seconds, and watch your car being drawn live — verified, transparent, unforgettable.', buyBtn: '🎟 Buy Ticket — ETB 3,000', watch: '▶ Watch Live Draw', choose: 'Choose your car', pick: 'Pick Numbers →', sold: 'Sold', left: 'Remaining', players: 'Players', filled: 'Filled', back: 'Back', search: 'Search', quick: 'Quick Pick', all: 'All', avail: 'Available', pending: 'Pending', selected: 'Selected', total: 'Total', checkout: 'Checkout →', myTickets: 'My Tickets', find: 'Find', save: 'Save Profile' },
  am: { home: 'መነሻ', buy: 'ግዛ', tickets: 'ትኬቶች', winners: 'አሸናፊዎች', profile: 'መገለጫ', win: 'ዛሬ', night: 'ሌሊት አሸንፍ።', sub: 'የእድል ቁጥሮችዎን ይምረጡ፣ በሰከንዶች ይክፈሉ፣ መኪናዎ በቀጥታ ሲወጣ ይመልከቱ።', buyBtn: '🎟 ትኬት ግዛ — ETB 3,000', watch: '▶ ቀጥታ እጣ ተመልከት', choose: 'መኪናዎን ይምረጡ', pick: 'ቁጥር ምረጥ →', sold: 'ተሽጧል', left: 'ቀሪ', players: 'ተጫዋቾች', filled: 'ተሞልቷል', back: 'ተመለስ', search: 'ፈልግ', quick: 'ፈጣን ምርጫ', all: 'ሁሉም', avail: 'ነጻ', pending: 'በመጠባበቅ', selected: 'ተመርጧል', total: 'ድምር', checkout: 'ክፍያ →', myTickets: 'ትኬቶቼ', find: 'ፈልግ', save: 'አስቀምጥ' },
  om: { home: 'Mana', buy: 'Bitadhu', tickets: 'Tikeetii', winners: "Mo'attoota", profile: 'Piroofaayilii', win: "Har'a", night: "Galgala Mo'i.", sub: "Lakkoofsa carraa kee filadhu, sekondii keessatti kaffali, konkolaataan kee kallattiin yoo ba'u ilaali.", buyBtn: '🎟 Tikeetii Bitadhu — ETB 3,000', watch: '▶ Carraa Kallattii Ilaali', choose: 'Konkolaataa kee filadhu', pick: 'Lakkoofsa Filadhu →', sold: 'Gurgurame', left: 'Hafe', players: 'Taphattoota', filled: 'Guutame', back: "Deebi'i", search: 'Barbaadi', quick: 'Filannoo Ariifataa', all: 'Hunda', avail: 'Bilisa', pending: 'Eegaa jira', selected: 'Filatame', total: 'Waliigala', checkout: 'Kaffaltii →', myTickets: 'Tikeetii Koo', find: 'Barbaadi', save: "Olkaa'i" },
};
const fmt = n => n.toLocaleString('en-US');
const pad = n => String(n).padStart(4, '0');
const mask = p => { const d = String(p).replace(/\D/g, ''); return '+251 ' + d.slice(1, 2) + '•• ••• ' + d.slice(-3); };
const validPhone = p => /^(\+251|0)[79]\d{8}$/.test(String(p).replace(/[\s-]/g, ''));
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
function CountUp({to,suffix=''}){const[v,setV]=useState(to);useEffect(()=>{let raf;const t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/1100);setV(Math.round(to*(1-Math.pow(1-k,3))));if(k<1)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step);return()=>cancelAnimationFrame(raf)},[to]);return <>{fmt(v)}{suffix}</>}

export default function Page() {
  const [screen, setScreen] = useState('home');
  const [lang, setLang] = useState('en');
  const [cur, setCur] = useState(0);
  const [sel, setSel] = useState(new Set());
  const [qty, setQty] = useState(1);
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pay, setPay] = useState('telebirr');
  const [err, setErr] = useState('');
  const [tickets, setTickets] = useState([]);
  const [bought, setBought] = useState([]);
  const [favs, setFavs] = useState(new Set());
  const [toast, setToast] = useState('');
  const [viewers, setViewers] = useState(12480);
  const [soldLive, setSoldLive] = useState(3510);
  const [cd, setCd] = useState(['02', '14', '36']);
  const [draw, setDraw] = useState(null); // {no,title,sub,running}
  const [lookup, setLookup] = useState('');
  const [shown, setShown] = useState(null);
  const [buyer, setBuyer] = useState(null);
  const [lots, setLots] = useState(LOT);
  const [winnersList, setWinnersList] = useState(WINNERS);
  const [backend, setBackend] = useState(BACKEND_CONFIGURED ? 'connecting' : 'demo'); // demo|connecting|live|offline
  const [board, setBoard] = useState(null); // {lotteryId,sold:Set,pending:Set,mine:Set}
  const [payMethods, setPayMethods] = useState(PAY);
  const [txnRef, setTxnRef] = useState('');
  const [busy, setBusy] = useState(false);
  const live = backend === 'live';
  const t = T[lang];
  const L = lots[cur] || lots[0];
  const toastRef = useRef(null);

  useEffect(() => {
    try {
      setTickets(JSON.parse(localStorage.getItem('gce_tickets') || '[]'));
      setFavs(new Set(JSON.parse(localStorage.getItem('gce_favs') || '[]')));
      const p = JSON.parse(localStorage.getItem('gce_profile') || '{}');
      if (p.name) setName(p.name); if (p.phone) setPhone(p.phone);
      window.Telegram?.WebApp?.ready(); window.Telegram?.WebApp?.expand();
      const u = window.Telegram?.WebApp?.initDataUnsafe?.user;
      if (u && !p.name) setName([u.first_name, u.last_name].filter(Boolean).join(' '));
    } catch (e) {}
    const tick = () => {
      const now = new Date(), end = new Date(now); end.setHours(21, 0, 0, 0);
      if (end < now) end.setDate(end.getDate() + 1);
      let s = Math.floor((end - now) / 1000);
      setCd([s / 3600, (s % 3600) / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')));
    };
    tick(); const a = setInterval(tick, 1000);
    const b = setInterval(() => {
      if (!BACKEND_CONFIGURED) setViewers(v => Math.max(9000, v + Math.floor(Math.random() * 121) - 45));
      if (!BACKEND_CONFIGURED && Math.random() < .4) setSoldLive(v => Math.min(4490, v + 1));
    }, 2800);
    const BUYERS=[['Hanna','Bole'],['Samuel','Hawassa'],['Rahel','CMC'],['Bereket','Adama'],['Marta','Kazanchis'],['Yared','Mekelle']];
    let bi=0; const c=BACKEND_CONFIGURED?null:setInterval(()=>{const [n,city]=BUYERS[bi++%BUYERS.length]; setBuyer(`${n} from ${city} just bought #${pad(100+Math.floor(Math.random()*4300))}`); setTimeout(()=>setBuyer(null),3400);},7000);
    return () => { clearInterval(a); clearInterval(b); if(c)clearInterval(c); };
  }, []);

  useEffect(() => {
    if (!BACKEND_CONFIGURED) return;
    let dead = false;
    (async () => {
      try {
        const [apiLots, apiWinners, stats, config] = await Promise.all([
          fetchLotteries(lang), fetchWinners(20).catch(() => null),
          fetchLiveStats().catch(() => null), fetchConfig(lang).catch(() => null),
        ]);
        if (dead) return;
        if (Array.isArray(apiLots) && apiLots.length) {
          const mapped = apiLots.map((x, i) => {
            const d = LOT.find(m => m.name.toLowerCase() === String(x.car?.name || x.title || '').toLowerCase()) || LOT[i % LOT.length];
            return { ...d, id: x.id, name: x.car?.name || x.title || d.name,
              price: Number(x.ticketPrice) || d.price, total: x.totalTickets || d.total,
              sold: x.soldCount ?? d.sold, part: x.participantsCount ?? d.part,
              tag: x.tag?.label || d.tag, spec: x.car?.spec || d.spec,
              color: x.car?.paintColor || d.color, img: x.car?.imageUrl || d.img, drawAt: x.drawAt };
          });
          setLots(mapped); setSoldLive(mapped[0].sold);
        }
        if (Array.isArray(apiWinners) && apiWinners.length)
          setWinnersList(apiWinners.map(w => ({ n: w.name, c: w.city || '', car: w.carName, no: w.ticketNumber, ph: w.maskedPhone, d: w.wonAt ? new Date(w.wonAt).toLocaleDateString('en-GB') : '' })));
        if (stats?.viewers) setViewers(stats.viewers);
        if (config?.paymentMethods?.length)
          setPay(config.paymentMethods[0].id); setPayMethods(config.paymentMethods.map(m => ({ id: m.id, label: m.name, s: m.subtitle || m.name, c: m.brandColor || '#b8860b', ic: m.iconText || (m.name || '?')[0] })));
        setBackend('live');
      } catch (e) { if (!dead) setBackend('offline'); }
    })();
    const off = connectLiveEvents(msg => {
      const d = msg?.data || {};
      if (msg?.event === 'stats.live') {
        if (d.viewers) setViewers(d.viewers);
        if (d.featured) setLots(ls => ls.map(x => x.id === d.featured.lotteryId ? { ...x, sold: d.featured.soldCount ?? x.sold, part: d.featured.participantsCount ?? x.part } : x));
      }
      if (msg?.event === 'lottery.sales.updated')
        setLots(ls => ls.map(x => x.id === d.lotteryId ? { ...x, sold: d.soldCount ?? x.sold, part: d.participantsCount ?? x.part } : x));
      if (msg?.event === 'winner.announced' && d.name)
        setWinnersList(ws => [{ n: d.name, c: d.city || '', car: d.carName, no: d.ticketNumber, ph: d.maskedPhone, d: 'Just now' }, ...ws].slice(0, 20));
    });
    return () => { dead = true; off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (lots[0]) setSoldLive(lots[0].sold); }, [lots]);
  useEffect(() => {
    if (!live || !L?.id || screen !== 'detail') return;
    let dead = false;
    fetchBoard(L.id).then(b => { if (!dead && b) setBoard({ lotteryId: L.id, sold: new Set(b.sold || []), pending: new Set(b.pending || []), mine: new Set(b.mine || []) }); })
      .catch(() => { if (!dead) setBoard(null); });
    return () => { dead = true; };
  }, [live, screen, cur]); // eslint-disable-line react-hooks/exhaustive-deps

  function showToast(m) { setToast(m); clearTimeout(toastRef.current); toastRef.current = setTimeout(() => setToast(''), 2600); }
  function go(s) { setScreen(s); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function stateOf(lot, n) {
    if (tickets.some(x => x.lot === lot && x.no === n)) return 'mine';
    if (live && board && board.lotteryId === lots[lot]?.id)
      return board.mine.has(n) ? 'mine' : board.sold.has(n) ? 'sold' : board.pending.has(n) ? 'pending' : 'available';
    let h = (n * 2654435761 + lot * 40503) >>> 0; h ^= h >> 13;
    const pct = lots[lot].sold / lots[lot].total * 100, r = h % 100;
    return r < pct - 4 ? 'sold' : r < pct + 3 ? 'pending' : 'available';
  }
  const list = useMemo(() => {
    const out = [];
    for (let n = 1; n <= L.total; n++) if (filter === 'all' || stateOf(cur, n) === filter) out.push(n);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur, filter, tickets, board, lots, live]);
  const pages = Math.max(1, Math.ceil(list.length / 200));
  const slice = list.slice(Math.min(page, pages - 1) * 200, Math.min(page, pages - 1) * 200 + 200);
  const selArr = [...sel].sort((a, b) => a - b);

  function openDetail(i) { setCur(i); setSel(new Set()); setPage(0); setFilter('all'); setQty(1); go('detail'); }
  function toggleNum(n) { setSel(s => { const x = new Set(s); x.has(n) ? x.delete(n) : x.add(n); return x; }); }
  async function quickPick() {
    if (live && L.id) {
      try { const r = await fetchQuickPick(L.id, qty, [...sel]);
        if (r?.numbers?.length) { setSel(s => new Set([...s, ...r.numbers])); showToast(`🎲 ${r.numbers.length} lucky numbers picked`); return; }
      } catch (e) { showToast(e.message || 'Quick Pick failed'); }
    }
    const avail = [];
    for (let n = 1; n <= L.total; n++) if (stateOf(cur, n) === 'available' && !sel.has(n)) avail.push(n);
    const x = new Set(sel);
    for (let k = 0; k < qty && avail.length; k++) x.add(avail.splice(Math.floor(Math.random() * avail.length), 1)[0]);
    setSel(x); showToast(`🎲 ${qty} lucky number${qty > 1 ? 's' : ''} picked`);
  }
  function searchNum() {
    const v = parseInt(search, 10);
    if (!v || v < 1 || v > L.total) return showToast(`Enter a number 1 – ${fmt(L.total)}`);
    const st = stateOf(cur, v);
    if (st !== 'available') { showToast(`#${pad(v)} is ${st}`); setFilter('all'); }
    else { setSel(s => new Set(s).add(v)); showToast(`✓ #${pad(v)} selected`); }
    setPage(Math.floor((v - 1) / 200));
  }
  function share() {
    const text = `🚗 WIN THE NIGHT! ${L.name} live draw tonight 9PM. Ticket ETB ${fmt(L.price)}. Pick your lucky numbers:`;
    if (navigator.share) navigator.share({ title: 'GECH CAR EQUB', text, url: location.href }).catch(() => {});
    else { navigator.clipboard?.writeText(text + ' ' + location.href); showToast('🔗 Link copied — share it!'); }
  }
  function confetti(n = 90) {
    const cols = ['#f5c542', '#ffdf8a', '#fff3cf', '#35e08a', '#fff'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.style.cssText = `position:fixed;top:-12px;z-index:200;width:9px;height:15px;pointer-events:none;left:${Math.random() * 100}vw;background:${cols[i % 5]};animation:fall ${2.2 + Math.random() * 2}s linear ${Math.random() * .5}s forwards`;
      document.body.appendChild(c); setTimeout(() => c.remove(), 5200);
    }
  }
  async function placeOrder() {
    if (live && L.id) {
      if (!txnRef.trim()) { setErr('Enter the payment transaction reference.'); setStep(2); return; }
      setBusy(true); setErr('');
      try {
        const order = await createOrder(L.id, selArr, { fullName: name, phone });
        const paid = await submitPayment(order, pay, txnRef.trim());
        const date = new Date().toLocaleDateString('en-GB');
        const apiTickets = paid?.order?.tickets || paid?.tickets || order.tickets || [];
        const b = (apiTickets.length ? apiTickets.map(x => x.ticketNumber) : selArr)
          .map(no => ({ lot: cur, no, name, phone, pay, date }));
        const all = [...b, ...tickets];
        setTickets(all); setBought(b); setStep(4);
        localStorage.setItem('gce_tickets', JSON.stringify(all));
        localStorage.setItem('gce_profile', JSON.stringify({ name, phone }));
        setSel(new Set()); confetti(); showToast('🎉 Tickets confirmed!');
      } catch (e) { setErr(e.message || 'Order failed — please retry.'); showToast('⚠ ' + (e.message || 'Order failed')); }
      finally { setBusy(false); }
      return;
    }
    const date = new Date().toLocaleDateString('en-GB');
    const b = selArr.map(no => ({ lot: cur, no, name, phone, pay, date }));
    const all = [...b, ...tickets];
    setTickets(all); setBought(b); setStep(4);
    localStorage.setItem('gce_tickets', JSON.stringify(all));
    localStorage.setItem('gce_profile', JSON.stringify({ name, phone }));
    setSel(new Set()); confetti(); showToast('🎉 Tickets confirmed!');
  }
  function runDraw() {
    if (draw?.running) return;
    const mine = tickets.filter(x => x.lot === 0).map(x => x.no);
    const win = mine.length && Math.random() < .35 ? mine[0] : 4821;
    const target = pad(win); let locked = 0;
    setDraw({ no: '····', title: 'Drawing…', sub: 'Good luck to all 2,847 players 🍀', running: true });
    const iv = setInterval(() => {
      let s = ''; for (let i = 0; i < 4; i++) s += i < locked ? target[i] : Math.floor(Math.random() * 10);
      setDraw(d => ({ ...d, no: s }));
    }, 70);
    const lock = setInterval(() => {
      locked++;
      if (locked >= 4) {
        clearInterval(iv); clearInterval(lock);
        const isMine = mine.includes(win);
        setDraw({ no: target, running: false, title: isMine ? '🎉 YOU WIN!' : '🏆 WINNER #' + target, sub: isMine ? 'Your ticket won the BYD ATTO 1! We will call you to verify.' : 'Chaltu B. · Adama · verified by phone + ID · phone masked' });
        confetti(120);
      }
    }, 850);
  }

  const btn = 'min-h-[56px] touch-manipulation bg-gradient-to-br from-[#ffe89a] via-[#f5c542] to-[#c9930a] text-[#1c1300] font-black px-6 py-4 rounded-2xl shadow-[0_12px_34px_rgba(245,197,66,.28)] transition hover:-translate-y-0.5 active:scale-[.98] disabled:opacity-40 disabled:translate-y-0';
  const ghost = 'min-h-[52px] touch-manipulation bg-transparent text-white border border-white/40 font-mono uppercase tracking-widest font-extrabold px-5 py-4 rounded-2xl transition hover:border-[#f5c542] active:translate-y-1 active:shadow-none';
  const panel = 'bg-gradient-to-b from-[#1c1810] to-[#14110b] border border-[rgba(245,197,66,.22)] rounded-3xl p-5';
  const inp = 'w-full bg-[#0d0b07] border border-[rgba(245,197,66,.25)] rounded-xl px-4 py-3.5 outline-none focus:border-[#f5c542]';
  const chip = on => `min-h-[44px] px-4 py-2.5 touch-manipulation rounded-full text-[13px] font-extrabold border transition ${on ? 'bg-gradient-to-br from-[#ffdf8a] to-[#b8860b] text-[#1c1300] border-transparent' : 'bg-[#1a160e] text-[#b8ab8d] border-[rgba(245,197,66,.22)]'}`;

  const Winner = ({ w, d=0 }) => (
    <div style={{animationDelay:d+'ms'}} className="stagger flex gap-3.5 items-center p-4 border border-[rgba(245,197,66,.22)] rounded-2xl bg-white/[.03] mb-2.5">
      <div className="w-[50px] h-[50px] rounded-full grid place-items-center bg-gradient-to-br from-[#ffdf8a] to-[#b8860b] text-[#211600] font-black text-lg shrink-0">{w.n[0]}</div>
      <div><b>{w.n}</b> · {w.c}<small className="block text-[#b8ab8d] mt-0.5">{w.car} · {w.d} · {String(w.ph).includes('•') ? w.ph : mask(w.ph)}</small></div>
      <div className="ml-auto text-right"><b className="text-[#ffdf8a] text-lg">#{pad(w.no)}</b><small className="block text-[#b8ab8d]">WINNER 🏆</small></div>
    </div>
  );
  const TicketCard = ({ x }) => (
    <div className="bg-gradient-to-br from-[#ffe89a] via-[#e6b51f] to-[#b8860b] text-[#211600] rounded-3xl p-5 mb-3 relative overflow-hidden">
      <div className="flex justify-between gap-3">
        <div><small className="font-extrabold opacity-75">GECH CAR EQUB · {(lots[x.lot] || LOT[x.lot] || {}).name.toUpperCase()}</small>
          <div className="text-4xl font-black tracking-wider">#{pad(x.no)}</div>
          <small className="font-bold">{x.name} · {mask(x.phone)} · {x.pay} · {x.date}</small><br />
          <small className="font-bold">Draw tonight 9:00 PM EAT · GOOD LUCK 🍀</small></div>
        <div className="w-[74px] h-[74px] bg-white rounded-[10px] grid grid-cols-7 p-1.5 gap-[2px] shrink-0">
          {Array.from({ length: 49 }, (_, i) => <i key={i} className="bg-[#111] rounded-[1px]" style={{ opacity: ((x.no * (i + 7)) % 5) < 3 ? 1 : 0 }} />)}
        </div>
      </div>
    </div>
  );
  const Summary = () => (
    <div>
      {[['Car', L.name], ['Numbers', selArr.map(n => '#' + pad(n)).join(' ') || '—'], [`Price × ${selArr.length}`, `ETB ${fmt(L.price)} × ${selArr.length}`]].map(([k, v]) => (
        <div key={k} className="flex justify-between py-3 border-b border-dashed border-[rgba(245,197,66,.18)] text-[#b8ab8d]"><span>{k}</span><b className="text-[#fff8e7]">{v}</b></div>
      ))}
      <div className="flex justify-between py-3 text-lg"><span>{t.total}</span><b className="text-[#ffdf8a]">ETB {fmt(L.price * selArr.length)}</b></div>
    </div>
  );

  return (
    <div className="grain min-h-screen overflow-x-clip" style={{ background: 'radial-gradient(900px 520px at 85% 0,rgba(245,197,66,.14),transparent 60%),radial-gradient(800px 520px at 0 30%,rgba(80,120,255,.10),transparent 60%),#050505' }}>
      <div className="bg-gradient-to-r from-[#3a2a00] via-[#6b4e00] to-[#3a2a00] text-center text-xs font-extrabold tracking-widest py-2 text-[#ffe9a8] relative z-10">{live ? '● LIVE — Connected to GECH backend · Real tickets' : backend === 'connecting' ? '◐ Connecting to GECH backend…' : backend === 'offline' ? '⚠ BACKEND OFFLINE — Showing demo data, no real payment' : '★ DEMO SHOWCASE — NO REAL PAYMENT · Backend not configured, tickets simulated ★'}</div>
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[rgba(7,6,4,.82)] border-b border-[rgba(245,197,66,.22)]">
        <div className="max-w-[1240px] mx-auto px-4 py-3 flex items-center gap-3.5 relative z-[2]">
          <button onClick={() => go('home')} className="text-left">
            <span className="foil font-black tracking-[.1em] text-[16px] md:text-[19px] whitespace-nowrap">GECH CAR EQUB</span>
            <small className="block text-[9px] tracking-[.34em] text-[#b8ab8d] font-bold">መኪና እቁብ · LIVE CAR EQUB · ETHIOPIA</small>
          </button>
          <nav className="hidden md:flex gap-6 ml-7 text-[#b8ab8d] font-semibold text-sm">
            {[['home', t.home], ['tickets', t.myTickets], ['winners', t.winners]].map(([s, label]) => (
              <button key={s} onClick={() => go(s)} className="hover:text-[#ffdf8a]">{label}</button>
            ))}
          </nav>
          <div className="flex-1" />
          <div className="hidden md:flex items-center gap-2 border border-red-400/50 text-red-200 px-3 py-1.5 rounded-full text-xs font-extrabold">
            <span className="w-2 h-2 rounded-full bg-red-500" style={{ animation: 'pulseDot 1.2s infinite' }} />{fmt(viewers)} watching
          </div>
          <div className="flex bg-[#1a160e] border border-[rgba(245,197,66,.22)] rounded-full p-[3px]">
            {[['en', 'EN'], ['am', 'አማ'], ['om', 'OM']].map(([l, label]) => (
              <button key={l} onClick={() => { setLang(l); showToast(l === 'am' ? 'አማርኛ ተመርጧል ✓' : l === 'om' ? 'Afaan Oromoo filatame ✓' : 'English selected ✓'); }}
                className={`px-2.5 py-1.5 rounded-full font-extrabold text-xs ${lang === l ? 'bg-gradient-to-br from-[#ffdf8a] to-[#b8860b] text-[#1a1200]' : 'text-[#b8ab8d]'}`}>{label}</button>
            ))}
          </div>
        </div>
      </header>

      <main key={screen} className="page-in max-w-[1240px] mx-auto px-4 relative z-[2] pb-36 md:pb-0">
        {screen === 'home' && (
          <section className="anim-fade">
            <div className="relative left-1/2 -translate-x-1/2 w-screen h-[195vh] -mt-0">
              <div className="sticky top-[68px] h-[calc(100svh-122px)] md:h-[calc(100svh-68px)] min-h-[500px] overflow-hidden rounded-b-[44px] shadow-[0_30px_70px_rgba(122,90,0,.25)]"
                style={{background:'radial-gradient(700px 420px at 50% 78%,rgba(245,197,66,.20),transparent 65%),linear-gradient(180deg,#0a0a0c 0%,#050505 55%,#0d0b07 100%)'}}>
                <World3D />
                {/* Huge playful typography overlay */}
                <div className="absolute inset-x-0 top-0 z-[6] px-4 pt-3 md:pt-6 pb-8 text-center md:text-left md:pl-10 pointer-events-none bg-gradient-to-b from-black/85 via-black/55 to-transparent">
                  <span className="sticker inline-block bg-transparent border border-white/30 text-white/80 font-mono tracking-[.3em] text-[10px] md:text-[11px] px-4 py-2 rounded-full">● LIVE DRAW · TONIGHT 9:00 PM EAT · BOLE, ADDIS ABABA</span>
                  <h1 className="playful uppercase leading-[.82] mt-3 text-white" style={{fontSize:'clamp(40px,8vw,104px)',letterSpacing:'-.03em',textShadow:'0 0 60px rgba(245,197,66,.25)'}}>
                    {t.win} <span className="foil-dark">{t.night}</span>
                  </h1>
                  <p className="mx-auto md:mx-0 mt-2 max-w-[430px] font-medium text-white/70 text-[14px] md:text-[15px] leading-snug bg-black/40 backdrop-blur px-4 py-2.5 rounded-2xl border border-white/10">
                    <span className="text-[#b8860b] font-black">መኪናውን ዛሬ ሌሊት ያሸንፉ።</span> <span className="hidden sm:inline">{t.sub}</span>
                  </p>
                </div>
                {/* Countdown + CTAs pinned bottom */}
                <div className="absolute inset-x-3 md:inset-x-6 bottom-[88px] md:bottom-5 z-[6] px-3 py-3 flex flex-col items-center gap-2.5 pointer-events-none [&_button]:pointer-events-auto bg-black/85 backdrop-blur-xl border border-white/15 rounded-[26px] shadow-2xl">
                  <div className="flex gap-2">
                    {cd.map((v, i) => (
                      <div key={i} className="cd-orb w-[52px] h-[52px] md:w-[60px] md:h-[60px] rounded-[22px] grid place-items-center bg-[#17130c] border border-[rgba(245,197,66,.55)] shadow-xl text-center" style={{transform:`rotate(${[-3,2,-2][i]}deg)`}}>
                        <div><b key={v} className="cd-num playful text-[26px] text-white block leading-none">{v}</b><span className="text-[9px] tracking-[.2em] text-[#8a7a5c] font-black">{['HOURS','MINS','SECS'][i]}</span></div>
                      </div>
                    ))}
                    <div className="hidden sm:grid w-[52px] h-[52px] md:w-[60px] md:h-[60px] rounded-[22px] place-items-center bg-[#2b2118] shadow-xl text-center rotate-3">
                      <div><b className="playful text-[15px] text-[#ffd166] block leading-tight">BYD<br/>ATTO 1</b><span className="text-[9px] tracking-widest text-white/70 font-black">ETB 3,000</span></div>
                    </div>
                  </div>
                  <div className="flex gap-2 w-full justify-center">
                    <button className={`${btn} playful flex-1 !text-[15px] md:!text-[17px] !px-3 !py-3.5 !rounded-full shadow-[0_8px_0_rgba(122,90,0,.55)] active:translate-y-1.5 active:shadow-none`} onClick={() => openDetail(0)}>{t.buyBtn}</button>
                    <button className={`${ghost} playful !rounded-full !px-3.5 !py-3.5 text-sm whitespace-nowrap`} onClick={() => setDraw({ no: '····', title: 'The Draw Is Live.', sub: 'Good luck to all 2,847 players 🍀', running: false })}>{t.watch}</button>
                  </div>
                  <div className="hidden md:flex flex-wrap gap-2 justify-center">
                    {['🔴 LIVE now','✓ Verified draw','telebirr · CBE Birr · COOPay','📩 Ticket by SMS','18+'].map((b,i) => (
                      <span key={b} className="sticker bg-black/50 backdrop-blur border border-white/15 px-3.5 py-2 rounded-full text-[11px] font-mono uppercase tracking-widest text-white/70" style={{transform:`rotate(${i%2?1.5:-1.5}deg)`,animationDelay:(i*140)+'ms'}}>{b}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2.5 my-5">
              {[[soldLive, t.sold, ''], [Math.max(0, (lots[0]?.total || 4500) - soldLive), t.left, ''], [lots[0]?.part || 2847, t.players, ''], [Math.round(soldLive / (lots[0]?.total || 4500) * 100), t.filled, '%']].map(([v, k, suf],i) => (
                <div key={k} className="stagger bg-gradient-to-b from-[#1c1810] to-[#14110b] border border-[rgba(245,197,66,.22)] rounded-2xl p-3 md:p-4 text-center" style={{animationDelay:(i*90)+"ms"}}>
                  <b className="text-[clamp(17px,4.5vw,30px)] text-[#ffdf8a] block tabular-nums"><CountUp to={v} suffix={suf}/></b><span className="text-[11px] tracking-[.14em] text-[#b8ab8d] font-extrabold uppercase">{k}</span></div>
              ))}
            </div>
            <div className="h-[13px] bg-[#26200f] rounded-full overflow-hidden border border-[rgba(245,197,66,.22)]">
              <i className="bar-anim block h-full bg-gradient-to-r from-[#b8860b] via-[#f5c542] to-[#fff0b3] rounded-full transition-all duration-1000" style={{ width: (soldLive / (lots[0]?.total || 4500) * 100) + '%' }} />
            </div>
            <div className="overflow-hidden border-y border-[rgba(245,197,66,.22)] py-3 my-7 bg-[rgba(245,197,66,.05)]">
              <div className="flex gap-9 whitespace-nowrap w-max font-extrabold text-[#e9dcbc]" style={{ animation: 'mq 26s linear infinite' }}>
                {[0, 1].map(x => <span key={x}>{winnersList.map(w => `🏆 ${w.n} (${w.c}) won ${w.car} · #${pad(w.no)}   ✦   `).join('')}</span>)}
              </div>
            </div>
            <section className="py-6">
              <p className="text-[#f5c542] tracking-[.32em] text-[11px] font-black">ACTIVE LOTTERIES</p>
              <h2 className="text-[clamp(30px,6vw,52px)] tracking-tight uppercase font-black">{t.choose}</h2>
              <p className="text-[#b8ab8d] my-2 mb-5">Every draw is live-streamed. Winner verified by phone + ID, car handed over in Addis Ababa.</p>
              <div className="swipe-row md:grid md:grid-cols-3 gap-4">
                {lots.map((x, i) => { const pct = Math.round(x.sold / x.total * 100); return (
                  <article key={x.name} style={{animationDelay:(i*130)+"ms"}} className="stagger snap-card bg-gradient-to-b from-[#1c1810] to-[#14110b] border border-[rgba(245,197,66,.22)] rounded-3xl overflow-hidden transition hover:-translate-y-1 hover:border-[rgba(245,197,66,.55)]">
                    <div className="h-[210px] relative overflow-hidden" style={{ background: 'radial-gradient(340px 180px at 50% 82%,rgba(245,197,66,.25),transparent 65%),linear-gradient(180deg,#1a1409,#070604 75%)' }}>
                      <MiniCar3D color={x.color} label={x.name} speed={0.8 + i * 0.35} />
                      <div className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                      <span className={`absolute z-[4] left-3 top-3 text-[11px] font-black tracking-widest px-2.5 py-1.5 rounded-full ${i ? 'bg-gradient-to-br from-[#ffdf8a] to-[#b8860b] text-[#1c1300]' : 'bg-red-500 text-white'}`}>● {x.tag}</span>
                      <button aria-label="favourite" onClick={() => { const f = new Set(favs); f.has(i) ? f.delete(i) : f.add(i); setFavs(f); localStorage.setItem('gce_favs', JSON.stringify([...f])); showToast(f.has(i) ? '♥ Saved to favourites' : 'Removed from favourites'); }}
                        className={`absolute z-[4] top-3 right-3 w-10 h-10 rounded-full bg-black/55 border border-[rgba(245,197,66,.3)] text-lg ${favs.has(i) ? 'text-[#f5c542]' : 'text-white'}`}>{favs.has(i) ? '♥' : '♡'}</button>
                    </div>
                    <div className="p-5"><h3 className="text-[23px] font-extrabold">{x.name}</h3>
                      <p className="text-[#b8ab8d] text-[13px] mt-0.5">{x.spec}</p>
                      <div className="flex justify-between text-[#b8ab8d] text-[13px] my-2.5"><span>🎟 <b className="text-[#ffdf8a]">ETB {fmt(x.price)}</b></span><span>{fmt(x.sold)} / {fmt(x.total)} sold</span><b className="text-[#ffdf8a]">{pct}%</b></div>
                      <div className="h-[13px] bg-[#26200f] rounded-full overflow-hidden"><i className="block h-full bg-gradient-to-r from-[#b8860b] to-[#fff0b3]" style={{ width: pct + '%' }} /></div>
                      <div className="flex justify-between text-[#b8ab8d] text-[13px] my-2.5"><span>👥 {fmt(x.part)} players</span><span>🕘 Tonight 9:00 PM</span></div>
                      <button className={`${btn} w-full`} onClick={() => openDetail(i)}>{t.pick}</button></div>
                  </article>); })}
              </div>
            </section>
            <section className="py-6">
              <p className="text-[#f5c542] tracking-[.32em] text-[11px] font-black">HOW IT WORKS</p>
              <h2 className="text-[clamp(30px,6vw,52px)] tracking-tight uppercase font-black mb-5">Three steps to the keys</h2>
              <div className="grid md:grid-cols-3 gap-3">
                {[['01', 'Pick lucky numbers', 'Choose from the live number board, search your favourite, or let Quick Pick surprise you.'],
                  ['02', 'Pay in seconds', 'telebirr, CBE Birr or COOPay. Your ticket arrives instantly by SMS and in My Tickets.'],
                  ['03', 'Watch it live', 'The draw happens live at 9:00 PM EAT with independent audit. Winner announced on the spot.']].map(([n, h, p],i) => (
                  <div key={n} style={{animationDelay:(i*120)+'ms'}} className="stagger p-5 border border-[rgba(245,197,66,.22)] rounded-3xl bg-white/[.03]">
                    <b className="text-4xl block text-transparent" style={{ WebkitTextStroke: '1.5px #f5c542' }}>{n}</b>
                    <h3 className="font-extrabold mt-2">{h}</h3><p className="text-[#b8ab8d] leading-relaxed mt-1.5">{p}</p></div>
                ))}
              </div>
            </section>
            <section className="py-6">
              <p className="text-[#f5c542] tracking-[.32em] text-[11px] font-black">🏆 RECENT WINNERS</p>
              <h2 className="text-[clamp(30px,6vw,52px)] tracking-tight uppercase font-black mb-4">They drive tonight</h2>
              {winnersList.slice(0, 3).map((w,i) => <Winner key={w.no} w={w} d={i*110} />)}
              <button className={`${ghost} mt-2`} onClick={() => go('winners')}>See all winners →</button>
            </section>
          </section>
        )}

        {screen === 'detail' && (
          <section className="anim-fade">
            <div className="py-5"><button className={`${ghost} !px-4 !py-2.5 text-sm`} onClick={() => go('home')}>← {t.back}</button></div>
            <div className="grid md:grid-cols-[1.25fr_.75fr] gap-5 items-start">
              <div>
                <div className="relative rounded-[28px] overflow-hidden border border-[rgba(245,197,66,.25)] min-h-[340px] md:min-h-[420px] shine" style={{ background: 'radial-gradient(560px 300px at 50% 80%,rgba(245,197,66,.25),transparent 65%),linear-gradient(180deg,#1a1409,#070604 75%)' }}>
                  <MiniCar3D key={L.name} color={L.color} label={L.name} interactive speed={1} />
                  <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                  <div className="absolute top-3 right-3 z-[4] bg-gradient-to-br from-[#ffe89a] to-[#d9a514] text-[#211600] rounded-2xl px-3.5 py-2.5 font-black shadow-xl">🎟 ETB {fmt(L.price)}</div>
                  <div className="absolute z-[4] inset-x-0 bottom-0 bg-black/88 backdrop-blur px-5 py-3.5 border-t border-white/10"><p className="text-[#f5c542] tracking-[.3em] text-[11px] font-black">● LIVE · TONIGHT 9:00 PM EAT</p>
                    <h2 className="text-[clamp(26px,5vw,44px)] font-extrabold">{L.name}</h2>
                    <p className="text-[#b8ab8d] text-sm">{L.spec} · <b className="text-[#ffdf8a]">ETB {fmt(L.price)}</b> / ticket · {fmt(L.total)} tickets</p></div>
                </div>
                <div className="grid grid-cols-3 gap-2.5 my-4">
                  {[[fmt(L.sold), t.sold], [fmt(L.total - L.sold), t.left], [Math.round(L.sold / L.total * 100) + '%', t.filled]].map(([v, k]) => (
                    <div key={k} className="bg-[#14110b] border border-[rgba(245,197,66,.22)] rounded-2xl p-4 text-center"><b className="text-2xl text-[#ffdf8a] block">{v}</b><span className="text-[11px] tracking-widest text-[#b8ab8d] font-extrabold uppercase">{k}</span></div>
                  ))}
                </div>
                <div className={`${panel} mt-4`}>
                  <h3 className="font-extrabold text-lg">🎲 Pick your lucky numbers</h3>
                  <div className="flex gap-3.5 flex-wrap text-xs text-[#b8ab8d] my-3">
                    {[['#1d190f', t.avail], ['linear-gradient(135deg,#ffe89a,#b8860b)', t.selected], ['#33270c', t.pending], ['#2a1414', t.sold], ['#0f2e1e', 'Mine']].map(([bg, k]) => (
                      <span key={k}><i className="w-[13px] h-[13px] rounded inline-block align-[-2px] mr-1.5 border border-[rgba(245,197,66,.4)]" style={{ background: bg }} />{k}</span>
                    ))}
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchNum()} inputMode="numeric" placeholder="🔎 4821" className={`${inp} flex-1 min-w-[130px] !w-auto`} />
                    <button className={`${ghost} !px-4 !py-3 text-sm`} onClick={searchNum}>{t.search}</button>
                    <button className={`${ghost} !px-4 !py-3 text-sm`} onClick={quickPick}>🎲 {t.quick}</button>
                    <button className={`${ghost} !px-4 !py-3 text-sm`} onClick={() => setSel(new Set())}>Clear</button>
                  </div>
                  <div className="flex gap-2 flex-wrap mt-3">
                    {[['all', t.all], ['available', t.avail], ['pending', t.pending], ['sold', t.sold]].map(([f, label]) => (
                      <button key={f} className={chip(filter === f)} onClick={() => { setFilter(f); setPage(0); }}>{label}</button>
                    ))}
                  </div>
                  <div key={page+filter+cur} className="grid-in grid grid-cols-5 md:grid-cols-10 gap-[7px] mt-4">
                    {slice.map(n => { const st = stateOf(cur, n); const dis = ['sold', 'pending', 'mine'].includes(st); return (
                      <button key={n} disabled={dis} onClick={() => toggleNum(n)}
                        className={`tile min-h-[48px] rounded-[11px] py-3 px-0.5 font-extrabold text-[13px] border transition active:scale-90 hover:-translate-y-px ${sel.has(n) ? 'tile-pop ' : ''}${sel.has(n) ? 'bg-gradient-to-br from-[#ffe89a] to-[#b8860b] text-[#1c1300] border-[#ffe89a] shadow-[0_6px_18px_rgba(245,197,66,.35)]' :
                          st === 'sold' ? 'bg-[#2a1414] text-[#8a5a5a] line-through border-transparent cursor-not-allowed' :
                          st === 'pending' ? 'bg-[#33270c] text-[#ffb020] border-transparent cursor-not-allowed' :
                          st === 'mine' ? 'bg-[#0f2e1e] text-[#35e08a] border-[#35e08a] cursor-not-allowed' :
                          'bg-[#1d190f] text-[#e9dcbc] border-[rgba(245,197,66,.18)] hover:border-[#f5c542]'}`}>{pad(n)}</button>); })}
                  </div>
                  <div className="flex items-center justify-between gap-2.5 my-4 text-[#b8ab8d] text-[13px] font-bold">
                    <button className={`${ghost} !px-4 !py-2.5 text-sm`} onClick={() => setPage(p => Math.max(0, p - 1))}>←</button>
                    <span>Page {Math.min(page, pages - 1) + 1} / {pages} · {fmt(list.length)} numbers</span>
                    <button className={`${ghost} !px-4 !py-2.5 text-sm`} onClick={() => setPage(p => Math.min(pages - 1, p + 1))}>→</button>
                  </div>
                </div>
              </div>
              <aside className={panel}>
                <h3 className="font-extrabold text-lg">Your tickets</h3>
                <label className="text-xs font-extrabold tracking-widest text-[#b8ab8d] uppercase block mt-4 mb-2">Quantity (Quick Pick)</label>
                <div className="flex items-center gap-3">
                  <button className="w-[42px] h-[42px] rounded-xl bg-[#241d10] text-[#ffdf8a] text-xl border border-[rgba(245,197,66,.25)]" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
                  <b className="text-xl min-w-[28px] text-center">{qty}</b>
                  <button className="w-[42px] h-[42px] rounded-xl bg-[#241d10] text-[#ffdf8a] text-xl border border-[rgba(245,197,66,.25)]" onClick={() => setQty(q => Math.min(20, q + 1))}>+</button>
                  <button className={`${ghost} !px-4 !py-2.5 text-sm`} onClick={quickPick}>🔀 Shuffle</button>
                </div>
                <label className="text-xs font-extrabold tracking-widest text-[#b8ab8d] uppercase block mt-4 mb-2">{t.selected} numbers</label>
                <div className="flex gap-2 flex-wrap">{selArr.length ? selArr.map(n => <button key={n} className={chip(true)} onClick={() => toggleNum(n)}>#{pad(n)} ✕</button>) : <span className="text-[#b8ab8d] text-sm">None yet — tap a number</span>}</div>
                <div className="mt-3"><Summary /></div>
                <button className={`${btn} w-full mt-3`} disabled={!selArr.length} onClick={() => { setStep(1); setErr(''); go('checkout'); }}>Continue to Checkout →</button>
                <button className={`${ghost} w-full mt-2.5`} onClick={share}>↗ Share with friends</button>
                <p className="text-[#b8ab8d] text-xs leading-relaxed mt-3.5">✓ Independent draw audit · Winner verified by phone + ID · 18+ only · Demo — no real payment</p>
              </aside>
            </div>
            {selArr.length > 0 && (
              <div className="sheet-in fixed left-3 right-3 bottom-[calc(92px+env(safe-area-inset-bottom))] md:left-auto md:right-8 md:bottom-6 z-[55] bg-[rgba(20,17,11,.96)] backdrop-blur border border-[rgba(245,197,66,.5)] rounded-3xl p-4 flex gap-3 items-center justify-between shadow-2xl mt-4">
                <div><b>{selArr.length}</b> tickets · <b className="text-[#ffdf8a]">ETB {fmt(L.price * selArr.length)}</b></div>
                <button className={`${btn} !px-5 !py-3 text-sm`} onClick={() => { setStep(1); go('checkout'); }}>{t.checkout}</button>
              </div>
            )}
          </section>
        )}

        {screen === 'checkout' && (
          <section className="anim-fade">
            <div className="py-5"><button className={`${ghost} !px-4 !py-2.5 text-sm`} onClick={() => go('detail')}>← {t.back}</button>
              <h2 className="text-[clamp(32px,7vw,54px)] uppercase tracking-tight font-black mt-3.5">Checkout</h2></div>
            <div className="flex gap-2 my-5">{['1 · Your Info', '2 · Payment', '3 · Confirm'].map((s, i) => (
              <div key={s} className={`flex-1 text-center py-3 px-1 rounded-xl border text-xs font-extrabold ${step === i + 1 ? 'bg-gradient-to-br from-[#ffdf8a] to-[#b8860b] text-[#1c1300] border-transparent' : step > i + 1 ? 'text-[#35e08a] border-[rgba(53,224,138,.5)] bg-[#17130c]' : 'bg-[#17130c] border-[rgba(245,197,66,.22)] text-[#b8ab8d]'}`}>{s}</div>
            ))}</div>
            <div className="grid md:grid-cols-[1.25fr_.75fr] gap-5 items-start">
              <div key={step} className={`${panel} step-in`}>
                {step === 1 && (<div><h3 className="font-extrabold text-lg">Who is playing?</h3>
                  <label className="text-xs font-extrabold tracking-widest text-[#b8ab8d] uppercase block mt-4 mb-2">Full name</label>
                  <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Abebe Kebede" autoComplete="name" />
                  <label className="text-xs font-extrabold tracking-widest text-[#b8ab8d] uppercase block mt-4 mb-2">Phone (ticket by SMS)</label>
                  <input className={inp} value={phone} onChange={e => setPhone(e.target.value)} placeholder="0911 234 567" inputMode="tel" autoComplete="tel" />
                  <div className="text-[#ff5a5a] text-sm mt-1.5 min-h-4">{err}</div>
                  <button className={`${btn} w-full`} onClick={() => {
                    if (name.trim().length < 3) return setErr('Please enter your full name.');
                    if (!validPhone(phone)) return setErr('Enter a valid Ethiopian phone, e.g. 0911 234 567.');
                    setErr(''); setStep(2);
                  }}>Continue to Payment →</button></div>)}
                {step === 2 && (<div><h3 className="font-extrabold text-lg">Pay with</h3>
                  <div className="grid gap-2.5 mt-3">{payMethods.map(p => (
                    <button key={p.id} onClick={() => setPay(p.id)} className={`flex gap-3.5 items-center text-left w-full p-4 rounded-2xl border ${pay === p.id ? 'border-[#f5c542] bg-[#241b08]' : 'bg-[#17130c] border-[rgba(245,197,66,.22)]'}`}>
                      <span className="w-[46px] h-[46px] rounded-xl grid place-items-center font-black text-white shrink-0" style={{ background: p.c }}>{p.ic}</span>
                      <span><b>{p.label || p.id}</b><small className="block text-[#b8ab8d]">{p.s}</small></span>
                      <span className="ml-auto text-[#ffdf8a] font-black">{pay === p.id ? '●' : '○'}</span></button>
                  ))}</div>
                  <label className="text-xs font-extrabold tracking-widest text-[#b8ab8d] uppercase block mt-4 mb-2">{live ? 'Transaction reference (from your payment SMS)' : 'Transaction reference (demo — any text)'}</label>
                  <input className={inp} value={txnRef} onChange={e => setTxnRef(e.target.value)} placeholder="e.g. DLP34EVCYX" />
                  <div className="text-[#ff5a5a] text-sm mt-1.5 min-h-4">{err}</div><button className={`${btn} w-full mt-4`} onClick={() => { if (live && !txnRef.trim()) return setErr('Enter the payment transaction reference.'); setErr(''); setStep(3); }}>Review & Confirm →</button></div>)}
                {step === 3 && (<div><h3 className="font-extrabold text-lg">✅ Almost yours</h3>
                  <div className="my-2.5"><Summary />
                    {[['Player', name], ['Phone', mask(phone)], ['Pay with', pay]].map(([k, v]) => (
                      <div key={k} className="flex justify-between py-3 border-b border-dashed border-[rgba(245,197,66,.18)] text-[#b8ab8d]"><span>{k}</span><b className="text-[#fff8e7]">{v}</b></div>
                    ))}</div>
                  <div className="text-[#ff5a5a] text-sm mt-1.5 min-h-4">{err}</div><button className={`${btn} w-full`} disabled={busy} onClick={placeOrder}>{busy ? 'Processing…' : 'Confirm & Get My Tickets 🎟'}</button>
                  <p className="text-[#b8ab8d] text-xs mt-3 leading-relaxed">{live ? 'Your numbers are reserved on order; tickets issue after payment verification.' : 'Demo payment — no money moves. Connect the backend (NEXT_PUBLIC_API_URL) for real orders.'}</p></div>)}
                {step === 4 && (<div><h3 className="text-[28px] font-black">🎉 You&apos;re in!</h3>
                  <p className="text-[#b8ab8d] my-2 mb-4">Tickets saved here and (in production) sent by SMS. Good luck tonight!</p>
                  {bought.map(x => <TicketCard key={x.no} x={x} />)}
                  <div className="flex gap-2.5 flex-wrap mt-2"><button className={btn} onClick={() => { setShown(null); go('tickets'); }}>View My Tickets</button>
                  <button className={ghost} onClick={share}>↗ Share</button></div></div>)}
              </div>
              <aside className={panel}><h3 className="font-extrabold text-lg">Order summary</h3><div className="mt-2"><Summary /></div></aside>
            </div>
          </section>
        )}

        {screen === 'tickets' && (
          <section className="anim-fade py-6">
            <p className="text-[#f5c542] tracking-[.32em] text-[11px] font-black">🎟 {t.myTickets.toUpperCase()}</p>
            <h2 className="text-[clamp(30px,6vw,52px)] uppercase tracking-tight font-black">Your luck, saved</h2>
            <div className={`${panel} my-4`}>
              <label className="text-xs font-extrabold tracking-widest text-[#b8ab8d] uppercase block mb-2">Find tickets by phone</label>
              <div className="flex gap-2 flex-wrap">
                <input className={`${inp} flex-1 min-w-[180px] !w-auto`} value={lookup} onChange={e => setLookup(e.target.value)} placeholder="0911 234 567" inputMode="tel" />
                <button className={btn} onClick={async () => {
                  if (!validPhone(lookup)) return setErr('Enter a valid Ethiopian phone number.');
                  setErr('');
                  if (live) {
                    try { const r = await lookupTicketsApi(lookup);
                      const f = (r || []).map(x => ({ lot: Math.max(0, lots.findIndex(l => l.id === x.lotteryId)), no: x.ticketNumber, name: x.buyerName || name, phone: lookup, pay: x.paymentMethod || '', date: x.purchasedAt ? new Date(x.purchasedAt).toLocaleDateString('en-GB') : '' }));
                      setShown(f); showToast(f.length ? `🎟 ${f.length} ticket(s) found` : 'No tickets for that phone'); return;
                    } catch (e) { setErr(e.message || 'Lookup failed'); return; }
                  }
                  const norm = x => String(x).replace(/\D/g, '').slice(-9);
                  const f = tickets.filter(x => norm(x.phone) === norm(lookup)); setShown(f);
                  showToast(f.length ? `🎟 ${f.length} ticket(s) found` : 'No tickets for that phone (demo data only)');
                }}>{t.find}</button>
              </div><div className="text-[#ff5a5a] text-sm mt-1.5">{err}</div>
            </div>
            {(shown ?? tickets).length ? (shown ?? tickets).map((x, i) => <TicketCard key={x.lot + '-' + x.no + '-' + i} x={x} />) : (
              <div className={`${panel} text-center !p-10`}><div className="text-5xl">🎟</div><h3 className="font-extrabold mt-2">No tickets yet</h3>
                <p className="text-[#b8ab8d] my-2 mb-4">Your lucky numbers will appear here.</p>
                <button className={btn} onClick={() => openDetail(0)}>Buy Your First Ticket</button></div>
            )}
          </section>
        )}

        {screen === 'winners' && (
          <section className="anim-fade py-6">
            <p className="text-[#f5c542] tracking-[.32em] text-[11px] font-black">🏆 {t.winners.toUpperCase()}</p>
            <h2 className="text-[clamp(30px,6vw,52px)] uppercase tracking-tight font-black">Hall of fame</h2>
            <p className="text-[#b8ab8d] my-2 mb-5">Phone numbers are masked for privacy. Every winner verified by phone + ID before handover.</p>
            {winnersList.map((w,i) => <Winner key={w.no} w={w} d={i*90} />)}
            <button className={`${btn} mt-3`} onClick={() => setDraw({ no: '····', title: 'The Draw Is Live.', sub: 'Good luck to all 2,847 players 🍀', running: false })}>{t.watch}</button>
          </section>
        )}

        {screen === 'profile' && (
          <section className="anim-fade py-6">
            <p className="text-[#f5c542] tracking-[.32em] text-[11px] font-black">👤 {t.profile.toUpperCase()}</p>
            <h2 className="text-[clamp(30px,6vw,52px)] uppercase tracking-tight font-black mb-4">Your account</h2>
            <div className="grid md:grid-cols-2 gap-5 items-start">
              <div className={panel}>
                <label className="text-xs font-extrabold tracking-widest text-[#b8ab8d] uppercase block mb-2">Full name</label>
                <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Abebe Kebede" />
                <label className="text-xs font-extrabold tracking-widest text-[#b8ab8d] uppercase block mt-4 mb-2">Phone</label>
                <input className={inp} value={phone} onChange={e => setPhone(e.target.value)} placeholder="0911 234 567" inputMode="tel" />
                <label className="text-xs font-extrabold tracking-widest text-[#b8ab8d] uppercase block mt-4 mb-2">Language</label>
                <select className={inp} value={lang} onChange={e => setLang(e.target.value)}>
                  <option value="en">English</option><option value="am">አማርኛ</option><option value="om">Afaan Oromoo</option>
                </select>
                <button className={`${btn} w-full mt-4`} onClick={() => {
                  if (name.trim().length < 3 || !validPhone(phone)) return showToast('Enter name + valid phone');
                  localStorage.setItem('gce_profile', JSON.stringify({ name, phone })); showToast('✓ Profile saved');
                }}>{t.save}</button>
              </div>
              <div className={panel}>
                <h3 className="font-extrabold">🔔 Notifications</h3>
                {['Draw alerts', 'Winner announcements', 'New car launches'].map((n, i) => <NotifRow key={n} label={n} init={i < 2} chip={chip} />)}
                <h3 className="font-extrabold mt-5">♥ Favourites</h3>
                <div className="text-[#b8ab8d] mt-2">{favs.size ? [...favs].map(i => <div key={i}>♥ {(lots[i] || LOT[i]).name}</div>) : 'No favourites yet — tap ♡ on a car.'}</div>
                <h3 className="font-extrabold mt-5">🎟 Your stats</h3>
                <div className="text-[#b8ab8d] mt-2 leading-loose">Tickets owned: <b className="text-[#ffdf8a]">{tickets.length}</b><br />
                  Total played (demo): <b className="text-[#ffdf8a]">ETB {fmt(tickets.reduce((s, x) => s + (lots[x.lot] || LOT[x.lot]).price, 0))}</b></div>
              </div>
            </div>
          </section>
        )}

        <footer className="border-t border-[rgba(245,197,66,.22)] py-8 pb-5 text-[#b8ab8d] text-[13px] leading-loose mt-8">
          <b className="text-[#ffdf8a]">GECH CAR EQUB</b> · Bole, Addis Ababa · Draw nightly 9:00 PM EAT<br />
          18+ only. Play responsibly. Independent draw audit. Winner verified by phone + ID. Demo showcase — no real payment, no real tickets.<br />
          telebirr · CBE Birr · COOPay · መኪናውን ዛሬ ሌሊት ያሸንፉ
        </footer>
      </main>

      <nav className="md:hidden fixed left-3 right-3 z-[60] bg-[rgba(18,15,9,.96)] backdrop-blur-xl border border-[rgba(245,197,66,.3)] rounded-[26px] grid grid-cols-5 p-1.5 shadow-2xl" style={{bottom:"calc(10px + env(safe-area-inset-bottom))"}}>
        {[['home', '⌂', t.home], ['detail', '🎟', t.buy], ['tickets', '🎫', t.tickets], ['winners', '🏆', t.winners], ['profile', '👤', t.profile]].map(([s, ic, label]) => (
          <button key={s} onClick={() => s === 'detail' ? openDetail(cur) : go(s)}
            className={`nav-btn min-h-[58px] text-[11px] font-extrabold py-2 px-0.5 rounded-[20px] touch-manipulation active:scale-95 transition ${screen === s || (s === 'detail' && screen === 'checkout') ? 'bg-[rgba(245,197,66,.22)] text-[#ffdf8a]' : 'text-[#b8ab8d]'}`}>
            <span className="block text-xl mb-0.5">{ic}</span>{label}</button>
        ))}
      </nav>

      {draw && (
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur grid items-end md:place-items-center p-0 md:p-4" onClick={()=>!draw.running&&setDraw(null)}>
          <div onClick={e=>e.stopPropagation()} className="sheet-in max-w-[560px] w-full mx-auto text-center border border-[rgba(245,197,66,.55)] rounded-t-[32px] md:rounded-[30px] px-6 pt-4 pb-[calc(36px+env(safe-area-inset-bottom))] md:py-9 relative overflow-hidden max-h-[92dvh] overflow-y-auto"
            style={{ background: 'radial-gradient(500px 300px at 50% 0,rgba(245,197,66,.25),transparent),#12100a' }}>
            <div className="md:hidden w-12 h-1.5 bg-white/25 rounded-full mx-auto mb-4"/><p className="text-[#f5c542] tracking-[.32em] text-[11px] font-black">● LIVE DRAW · BYD ATTO 1</p>
            <h2 className="text-[38px] uppercase tracking-tight font-black mt-2">{draw.title}</h2>
            <div className="w-[min(230px,62vw)] h-[min(230px,62vw)] mx-auto my-6 rounded-full border-2 border-[rgba(245,197,66,.4)] grid place-items-center relative" style={{ animation: 'spinSlow 14s linear infinite' }}>
              <div className="absolute inset-3 rounded-full border border-dashed border-[rgba(245,197,66,.6)]" />
              <div className="text-[58px] font-black tracking-widest text-[#ffdf8a]" style={{ animation: 'spinSlow 14s linear infinite reverse' }}>{draw.no}</div>
            </div>
            <p className="text-[#b8ab8d]">{draw.sub}</p>
            <div className="mt-6 flex gap-2.5 justify-center flex-wrap">
              {!draw.running && <button className={btn} onClick={runDraw}>🎲 {draw.no === '····' ? 'Start Draw' : 'Draw Again'}</button>}
              <button className={ghost} onClick={() => !draw.running && setDraw(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {buyer && screen==='home' && <div className="buyer-pop fixed right-3 top-[210px] md:top-[150px] z-[110] max-w-[205px] bg-black/92 border border-[rgba(245,197,66,.7)] text-white rounded-2xl px-3.5 py-2.5 text-xs font-extrabold shadow-2xl">🎟 {buyer}<small className="block text-[#b8ab8d] font-semibold">just now · verified ✓</small></div>}
      <div className={`fixed left-1/2 top-[132px] md:top-[118px] -translate-x-1/2 z-[120] bg-[#fff3cf] text-[#211600] font-black px-5 py-3.5 rounded-2xl shadow-2xl max-w-[92vw] text-center transition-all ${toast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5 pointer-events-none'}`}>{toast}</div>
    </div>
  );
}

function NotifRow({ label, init, chip }) {
  const [on, setOn] = useState(init);
  return (
    <div className="flex justify-between items-center py-3 border-b border-dashed border-[rgba(245,197,66,.18)] text-[#b8ab8d]">
      <span>{label}</span><button className={chip(on)} onClick={() => setOn(!on)}>{on ? 'ON' : 'OFF'}</button>
    </div>
  );
}

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { BACKEND_CONFIGURED, fetchLotteries, fetchWinners, fetchLiveStats, fetchConfig, fetchBoard, fetchQuickPick, createOrder, submitPayment, lookupTicketsApi, fetchMyTickets, connectLiveEvents } from './api';
const CarLoading = () => (
  <div className="absolute inset-0 grid place-items-center">
    <span className="bg-black/70 backdrop-blur border border-[rgba(245,197,66,.5)] text-[#ffdf8a] text-[11px] font-black tracking-widest px-3 py-1.5 rounded-full">
      <span className="inline-block animate-spin mr-1.5">◐</span>3D LOADING…
    </span>
  </div>
);
const World3D = dynamic(() => import('./World3D'), { ssr: false, loading: CarLoading });
const MiniCar3D = dynamic(() => import('./MiniCar3D'), { ssr: false, loading: CarLoading });

const STYLE = {
  'BYD ATTO 1': { filter: 'none', color: '#e8e0cc', img: '/byd-atto1.png' },
  'Dongfeng M-Hero': { filter: 'hue-rotate(18deg) saturate(1.15)', color: '#0c5c46', img: '/suv-hero.jpg' },
  'BYD Sealion 06': { filter: 'hue-rotate(-14deg) brightness(1.06)', color: '#14467c', img: '/suv-hero.jpg' },
};
const EMPTY_LOT = { name: 'Loading…', price: 0, total: 0, sold: 0, part: 0, tag: '', spec: '', color: '#e8e0cc' };
const T = {
  en: { home: 'Home', buy: 'Buy', tickets: 'Tickets', winners: 'Winners', profile: 'Profile', win: 'Win', night: 'The Night.', sub: 'Pick your lucky numbers and watch your car being drawn live.', buyBtn: '🎟 Buy Ticket', watch: '▶ Watch Live Draw', watchTonight: '▶ Live tonight {time}', choose: 'Choose your car', pick: 'Pick Numbers →', sold: 'Sold', left: 'Remaining', players: 'Players', filled: 'Filled', back: 'Back', search: 'Search', quick: 'Quick Pick', all: 'All', avail: 'Available', pending: 'Pending', selected: 'Selected', total: 'Total', checkout: 'Checkout →', myTickets: 'My Tickets', find: 'Find', save: 'Save Profile', soonWin: 'Win', soonNight: 'The Car.', soonSub: 'Next draw date coming soon. Ticket sales opening soon — pick your car and get ready.', salesSoon: '🎟 Sales Opening Soon', viewCars: 'View Cars →', drawInfo: '▶ Draw Info', nextDrawSoon: 'Next draw date coming soon', salesOpeningSoon: 'Ticket sales opening soon' },
  am: { home: 'መነሻ', buy: 'ግዛ', tickets: 'ትኬቶች', winners: 'አሸናፊዎች', profile: 'መገለጫ', win: 'ዛሬ', night: 'ሌሊት አሸንፍ።', sub: 'የእድል ቁጥሮችዎን ይምረጡ፣ በሰከንዶች ይክፈሉ፣ መኪናዎ በቀጥታ ሲወጣ ይመልከቱ።', buyBtn: '🎟 ትኬት ግዛ', watch: '▶ ቀጥታ እጣ ተመልከት', watchTonight: '▶ ዛሬ ሌሊት {time} ቀጥታ', choose: 'መኪናዎን ይምረጡ', pick: 'ቁጥር ምረጥ →', sold: 'ተሽጧል', left: 'ቀሪ', players: 'ተጫዋቾች', filled: 'ተሞልቷል', back: 'ተመለስ', search: 'ፈልግ', quick: 'ፈጣን ምርጫ', all: 'ሁሉም', avail: 'ነጻ', pending: 'በመጠባበቅ', selected: 'ተመርጧል', total: 'ድምር', checkout: 'ክፍያ →', myTickets: 'ትኬቶቼ', find: 'ፈልግ', save: 'አስቀምጥ', soonWin: 'መኪና', soonNight: 'አሸንፍ።', soonSub: 'የሚቀጥለው እጣ ቀን በቅርቡ ይገለጻል። የትኬት ሽያጭ በቅርቡ ይከፈታል።', salesSoon: '🎟 ሽያጭ በቅርቡ ይከፈታል', viewCars: 'መኪናዎችን ይመልከቱ →', drawInfo: '▶ የእጣ መረጃ', nextDrawSoon: 'የሚቀጥለው እጣ ቀን በቅርቡ ይገለጻል', salesOpeningSoon: 'የትኬት ሽያጭ በቅርቡ ይከፈታል' },
  om: { home: 'Mana', buy: 'Bitadhu', tickets: 'Tikeetii', winners: "Mo'attoota", profile: 'Piroofaayilii', win: "Har'a", night: "Galgala Mo'i.", sub: "Lakkoofsa carraa kee filadhu, sekondii keessatti kaffali, konkolaataan kee kallattiin yoo ba'u ilaali.", buyBtn: '🎟 Tikeetii Bitadhu', watch: '▶ Carraa Kallattii Ilaali', watchTonight: '▶ Har’a galgala {time} kallattii', choose: 'Konkolaataa kee filadhu', pick: 'Lakkoofsa Filadhu →', sold: 'Gurgurame', left: 'Hafe', players: 'Taphattoota', filled: 'Guutame', back: "Deebi'i", search: 'Barbaadi', quick: 'Filannoo Ariifataa', all: 'Hunda', avail: 'Bilisa', pending: 'Eegaa jira', selected: 'Filatame', total: 'Waliigala', checkout: 'Kaffaltii →', myTickets: 'Tikeetii Koo', find: 'Barbaadi', save: "Olkaa'i", soonWin: 'Konkolaataa', soonNight: "Mo'i.", soonSub: "Guyyaan carraa itti aanu dhiyootti ni beeksifama. Gurgurtaan tikeetii dhiyootti ni banama.", salesSoon: '🎟 Gurgurtaan Dhiyootti Banama', viewCars: 'Konkolaattota Ilaali →', drawInfo: '▶ Odeeffannoo Carraa', nextDrawSoon: 'Guyyaan carraa itti aanu dhiyootti ni beeksifama', salesOpeningSoon: 'Gurgurtaan tikeetii dhiyootti ni banama' },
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
  const [pay, setPay] = useState('');
  const [err, setErr] = useState('');
  const [tickets, setTickets] = useState([]);
  const [bought, setBought] = useState([]);
  const [favs, setFavs] = useState(new Set());
  const [toast, setToast] = useState('');
  const [soldLive, setSoldLive] = useState(0);
  const [cd, setCd] = useState(['--', '--', '--']);
  const [draw, setDraw] = useState(null); // {no,title,sub,running}
  const [lookup, setLookup] = useState('');
  const [shown, setShown] = useState(null);
    const [lots, setLots] = useState([]);
  const [winnersList, setWinnersList] = useState([]);
  const [backend, setBackend] = useState('connecting'); // connecting|live|offline
  const [config, setConfig] = useState(null);
  const [boardErr, setBoardErr] = useState('');
  const [board, setBoard] = useState(null); // {lotteryId,sold:Set,pending:Set,mine:Set}
  const [payMethods, setPayMethods] = useState([]);
  const [txnRef, setTxnRef] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [evidenceImg, setEvidenceImg] = useState(null); // {name,dataUrl,base64}
  const [pending, setPending] = useState([]);
  const [orderStatus, setOrderStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const live = backend === 'live';
  const t = T[lang];
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const L = lots[cur] || lots[0] || EMPTY_LOT;
  const demoMode = config?.app?.demoMode === true;
  const paymentsOpen = live && payMethods.some(m => m.receiverAccount); // manual approval: receiver account is the gate
  const selectedPay = payMethods.find(m => m.id === pay) || payMethods[0];
  const canSubmitPayment = live && !!selectedPay?.receiverAccount && (!!txnRef.trim() || !!evidenceText.trim() || !!evidenceImg);
  const featured = lots.find(x => x.isFeatured) || lots[0] || EMPTY_LOT;
  // Honest gate: a draw date / sales are only promised when backend proves it —
  // future drawAt AND demoMode off AND a receiver account set. Otherwise the
  // site says "coming soon" (backend auto-rolling drawAt to tonight while
  // demoMode is on / receivers are null is not a real promise). When the
  // backend later sets a future date + receivers + demoMode=false, the real
  // countdown and sales switch back on automatically.
  const drawFuture = lot => !!(lot?.drawAt && new Date(lot.drawAt) > new Date());
  const lotSalesOpen = lot => live && !demoMode && paymentsOpen && drawFuture(lot);
  const featuredOpen = lotSalesOpen(featured);
  const currentOpen = lotSalesOpen(L);
  const soon = !featuredOpen;
  // "Live now" is only claimed with a real stream URL at/near draw time.
  // Otherwise honest copy: live tonight at the scheduled draw time.
  const drawTimeLabel = lot => lot?.drawAt ? new Date(lot.drawAt).toLocaleTimeString('en-GB', { timeZone: 'Africa/Addis_Ababa', hour: 'numeric', minute: '2-digit', hour12: false }) : '';
  // Date-aware: "tonight" only when the draw is today in Addis; a draw pushed
  // to tomorrow must not keep reading as tonight.
  const drawWhenLabel = lot => {
    if (!lot?.drawAt) return '';
    const tz = 'Africa/Addis_Ababa';
    const day = d => d.toLocaleDateString('en-CA', { timeZone: tz });
    const draw = new Date(lot.drawAt), now = new Date();
    const tomorrow = new Date(now.getTime() + 86400000);
    const time = drawTimeLabel(lot);
    if (day(draw) === day(now)) return `tonight ${time}`;
    if (day(draw) === day(tomorrow)) return `tomorrow ${time}`;
    return `${draw.toLocaleDateString('en-GB', { timeZone: tz, day: 'numeric', month: 'short' })} ${time}`;
  };
  const isDrawLive = lot => { if (!lot?.streamUrl || !lot?.drawAt) return false; const diff = new Date(lot.drawAt) - new Date(); return diff <= 30 * 60000 && diff >= -2 * 3600000; };
  const featuredLive = isDrawLive(featured);
  const toastRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.removeItem('gce_tickets'); setTickets(JSON.parse(localStorage.getItem('gce_tickets_real') || '[]')); setPending(JSON.parse(localStorage.getItem('gce_pending_real') || '[]'));
      setFavs(new Set(JSON.parse(localStorage.getItem('gce_favs') || '[]')));
      const p = JSON.parse(localStorage.getItem('gce_profile') || '{}');
      if (p.name) setName(p.name); if (p.phone) setPhone(p.phone);
      window.Telegram?.WebApp?.ready(); window.Telegram?.WebApp?.expand();
      const u = window.Telegram?.WebApp?.initDataUnsafe?.user;
      if (u && !p.name) setName([u.first_name, u.last_name].filter(Boolean).join(' '));
    } catch (e) {}
    return () => {};
  }, []);

  useEffect(() => {
    const tick = () => {
      const end = featuredOpen && featured.drawAt ? new Date(featured.drawAt) : null;
      if (!end || isNaN(end)) { setCd(['--','--','--']); return; }
      let sec = Math.max(0, Math.floor((end - new Date()) / 1000));
      setCd([sec / 3600, (sec % 3600) / 60, sec % 60].map(v => String(Math.floor(v)).padStart(2, '0')));
    };
    tick(); const a = setInterval(tick, 1000); return () => clearInterval(a);
  }, [featured.drawAt, featuredOpen]);

  useEffect(() => {
    if (!BACKEND_CONFIGURED) { setBackend('offline'); return; }
    let dead = false;
    (async () => {
      try {
        const [apiLots, apiWinners, stats, config] = await Promise.all([
          fetchLotteries(lang), fetchWinners(20).catch(() => null),
          fetchLiveStats().catch(() => null), fetchConfig(lang).catch(() => null),
        ]);
        if (dead) return;
        if (Array.isArray(apiLots) && apiLots.length) {
          const mapped = apiLots.map(x => {
            const name = x.car?.name || x.title || 'Car';
            const d = STYLE[name] || {};
            return { id: x.id, name, status: x.status, isFeatured: !!x.isFeatured,
              price: Number(x.ticketPrice) || 0, total: x.totalTickets || 0,
              sold: x.soldCount ?? 0, part: x.participantsCount ?? 0,
              tag: x.tag?.label || x.status || '', spec: x.car?.spec || '',
              color: x.car?.paintColor || d.color || '#e8e0cc', img: x.car?.imageUrl || d.img,
              drawAt: x.drawAt, salesCloseAt: x.salesCloseAt, streamUrl: x.streamUrl, remaining: x.remainingCount, reserved: x.reservedCount, location: x.location, currency: x.currency || 'ETB' };
          }).sort((a,b) => (b.isFeatured - a.isFeatured));
          setLots(mapped); setSoldLive((mapped.find(x=>x.isFeatured)||mapped[0]).sold);
        } else setBackend('offline');
        const isDemo = config?.app?.demoMode === true;
        setConfig(config || null);
        // No test data: backend still returns seeded winners (23-25 Dec,
        // before real sales opened 29 Dec ~10:07 EAT) and a seeded viewer
        // count even with demoMode off. Only winners from real draws after
        // sales opened are shown; viewer count is never shown.
        const REAL_SALES_OPENED = Date.parse('2026-12-29T07:00:00Z');
        setWinnersList(!isDemo && Array.isArray(apiWinners) ? apiWinners.filter(w => w.wonAt && Date.parse(w.wonAt) >= REAL_SALES_OPENED).map(w => ({ n: w.name, c: w.city || '', car: w.carName, no: w.ticketNumber, ph: w.maskedPhone, d: new Date(w.wonAt).toLocaleDateString('en-GB') })) : []);
        if (config?.paymentMethods?.length) {
          setPay(config.paymentMethods[0].id);
          setPayMethods(config.paymentMethods.map(m => ({ id: m.id, label: m.name, s: m.subtitle || m.name, c: m.brandColor || '#b8860b', ic: m.iconText || (m.name || '?')[0], receiverAccount: m.receiverAccount || null })));
        }
        setBackend('live');
      } catch (e) { if (!dead) setBackend('offline'); }
    })();
    const off = connectLiveEvents(msg => {
      const d = msg?.data || {};
      if (msg?.event === 'stats.live') {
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
  // Keep real counters fresh even if WebSocket drops.
  useEffect(() => {
    if (!live) return;
    const a = setInterval(async () => {
      try {
        const [apiLots, stats] = await Promise.all([fetchLotteries(lang), fetchLiveStats().catch(() => null)]);
        if (Array.isArray(apiLots) && apiLots.length)
          setLots(ls => ls.map(x => { const u = apiLots.find(y => y.id === x.id); return u ? { ...x, sold: u.soldCount ?? x.sold, part: u.participantsCount ?? x.part, status: u.status, drawAt: u.drawAt, streamUrl: u.streamUrl, remaining: u.remainingCount, reserved: u.reservedCount, location: u.location } : x; }));
      } catch (e) {}
    }, 30000);
    return () => clearInterval(a);
  }, [live, demoMode, lang]);
  useEffect(() => {
    if (!live || !L?.id || screen !== 'detail') return;
    let dead = false;
    setBoardErr('');
    fetchBoard(L.id).then(b => { if (!dead && b) setBoard({ lotteryId: L.id, sold: new Set(b.sold || []), pending: new Set(b.pending || []), mine: new Set(b.mine || []) }); })
      .catch(e => { if (!dead) { setBoard(null); setBoardErr(e.message || 'Could not load the number board.'); } });
    return () => { dead = true; };
  }, [live, screen, cur]); // eslint-disable-line react-hooks/exhaustive-deps

  function showToast(m) { setToast(m); clearTimeout(toastRef.current); toastRef.current = setTimeout(() => setToast(''), 2600); }
  function go(s) { setScreen(s); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function stateOf(lot, n) {
    if (tickets.some(x => x.lot === lot && x.no === n)) return 'mine';
    if (live && board && board.lotteryId === lots[lot]?.id)
      return board.mine.has(n) ? 'mine' : board.sold.has(n) ? 'sold' : board.pending.has(n) ? 'pending' : 'available';
    return 'available'; // board not loaded yet — picker is disabled until real board arrives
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
    if (!live || !L.id) return showToast('Number board is still loading — try again in a moment.');
    try { const r = await fetchQuickPick(L.id, qty, [...sel]);
      if (r?.numbers?.length) { setSel(s => new Set([...s, ...r.numbers])); showToast(`🎲 ${r.numbers.length} lucky numbers picked`); }
      else showToast('No available numbers returned.');
    } catch (e) { showToast(e.message || 'Quick Pick failed'); }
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
    const text = currentOpen
      ? `🚗 GECH CAR EQUB! ${L.name} live draw ${new Date(L.drawAt).toLocaleString('en-GB',{timeZone:'Africa/Addis_Ababa',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})} EAT. Ticket ETB ${fmt(L.price)}. Pick your lucky numbers:`
      : `🚗 GECH CAR EQUB! ${L.name} — next draw date coming soon, ticket sales opening soon. Ticket ETB ${fmt(L.price)}:`;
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
  function onEvidenceFile(e) {
    const f = e.target.files?.[0]; if (!f) return;
    if (!f.type.startsWith('image/')) return setErr('Screenshot must be an image.');
    if (f.size > 3 * 1024 * 1024) return setErr('Screenshot is over 3 MB — please send a smaller image.');
    const r = new FileReader();
    r.onload = () => setEvidenceImg({ name: f.name, dataUrl: r.result, base64: String(r.result).split(',')[1] || '' });
    r.readAsDataURL(f); setErr('');
  }
  async function placeOrder() {
    if (!selectedPay?.receiverAccount) { setErr('Receiver account is not set yet — admin must add the telebirr/CBE account before payments can be submitted. Do not pay yet.'); setStep(2); return; }
    if (!txnRef.trim() && !evidenceText.trim() && !evidenceImg) { setErr('Paste your payment SMS/message or upload a payment screenshot.'); setStep(2); return; }
    setBusy(true); setErr('');
    try {
      const parsedRef = evidenceText.match(/(?:transaction|txn|reference|ref|id)[:\s#]*([A-Za-z0-9-]{6,})/i)?.[1];
      const reference = txnRef.trim() || parsedRef || 'See payment evidence';
      const order = await createOrder(L.id, selArr, { fullName: name, phone });
      const paid = await submitPayment(order, pay, reference, { text: evidenceText.trim(), imageBase64: evidenceImg?.base64, fileName: evidenceImg?.name });
      const status = String(paid?.status || paid?.order?.status || paid?.payment?.status || 'PENDING_MANUAL_APPROVAL').toUpperCase();
      const approved = ['APPROVED','CONFIRMED','PAID','COMPLETED','SUCCESS'].includes(status);
      const date = new Date().toLocaleDateString('en-GB');
      const apiTickets = paid?.order?.tickets || paid?.tickets || order.tickets || [];
      const b = (apiTickets.length ? apiTickets.map(x => x.ticketNumber) : selArr)
        .map(no => ({ lot: cur, no, name, phone, pay: selectedPay.label || pay, date, status: approved ? 'CONFIRMED' : 'PENDING_MANUAL_APPROVAL', orderId: order.id }));
      setBought(b); setOrderStatus(approved ? 'CONFIRMED' : 'PENDING_MANUAL_APPROVAL'); setStep(4);
      localStorage.setItem('gce_profile', JSON.stringify({ name, phone }));
      if (approved) {
        const all = [...b, ...tickets]; setTickets(all);
        localStorage.setItem('gce_tickets_real', JSON.stringify(all)); confetti(); showToast('🎉 Tickets confirmed!');
      } else {
        const all = [...b, ...pending]; setPending(all);
        localStorage.setItem('gce_pending_real', JSON.stringify(all));
        showToast('⏳ Submitted — pending manual approval');
      }
      setSel(new Set()); setEvidenceText(''); setEvidenceImg(null); setTxnRef('');
    } catch (e) { setErr(e.message || 'Submission failed — please retry.'); showToast('⚠ ' + (e.message || 'Submission failed')); }
    finally { setBusy(false); }
  }
  async function openDrawInfo() {
    const lot = featured;
    const local = [...tickets, ...pending].filter(x => lots[x.lot]?.id === lot.id).map(x => x.no);
    const boardMine = board && board.lotteryId === lot.id ? [...board.mine] : [];
    const mine = [...new Set([...local, ...boardMine])].sort((a,b)=>a-b);
    setDraw({ lotteryId: lot.id, myNumbers: mine, myLoading: live && !!(localStorage.getItem('gce_token') || validPhone(phone)), running: false });
    if (!live) return;
    try {
      let rows = null;
      if (localStorage.getItem('gce_token')) rows = await fetchMyTickets().catch(() => null);
      if (!rows && validPhone(phone)) rows = await lookupTicketsApi(phone).catch(() => null);
      if (Array.isArray(rows)) {
        const apiNums = rows.filter(x => !x.lotteryId || x.lotteryId === lot.id).map(x => x.ticketNumber).filter(Boolean);
        const all = [...new Set([...mine, ...apiNums])].sort((a,b)=>a-b);
        setDraw(d => d && d.lotteryId === lot.id ? { ...d, myNumbers: all, myLoading: false } : d);
      } else setDraw(d => d && d.lotteryId === lot.id ? { ...d, myLoading: false } : d);
    } catch (e) { setDraw(d => d && d.lotteryId === lot.id ? { ...d, myLoading: false } : d); }
  }

  const btn = 'inline-flex items-center justify-center gap-2 min-h-[52px] touch-manipulation bg-gradient-to-br from-[#ffe89a] via-[#f5c542] to-[#d9a514] text-[#1c1300] text-[15px] leading-snug font-extrabold px-6 py-3.5 rounded-2xl shadow-[0_10px_28px_rgba(245,197,66,.22)] transition hover:-translate-y-0.5 active:scale-[.98] disabled:opacity-45 disabled:translate-y-0 text-center text-balance';
  const ghost = 'inline-flex items-center justify-center gap-2 min-h-[52px] touch-manipulation bg-white/[.03] text-white border border-white/25 text-[15px] leading-snug font-bold px-5 py-3.5 rounded-2xl transition hover:border-[#f5c542] hover:bg-white/[.06] active:scale-[.98] text-center text-balance';
  const panel = 'bg-gradient-to-b from-[#151310] to-[#0d0c0a] border border-white/10 rounded-3xl p-5 md:p-6 shadow-[0_18px_50px_rgba(0,0,0,.35)]';
  const inp = 'w-full min-h-[52px] bg-[#0a0908] text-white placeholder:text-[#8f8a80] border border-white/15 rounded-2xl px-4 py-3.5 leading-relaxed outline-none transition focus:border-[#f5c542] focus:ring-2 focus:ring-[rgba(245,197,66,.25)]';
  const chip = on => `inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 touch-manipulation rounded-full text-[13px] leading-snug font-bold border transition ${on ? 'bg-gradient-to-br from-[#ffe89a] to-[#d9a514] text-[#1c1300] border-transparent' : 'bg-white/[.03] text-[#c9c2b4] border-white/15 hover:border-[rgba(245,197,66,.55)]'}`;

  const Winner = ({ w, d=0 }) => (
    <div style={{animationDelay:d+'ms'}} className="stagger flex gap-3.5 items-center p-4 border border-white/10 rounded-2xl bg-white/[.03] mb-2.5">
      <div className="w-[50px] h-[50px] rounded-full grid place-items-center bg-gradient-to-br from-[#ffdf8a] to-[#b8860b] text-[#211600] font-black text-lg shrink-0">{w.n[0]}</div>
      <div><b>{w.n}</b> · {w.c}<small className="block text-[#b8ab8d] mt-0.5">{w.car} · {w.d} · {String(w.ph).includes('•') ? w.ph : mask(w.ph)}</small></div>
      <div className="ml-auto text-right"><b className="text-[#ffdf8a] text-lg">#{pad(w.no)}</b><small className="block text-[#b8ab8d]">WINNER 🏆</small></div>
    </div>
  );
  const TicketCard = ({ x }) => (
    <div className="bg-gradient-to-br from-[#ffe89a] via-[#e6b51f] to-[#b8860b] text-[#211600] rounded-3xl p-5 mb-3 relative overflow-hidden">
      <div className="flex justify-between gap-3">
        <div><small className="font-extrabold opacity-75">GECH CAR EQUB · {(lots[x.lot] || EMPTY_LOT).name.toUpperCase()}</small>
          <div className="text-4xl font-black tracking-wider">#{pad(x.no)}</div>
          <small className="font-bold">{x.name} · {mask(x.phone)} · {x.pay} · {x.date}</small><br />
          <small className="font-bold">GOOD LUCK 🍀</small></div>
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
    <div data-lang={lang} className="grain min-h-screen overflow-x-clip" style={{ background: 'radial-gradient(900px 520px at 85% 0,rgba(245,197,66,.14),transparent 60%),radial-gradient(800px 520px at 0 30%,rgba(80,120,255,.10),transparent 60%),#050505' }}>
      <div className="bg-gradient-to-r from-[#2e2100] via-[#574000] to-[#2e2100] text-center text-[10px] sm:text-[11px] md:text-xs leading-snug font-bold tracking-[.02em] px-3 py-2.5 whitespace-nowrap overflow-hidden text-ellipsis text-[#ffe9a8] relative z-10 text-balance">{backend === 'connecting' ? '◐ Connecting…' : !live ? '⚠ Connection problem — please refresh' : featuredOpen ? (featuredLive ? '● LIVE NOW — Draw in progress' : `● Ticket sales open — live ${drawWhenLabel(featured)} EAT`) : `● ${t.nextDrawSoon} — ${t.salesOpeningSoon}`}</div>
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[rgba(7,6,4,.82)] border-b border-white/10">
        <div className="max-w-[1240px] mx-auto px-4 md:px-6 py-3.5 flex items-center gap-3 md:gap-4 relative z-[2]">
          <button onClick={() => go('home')} className="text-left">
            <span className="foil font-extrabold tracking-[.08em] text-[16px] md:text-[19px] leading-none whitespace-nowrap">GECH CAR EQUB</span>
            <small className="block mt-1 text-[9px] leading-none tracking-[.2em] text-[#b8ab8d] font-semibold whitespace-nowrap">መኪና እቁብ · LIVE CAR EQUB · ETHIOPIA</small>
          </button>
          <nav className="hidden md:flex gap-6 ml-7 text-[#b8ab8d] font-semibold text-sm">
            {[['home', t.home], ['tickets', t.myTickets], ['winners', t.winners]].map(([s, label]) => (
              <button key={s} onClick={() => go(s)} className="hover:text-[#ffdf8a]">{label}</button>
            ))}
          </nav>
          <div className="flex-1" />
          <div className="flex bg-white/[.03] border border-white/10 rounded-full p-[3px]">
            {[['en', 'EN'], ['am', 'አማ'], ['om', 'OM']].map(([l, label]) => (
              <button key={l} onClick={() => { setLang(l); showToast(l === 'am' ? 'አማርኛ ተመርጧል ✓' : l === 'om' ? 'Afaan Oromoo filatame ✓' : 'English selected ✓'); }}
                className={`min-w-[42px] min-h-[36px] px-2.5 py-1.5 rounded-full font-bold text-xs leading-none transition ${lang === l ? 'bg-gradient-to-br from-[#ffe89a] to-[#d9a514] text-[#1a1200]' : 'text-[#c9c2b4] hover:text-white'}`}>{label}</button>
            ))}
          </div>
        </div>
      </header>

      <main key={screen} className="page-in max-w-[1240px] mx-auto px-4 md:px-6 relative z-[2] pb-36 md:pb-0">
        {screen === 'home' && (
          <section className="anim-fade">
            <div className="relative left-1/2 -translate-x-1/2 w-screen h-[195vh] -mt-0">
              <div className="sticky top-[68px] h-[calc(100svh-122px)] md:h-[calc(100svh-68px)] min-h-[500px] overflow-hidden rounded-b-[44px] shadow-[0_30px_70px_rgba(122,90,0,.25)]"
                style={{background:'radial-gradient(700px 420px at 50% 78%,rgba(245,197,66,.20),transparent 65%),linear-gradient(180deg,#0a0a0c 0%,#050505 55%,#0d0b07 100%)'}}>
                <World3D plate={featured.name && featured.name !== 'Loading…' ? featured.name : 'GECH'} />
                {/* Huge playful typography overlay */}
                <div className="absolute inset-x-0 top-0 z-[6] px-4 md:px-10 pt-4 md:pt-8 pb-10 text-center md:text-left pointer-events-none bg-gradient-to-b from-black/85 via-black/55 to-transparent">
                  <span className="sticker inline-block max-w-full bg-black/45 backdrop-blur border border-white/25 text-white/85 tracking-[.16em] leading-relaxed text-[10px] md:text-[11px] font-bold px-4 py-2 rounded-full text-balance">{soon ? `● ${t.nextDrawSoon.toUpperCase()}` : featuredLive ? '● LIVE NOW · BOLE, ADDIS ABABA' : `● LIVE ${drawWhenLabel(featured).toUpperCase()} EAT · BOLE, ADDIS ABABA`}</span>
                  <h1 className="playful uppercase leading-[.95] mt-4 text-white text-balance" style={{fontSize:'clamp(42px,7.5vw,96px)',letterSpacing:'-.035em',textShadow:'0 0 60px rgba(245,197,66,.25)'}}>
                    {soon ? t.soonWin : t.win} <span className="foil-dark">{soon ? t.soonNight : t.night}</span>
                  </h1>
                  <p className="mx-auto md:mx-0 mt-3 max-w-[460px] font-medium text-white/80 text-[14px] md:text-[15px] leading-relaxed bg-black/45 backdrop-blur px-4 py-3 rounded-2xl border border-white/10 text-balance">
                    {soon ? t.soonSub : t.sub}
                  </p>
                </div>
                {/* Countdown + CTAs pinned bottom */}
                <div className="absolute inset-x-3 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-[min(880px,calc(100%-48px))] bottom-[88px] md:bottom-6 z-[6] px-4 py-4 md:px-6 md:py-5 flex flex-col items-center gap-3.5 pointer-events-none [&_button]:pointer-events-auto bg-black/85 backdrop-blur-xl border border-white/15 rounded-[24px] shadow-2xl">
                  {soon ? (
                    <div className="text-center px-2">
                      <p className="playful uppercase text-white text-[20px] md:text-[26px] leading-tight text-balance">{t.nextDrawSoon}</p>
                      <p className="text-[#ffdf8a] text-[12px] md:text-[13px] font-bold tracking-[.1em] uppercase mt-1.5 leading-relaxed text-balance">{t.salesOpeningSoon}{featured.price ? ` · ${featured.name} · ETB ${fmt(featured.price)}` : ''}</p>
                    </div>
                  ) : (
                  <div className="flex gap-2">
                    {cd.map((v, i) => (
                      <div key={i} className="cd-orb w-[52px] h-[52px] md:w-[60px] md:h-[60px] rounded-[22px] grid place-items-center bg-white/[.03] border border-[rgba(245,197,66,.55)] shadow-xl text-center" style={{transform:`rotate(${[-3,2,-2][i]}deg)`}}>
                        <div><b key={v} className="cd-num playful text-[26px] text-white block leading-none">{v}</b><span className="text-[9px] tracking-[.2em] text-[#b3aa99] font-black">{['HOURS','MINS','SECS'][i]}</span></div>
                      </div>
                    ))}
                    <div className="hidden sm:grid w-[52px] h-[52px] md:w-[60px] md:h-[60px] rounded-[22px] place-items-center bg-[#2b2118] shadow-xl text-center rotate-3">
                      <div><b className="playful text-[13px] text-[#ffd166] block leading-tight px-1">{featured.name}</b><span className="text-[9px] tracking-widest text-white/70 font-black">{featured.price ? 'ETB ' + fmt(featured.price) : ''}</span></div>
                    </div>
                  </div>
                  )}
                  <div className="flex gap-2.5 w-full justify-center items-stretch">
                    <button className={`${btn} flex-1 min-w-0 md:!text-[16px] !px-4`} onClick={() => openDetail(0)} disabled={!lots.length}>{soon ? t.viewCars : `${t.buyBtn}${featured.price ? ` — ETB ${fmt(featured.price)}` : ''}`}</button>
                    <button className={`${ghost} shrink-0 !px-4 text-sm whitespace-nowrap`} onClick={openDrawInfo}>{soon ? t.drawInfo : featuredLive ? t.watch : (drawWhenLabel(featured).startsWith('tonight') ? t.watchTonight.replace('{time}', drawTimeLabel(featured)) : `▶ Live ${drawWhenLabel(featured)}`)}</button>
                  </div>
                  <div className="hidden md:flex flex-wrap gap-2 justify-center">
                    {(soon ? ['◐ Coming soon','✓ Official draw','telebirr · CBE Birr','📩 Ticket confirmation','18+'] : [featuredLive ? '🔴 LIVE now' : `🕘 Live ${drawWhenLabel(featured)} EAT`,'✓ Official draw','telebirr · CBE Birr','📩 Ticket confirmation','18+']).map((b,i) => (
                      <span key={b} className="sticker bg-black/50 backdrop-blur border border-white/15 px-3.5 py-2 rounded-full text-[11px] font-semibold tracking-[.08em] uppercase text-white/75" style={{animationDelay:(i*140)+'ms'}}>{b}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2.5 md:gap-3 my-6">
              {[[soldLive, t.sold, ''], [Math.max(0, (lots[0]?.total || 0) - soldLive), t.left, ''], [lots[0]?.part || 0, t.players, ''], [lots[0]?.total ? Math.round(soldLive / lots[0].total * 100) : 0, t.filled, '%']].map(([v, k, suf],i) => (
                <div key={k} className="stagger bg-gradient-to-b from-[#151310] to-[#0d0c0a] border border-white/10 rounded-2xl px-2 py-4 md:p-5 text-center" style={{animationDelay:(i*90)+"ms"}}>
                  <b className="text-[clamp(17px,4.5vw,30px)] text-[#ffdf8a] block tabular-nums"><CountUp to={v} suffix={suf}/></b><span className="block mt-1 text-[10px] md:text-[11px] leading-snug tracking-[.12em] text-[#b8ab8d] font-bold uppercase">{k}</span></div>
              ))}
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden border border-white/10">
              <i className="bar-anim block h-full bg-gradient-to-r from-[#b8860b] via-[#f5c542] to-[#fff0b3] rounded-full transition-all duration-1000" style={{ width: (lots[0]?.total ? soldLive / lots[0].total * 100 : 0) + '%' }} />
            </div>
            {winnersList.length > 0 && <div className="overflow-hidden border-y border-white/10 py-3 my-7 bg-[rgba(245,197,66,.05)]">
              <div className="flex gap-9 whitespace-nowrap w-max font-extrabold text-[#e9dcbc]" style={{ animation: 'mq 26s linear infinite' }}>
                {[0, 1].map(x => <span key={x}>{winnersList.map(w => `🏆 ${w.n} (${w.c}) won ${w.car} · #${pad(w.no)}   ✦   `).join('')}</span>)}
              </div>
            </div>}
            <section className="py-10 md:py-14">
              <p className="text-[#f5c542] tracking-[.22em] text-[11px] leading-relaxed font-bold">{soon ? 'CARS · COMING SOON' : 'ACTIVE LOTTERIES'}</p>
              <h2 className="text-[clamp(32px,5.5vw,54px)] leading-[1.05] tracking-[-.03em] uppercase font-extrabold text-balance">{t.choose}</h2>
              <p className="text-[#b8ab8d] leading-relaxed max-w-2xl mt-3 mb-7">{soon ? `${t.nextDrawSoon}. ${t.salesOpeningSoon}. Winner verified by phone + ID, car handed over in Addis Ababa.` : featured.streamUrl ? 'The draw is live-streamed. Winner verified by phone + ID, car handed over in Addis Ababa.' : 'The draw happens live at the scheduled time. Winner verified by phone + ID, car handed over in Addis Ababa.'}</p>
              {!lots.length && <div className={`${panel} text-center`}>{backend === 'offline' ? 'Could not load lotteries. Please refresh.' : 'Loading lotteries…'}</div>}
              <div className="swipe-row md:grid md:grid-cols-3 md:gap-5">
                {lots.map((x, i) => { const pct = x.total ? Math.round(x.sold / x.total * 100) : 0; return (
                  <article key={x.name} style={{animationDelay:(i*130)+"ms"}} className="stagger snap-card bg-gradient-to-b from-[#151310] to-[#0d0c0a] border border-white/10 rounded-3xl overflow-hidden transition hover:-translate-y-1 hover:border-[rgba(245,197,66,.55)]">
                    <div className="h-[210px] relative overflow-hidden" style={{ background: 'radial-gradient(340px 180px at 50% 82%,rgba(245,197,66,.25),transparent 65%),linear-gradient(180deg,#1a1409,#070604 75%)' }}>
                      <MiniCar3D color={x.color} label={x.name} speed={0.8 + i * 0.35} />
                      <div className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                      <span className={`absolute z-[4] left-3 top-3 text-[11px] font-black tracking-widest px-2.5 py-1.5 rounded-full ${i ? 'bg-gradient-to-br from-[#ffdf8a] to-[#b8860b] text-[#1c1300]' : 'bg-[#d92d20] text-white'}`}>● {lotSalesOpen(x) ? x.tag : 'COMING SOON'}</span>
                      <button aria-label="favourite" onClick={() => { const f = new Set(favs); f.has(i) ? f.delete(i) : f.add(i); setFavs(f); localStorage.setItem('gce_favs', JSON.stringify([...f])); showToast(f.has(i) ? '♥ Saved to favourites' : 'Removed from favourites'); }}
                        className={`absolute z-[4] top-3 right-3 w-11 h-11 rounded-full bg-black/60 backdrop-blur border border-white/20 text-lg ${favs.has(i) ? 'text-[#f5c542]' : 'text-white'}`}>{favs.has(i) ? '♥' : '♡'}</button>
                    </div>
                    <div className="p-5 md:p-6"><h3 className="text-[22px] leading-tight tracking-[-.02em] font-extrabold">{x.name}</h3>
                      <p className="text-[#b8ab8d] text-sm leading-relaxed mt-1.5">{x.spec}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 justify-between text-[#b8ab8d] text-[13px] leading-relaxed my-3"><span>🎟 <b className="text-[#ffdf8a]">ETB {fmt(x.price)}</b></span><span>{fmt(x.sold)} / {fmt(x.total)} sold</span><b className="text-[#ffdf8a]">{pct}%</b></div>
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden"><i className="block h-full bg-gradient-to-r from-[#b8860b] to-[#fff0b3]" style={{ width: pct + '%' }} /></div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 justify-between text-[#b8ab8d] text-[13px] leading-relaxed my-3"><span>👥 {fmt(x.part)} players</span><span>🕘 {lotSalesOpen(x) ? new Date(x.drawAt).toLocaleString('en-GB',{timeZone:'Africa/Addis_Ababa',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}) + ' EAT' : t.nextDrawSoon}</span></div>
                      <button className={`${btn} w-full mt-1`} onClick={() => openDetail(i)}>{lotSalesOpen(x) ? t.pick : t.viewCars}</button></div>
                  </article>); })}
              </div>
            </section>
            <section className="py-10 md:py-14">
              <p className="text-[#f5c542] tracking-[.22em] text-[11px] leading-relaxed font-bold">HOW IT WORKS</p>
              <h2 className="text-[clamp(32px,5.5vw,54px)] leading-[1.05] tracking-[-.03em] uppercase font-extrabold text-balance mb-5">Three steps to the keys</h2>
              <div className="grid md:grid-cols-3 gap-3 md:gap-5">
                {(soon ? [['01', 'Pick your car', 'See the cars and ticket prices. Next draw date coming soon.'],
                  ['02', 'Sales opening soon', 'When sales open: pay with telebirr or CBE Birr, send your payment proof, and we approve it manually.'],
                  ['03', 'Watch it live', 'The draw will happen live at the announced time. Winner announced on the spot.']]
                : [['01', 'Pick lucky numbers', 'Choose from the live number board, search your favourite, or let Quick Pick surprise you.'],
                  ['02', 'Pay in seconds', 'telebirr or CBE Birr. Send your payment proof, we approve it manually, and your ticket is saved in My Tickets.'],
                  ['03', 'Watch it live', 'The draw happens live at the scheduled time. Winner announced on the spot.']]).map(([n, h, p],i) => (
                  <div key={n} style={{animationDelay:(i*120)+'ms'}} className="stagger p-5 md:p-6 border border-white/10 rounded-3xl bg-white/[.03]">
                    <b className="text-4xl block text-transparent" style={{ WebkitTextStroke: '1.5px #f5c542' }}>{n}</b>
                    <h3 className="text-[17px] font-bold mt-3">{h}</h3><p className="text-[#b8ab8d] leading-relaxed mt-2">{p}</p></div>
                ))}
              </div>
            </section>
            <section className="py-10 md:py-14">
              <p className="text-[#f5c542] tracking-[.22em] text-[11px] leading-relaxed font-bold">🏆 RECENT WINNERS</p>
              <h2 className="text-[clamp(32px,5.5vw,54px)] leading-[1.05] tracking-[-.03em] uppercase font-extrabold text-balance mb-4">{winnersList.length ? 'Recent winners' : soon ? 'First winner coming soon' : 'First winner tonight'}</h2>
              {winnersList.length ? winnersList.slice(0, 3).map((w,i) => <Winner key={w.no} w={w} d={i*110} />) : <div className={`${panel} text-center text-[#b8ab8d]`}>No winners yet — the first winner will appear here after the official draw.</div>}
              {winnersList.length > 0 && <button className={`${ghost} mt-2`} onClick={() => go('winners')}>See all winners →</button>}
            </section>
          </section>
        )}

        {screen === 'detail' && (
          <section className="anim-fade">
            <div className="py-5 md:py-7"><button className={`${ghost} !min-h-[44px] !px-4 !py-2.5 text-sm`} onClick={() => go('home')}>← {t.back}</button></div>
            <div className="grid md:grid-cols-[1.25fr_.75fr] gap-5 md:gap-6 items-start">
              <div>
                <div className="relative rounded-[28px] overflow-hidden border border-[rgba(245,197,66,.25)] min-h-[340px] md:min-h-[420px] shine" style={{ background: 'radial-gradient(560px 300px at 50% 80%,rgba(245,197,66,.25),transparent 65%),linear-gradient(180deg,#1a1409,#070604 75%)' }}>
                  <MiniCar3D key={L.name} color={L.color} label={L.name} interactive speed={1} />
                  <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                  <div className="absolute top-3 right-3 z-[4] bg-gradient-to-br from-[#ffe89a] to-[#d9a514] text-[#211600] rounded-2xl px-3.5 py-2.5 font-black shadow-xl">🎟 ETB {fmt(L.price)}</div>
                  <div className="absolute z-[4] inset-x-0 bottom-0 bg-black/88 backdrop-blur px-5 py-3.5 border-t border-white/10"><p className="text-[#f5c542] tracking-[.3em] text-[11px] font-black">{currentOpen ? '● LIVE DRAW' : `● ${t.nextDrawSoon.toUpperCase()}`}</p>
                    <h2 className="text-[clamp(26px,5vw,44px)] font-extrabold">{L.name}</h2>
                    <p className="text-[#b8ab8d] text-sm">{L.spec} · <b className="text-[#ffdf8a]">ETB {fmt(L.price)}</b> / ticket · {fmt(L.total)} tickets</p></div>
                </div>
                <div className="grid grid-cols-3 gap-2.5 my-4">
                  {[[fmt(L.sold), t.sold], [fmt(L.total - L.sold), t.left], [(L.total ? Math.round(L.sold / L.total * 100) : 0) + '%', t.filled]].map(([v, k]) => (
                    <div key={k} className="bg-[#100f0d] border border-white/10 rounded-2xl p-4 text-center"><b className="text-2xl text-[#ffdf8a] block">{v}</b><span className="text-[11px] tracking-widest text-[#b8ab8d] font-extrabold uppercase">{k}</span></div>
                  ))}
                </div>
                <div className={`${panel} mt-4`}>
                  {!currentOpen && <div className="mb-4 border border-[rgba(245,197,66,.5)] bg-[rgba(245,197,66,.08)] rounded-2xl px-4 py-3 text-sm"><b className="text-[#ffdf8a]">{t.nextDrawSoon}.</b> <span className="text-[#b8ab8d]">{t.salesOpeningSoon} — you can view the numbers, but checkout is closed. Do not pay yet.</span></div>}
                  <h3 className="text-[18px] leading-snug font-bold tracking-[-.01em]">🎲 Pick your lucky numbers</h3>
                  <div className="flex gap-3.5 flex-wrap text-xs text-[#b8ab8d] my-3">
                    {[['#1d190f', t.avail], ['linear-gradient(135deg,#ffe89a,#b8860b)', t.selected], ['#33270c', t.pending], ['#2a1414', t.sold], ['#0f2e1e', 'Mine']].map(([bg, k]) => (
                      <span key={k}><i className="w-[13px] h-[13px] rounded inline-block align-[-2px] mr-1.5 border border-[rgba(245,197,66,.4)]" style={{ background: bg }} />{k}</span>
                    ))}
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchNum()} inputMode="numeric" placeholder="🔎 Number" className={`${inp} flex-1 min-w-[130px] !w-auto`} />
                    <button className={`${ghost} !min-h-[52px] !px-4 !py-3 text-sm`} onClick={searchNum}>{t.search}</button>
                    <button className={`${ghost} !min-h-[52px] !px-4 !py-3 text-sm`} onClick={quickPick}>🎲 {t.quick}</button>
                    <button className={`${ghost} !min-h-[52px] !px-4 !py-3 text-sm`} onClick={() => setSel(new Set())}>Clear</button>
                  </div>
                  <div className="flex gap-2 flex-wrap mt-3">
                    {[['all', t.all], ['available', t.avail], ['pending', t.pending], ['sold', t.sold]].map(([f, label]) => (
                      <button key={f} className={chip(filter === f)} onClick={() => { setFilter(f); setPage(0); }}>{label}</button>
                    ))}
                  </div>
                  {live && !board && <p className="text-[#b8ab8d] text-sm mt-3">{boardErr || 'Loading live number board…'}</p>}
                  <div key={page+filter+cur} className="grid-in grid grid-cols-5 md:grid-cols-10 gap-[7px] mt-4">
                    {slice.map(n => { const st = stateOf(cur, n); const dis = !board || ['sold', 'pending', 'mine'].includes(st); return (
                      <button key={n} disabled={dis} onClick={() => toggleNum(n)}
                        className={`tile min-h-[48px] rounded-[11px] py-3 px-0.5 font-extrabold text-[13px] border transition active:scale-90 hover:-translate-y-px ${sel.has(n) ? 'tile-pop ' : ''}${sel.has(n) ? 'bg-gradient-to-br from-[#ffe89a] to-[#b8860b] text-[#1c1300] border-[#ffe89a] shadow-[0_6px_18px_rgba(245,197,66,.35)]' :
                          st === 'sold' ? 'bg-[#2a1414] text-[#8a5a5a] line-through border-transparent cursor-not-allowed' :
                          st === 'pending' ? 'bg-[#33270c] text-[#ffb020] border-transparent cursor-not-allowed' :
                          st === 'mine' ? 'bg-[#0f2e1e] text-[#35e08a] border-[#35e08a] cursor-not-allowed' :
                          'bg-[#1d190f] text-[#e9dcbc] border-[rgba(245,197,66,.18)] hover:border-[#f5c542]'}`}>{pad(n)}</button>); })}
                  </div>
                  <div className="flex items-center justify-between gap-2.5 my-4 text-[#b8ab8d] text-[13px] font-bold">
                    <button className={`${ghost} !min-h-[44px] !px-4 !py-2.5 text-sm`} onClick={() => setPage(p => Math.max(0, p - 1))}>←</button>
                    <span>Page {Math.min(page, pages - 1) + 1} / {pages} · {fmt(list.length)} numbers</span>
                    <button className={`${ghost} !min-h-[44px] !px-4 !py-2.5 text-sm`} onClick={() => setPage(p => Math.min(pages - 1, p + 1))}>→</button>
                  </div>
                </div>
              </div>
              <aside className={panel}>
                <h3 className="text-[18px] leading-snug font-bold tracking-[-.01em]">Your tickets</h3>
                <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mt-4 mb-2">Quantity (Quick Pick)</label>
                <div className="flex items-center gap-3">
                  <button className="w-[42px] h-[42px] rounded-xl bg-[#241d10] text-[#ffdf8a] text-xl border border-[rgba(245,197,66,.25)]" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
                  <b className="text-xl min-w-[28px] text-center">{qty}</b>
                  <button className="w-[42px] h-[42px] rounded-xl bg-[#241d10] text-[#ffdf8a] text-xl border border-[rgba(245,197,66,.25)]" onClick={() => setQty(q => Math.min(20, q + 1))}>+</button>
                  <button className={`${ghost} !min-h-[44px] !px-4 !py-2.5 text-sm`} onClick={quickPick}>🔀 Shuffle</button>
                </div>
                <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mt-4 mb-2">{t.selected} numbers</label>
                <div className="flex gap-2 flex-wrap">{selArr.length ? selArr.map(n => <button key={n} className={chip(true)} onClick={() => toggleNum(n)}>#{pad(n)} ✕</button>) : <span className="text-[#b8ab8d] text-sm">None yet — tap a number</span>}</div>
                <div className="mt-3"><Summary /></div>
                <button className={`${btn} w-full mt-3`} disabled={!currentOpen || !selArr.length} onClick={() => { setStep(1); setErr(''); go('checkout'); }}>{currentOpen ? 'Continue to Checkout →' : t.salesSoon}</button>
                <button className={`${ghost} w-full mt-2.5`} onClick={share}>↗ Share with friends</button>
                <p className="text-[#b8ab8d] text-xs leading-relaxed mt-3.5">Winner verified by phone + ID · 18+ only</p>
              </aside>
            </div>
            {currentOpen && selArr.length > 0 && (
              <div className="sheet-in fixed left-3 right-3 bottom-[calc(92px+env(safe-area-inset-bottom))] md:left-auto md:right-8 md:bottom-6 z-[55] bg-[rgba(20,17,11,.96)] backdrop-blur border border-[rgba(245,197,66,.5)] rounded-3xl p-4 flex gap-3 items-center justify-between shadow-2xl mt-4">
                <div><b>{selArr.length}</b> tickets · <b className="text-[#ffdf8a]">ETB {fmt(L.price * selArr.length)}</b></div>
                <button className={`${btn} !px-5 !py-3 text-sm`} onClick={() => { setStep(1); go('checkout'); }}>{t.checkout}</button>
              </div>
            )}
          </section>
        )}

        {screen === 'checkout' && (
          <section className="anim-fade">
            <div className="py-5"><button className={`${ghost} !min-h-[44px] !px-4 !py-2.5 text-sm`} onClick={() => go('detail')}>← {t.back}</button>
              <h2 className="text-[clamp(32px,7vw,54px)] uppercase tracking-tight font-black mt-3.5">Checkout</h2></div>
            <div className="flex gap-2 my-5">{['1 · Your Info', '2 · Payment', '3 · Confirm'].map((s, i) => (
              <div key={s} className={`flex-1 text-center py-3 px-1 rounded-xl border text-xs font-extrabold ${step === i + 1 ? 'bg-gradient-to-br from-[#ffdf8a] to-[#b8860b] text-[#1c1300] border-transparent' : step > i + 1 ? 'text-[#35e08a] border-[rgba(53,224,138,.5)] bg-white/[.03]' : 'bg-white/[.03] border-white/10 text-[#b8ab8d]'}`}>{s}</div>
            ))}</div>
            {!currentOpen && <div className="mb-4 border border-[rgba(245,197,66,.5)] bg-[rgba(245,197,66,.08)] rounded-2xl px-4 py-3 text-sm"><b className="text-[#ffdf8a]">{t.nextDrawSoon}.</b> <span className="text-[#b8ab8d]">{t.salesOpeningSoon} — checkout is closed. Do not pay yet.</span></div>}
            <div className="grid md:grid-cols-[1.25fr_.75fr] gap-5 md:gap-6 items-start">
              <div key={step} className={`${panel} step-in`}>
                {step === 1 && (<div><h3 className="text-[18px] leading-snug font-bold tracking-[-.01em]">Who is playing?</h3>
                  <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mt-4 mb-2">Full name</label>
                  <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Full name" autoComplete="name" />
                  <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mt-4 mb-2">Phone (ticket by SMS)</label>
                  <input className={inp} value={phone} onChange={e => setPhone(e.target.value)} placeholder="+251 9XX XXX XXX" inputMode="tel" autoComplete="tel" />
                  <div className="text-[#ff5a5a] text-sm mt-1.5 min-h-4">{err}</div>
                  <button className={`${btn} w-full`} onClick={() => {
                    if (name.trim().length < 3) return setErr('Please enter your full name.');
                    if (!validPhone(phone)) return setErr('Enter a valid Ethiopian phone number.');
                    setErr(''); setStep(2);
                  }}>Continue to Payment →</button></div>)}
                {step === 2 && (<div><h3 className="text-[18px] leading-snug font-bold tracking-[-.01em]">Pay, then send proof</h3>
                  <p className="text-[#b8ab8d] text-sm mt-2 leading-relaxed"><b className="text-[#ffdf8a]">1.</b> Pay <b className="text-[#ffdf8a]">ETB {fmt(L.price * selArr.length)}</b> with telebirr or CBE Birr to the receiver account below.<br/><b className="text-[#ffdf8a]">2.</b> Paste the payment SMS/message <i>or</i> upload a screenshot.<br/><b className="text-[#ffdf8a]">3.</b> We check it against our account and approve manually. Your ticket is confirmed only after approval.</p>
                  <div className="grid gap-2.5 mt-4">{payMethods.map(p => (
                    <button key={p.id} onClick={() => setPay(p.id)} className={`flex gap-3.5 items-center text-left w-full p-4 rounded-2xl border ${pay === p.id ? 'border-[#f5c542] bg-[#241b08]' : 'bg-white/[.03] border-white/10'}`}>
                      <span className="w-[46px] h-[46px] rounded-xl grid place-items-center font-black text-white shrink-0" style={{ background: p.c }}>{p.ic}</span>
                      <span className="min-w-0"><b>{p.label || p.id}</b><small className="block text-[#b8ab8d] break-all">{p.receiverAccount ? `Pay to: ${p.receiverAccount}` : 'Receiver account not set yet — admin must add it. Do not pay yet.'}</small></span>
                      <span className="ml-auto text-[#ffdf8a] font-black">{pay === p.id ? '●' : '○'}</span></button>
                  ))}</div>
                  {selectedPay?.receiverAccount && <button className={`${ghost} !px-4 !py-2.5 text-sm mt-3`} onClick={() => { navigator.clipboard?.writeText(selectedPay.receiverAccount); showToast('Receiver account copied'); }}>Copy receiver account</button>}
                  <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mt-5 mb-2">Paste payment SMS / message</label>
                  <textarea className={`${inp} min-h-[110px]`} value={evidenceText} onChange={e => setEvidenceText(e.target.value)} placeholder="Paste the telebirr / CBE payment confirmation message here…" />
                  <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mt-4 mb-2">Or upload payment screenshot</label>
                  <input type="file" accept="image/*" onChange={onEvidenceFile} className="w-full text-sm text-[#b8ab8d] file:mr-3 file:bg-[#241d10] file:text-[#ffdf8a] file:border file:border-[rgba(245,197,66,.4)] file:rounded-xl file:px-4 file:py-2.5 file:font-extrabold" />
                  {evidenceImg && <div className="mt-3 flex items-center gap-3"><img src={evidenceImg.dataUrl} alt="Payment screenshot preview" className="w-16 h-16 object-cover rounded-xl border border-[rgba(245,197,66,.4)]" /><span className="text-sm text-[#b8ab8d] break-all">{evidenceImg.name}</span><button className="text-[#ff5a5a] font-extrabold" onClick={() => setEvidenceImg(null)}>Remove</button></div>}
                  <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mt-4 mb-2">Transaction reference (if you have it)</label>
                  <input className={inp} value={txnRef} onChange={e => setTxnRef(e.target.value)} placeholder="Transaction reference" />
                  <div className="text-[#ff5a5a] text-sm mt-1.5 min-h-4">{err}</div>
                  <button className={`${btn} w-full mt-3`} disabled={!canSubmitPayment} onClick={() => { setErr(''); setStep(3); }}>{selectedPay?.receiverAccount ? 'Review & Submit for Approval →' : 'Receiver Account Not Set Yet'}</button>
                  {!selectedPay?.receiverAccount && <p className="text-[#ffdf8a] text-sm mt-2">Admin: set the receiver account for {selectedPay?.label || 'this method'} in the backend config to open manual payments.</p>}
                </div>)}
                {step === 3 && (<div><h3 className="text-[18px] leading-snug font-bold tracking-[-.01em]">✅ Review before submitting</h3>
                  <div className="my-2.5"><Summary />
                    {[['Player', name], ['Phone', mask(phone)], ['Pay with', selectedPay?.label || pay], ['Receiver', selectedPay?.receiverAccount || 'Not set'], ['Proof', evidenceImg ? `Screenshot: ${evidenceImg.name}` : evidenceText.trim() ? 'Pasted payment message' : 'Transaction reference'], ['Reference', txnRef.trim() || 'From payment proof']].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 py-3 border-b border-dashed border-[rgba(245,197,66,.18)] text-[#b8ab8d]"><span>{k}</span><b className="text-[#fff8e7] text-right break-all">{v}</b></div>
                    ))}</div>
                  <p className="text-[#b8ab8d] text-sm leading-relaxed">After submitting, status will be <b className="text-[#ffdf8a]">Pending manual approval</b>. We compare your proof with the money received in our account. Numbers are confirmed only after approval.</p>
                  <div className="text-[#ff5a5a] text-sm mt-1.5 min-h-4">{err}</div>
                  <button className={`${btn} w-full mt-3`} disabled={busy || !canSubmitPayment} onClick={placeOrder}>{busy ? 'Submitting…' : 'Submit for Manual Approval'}</button>
                </div>)}
                {step === 4 && (orderStatus === 'CONFIRMED' ? (<div><h3 className="text-[28px] font-black">🎉 You&apos;re in!</h3>
                  <p className="text-[#b8ab8d] my-2 mb-4">Payment approved. Tickets confirmed and saved here. Good luck!</p>
                  {bought.map(x => <TicketCard key={x.no} x={x} />)}
                  <div className="flex gap-2.5 flex-wrap mt-2"><button className={btn} onClick={() => { setShown(null); go('tickets'); }}>View My Tickets</button>
                  <button className={ghost} onClick={share}>↗ Share</button></div></div>)
                : (<div><h3 className="text-[28px] font-black">⏳ Pending manual approval</h3>
                  <p className="text-[#b8ab8d] my-2 mb-4">We received your payment proof for {bought.map(x => '#' + pad(x.no)).join(' ')}. We will check it against our account and approve manually. <b className="text-[#ffdf8a]">Your ticket is not confirmed yet</b> — it becomes confirmed only after approval.</p>
                  <div className="flex gap-2 flex-wrap">{bought.map(x => <span key={x.no} className="border border-[rgba(245,197,66,.55)] text-[#ffdf8a] font-black px-3.5 py-2 rounded-full">#{pad(x.no)} · Pending</span>)}</div>
                  <div className="flex gap-2.5 flex-wrap mt-5"><button className={btn} onClick={() => { setShown(null); go('tickets'); }}>View My Tickets</button>
                  <button className={ghost} onClick={() => go('home')}>Back Home</button></div></div>))}
              </div>
              <aside className={panel}><h3 className="text-[18px] leading-snug font-bold tracking-[-.01em]">Order summary</h3><div className="mt-2"><Summary /></div></aside>
            </div>
          </section>
        )}

        {screen === 'tickets' && (
          <section className="anim-fade py-8 md:py-12">
            <p className="text-[#f5c542] tracking-[.22em] text-[11px] leading-relaxed font-bold">🎟 {t.myTickets.toUpperCase()}</p>
            <h2 className="text-[clamp(30px,6vw,52px)] uppercase tracking-tight font-black">Your luck, saved</h2>
            <div className={`${panel} my-4`}>
              <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mb-2">Find tickets by phone</label>
              <div className="flex gap-2 flex-wrap">
                <input className={`${inp} flex-1 min-w-[180px] !w-auto`} value={lookup} onChange={e => setLookup(e.target.value)} placeholder="+251 9XX XXX XXX" inputMode="tel" />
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
                  showToast(f.length ? `🎟 ${f.length} ticket(s) found` : 'No tickets for that phone');
                }}>{t.find}</button>
              </div><div className="text-[#ff5a5a] text-sm mt-1.5">{err}</div>
            </div>
            {!shown && pending.length > 0 && <div className="mb-4"><h3 className="font-extrabold mb-2">⏳ Pending manual approval</h3>
              {pending.map((x,i) => <div key={'p'+x.no+i} className="border border-[rgba(245,197,66,.4)] rounded-3xl p-4 mb-2.5 flex justify-between gap-3 flex-wrap"><span><b className="text-[#ffdf8a]">#{pad(x.no)}</b> · {(lots[x.lot]||EMPTY_LOT).name}</span><span className="text-[#ffdf8a] text-sm font-extrabold">Pending manual approval — not confirmed yet</span></div>)}
            </div>}
            {(shown ?? tickets).length ? (shown ?? tickets).map((x, i) => <TicketCard key={x.lot + '-' + x.no + '-' + i} x={x} />) : (
              <div className={`${panel} text-center !p-10`}><div className="text-5xl">🎟</div><h3 className="font-extrabold mt-2">No tickets yet</h3>
                <p className="text-[#b8ab8d] my-2 mb-4">Your lucky numbers will appear here.</p>
                <button className={btn} onClick={() => openDetail(0)}>{soon ? t.viewCars : 'Buy Your First Ticket'}</button></div>
            )}
          </section>
        )}

        {screen === 'winners' && (
          <section className="anim-fade py-8 md:py-12">
            <p className="text-[#f5c542] tracking-[.22em] text-[11px] leading-relaxed font-bold">🏆 {t.winners.toUpperCase()}</p>
            <h2 className="text-[clamp(30px,6vw,52px)] uppercase tracking-tight font-black">Hall of fame</h2>
            <p className="text-[#b8ab8d] leading-relaxed max-w-2xl mt-3 mb-7">Phone numbers are masked for privacy. Every winner verified by phone + ID before handover.</p>
            {winnersList.length ? winnersList.map((w,i) => <Winner key={w.no} w={w} d={i*90} />) : <div className={`${panel} text-center text-[#b8ab8d]`}>No winners yet — the first winner will appear here after the official draw.</div>}
            <button className={`${btn} mt-3`} onClick={openDrawInfo}>{soon ? t.drawInfo : t.watch}</button>
          </section>
        )}

        {screen === 'profile' && (
          <section className="anim-fade py-8 md:py-12">
            <p className="text-[#f5c542] tracking-[.22em] text-[11px] leading-relaxed font-bold">👤 {t.profile.toUpperCase()}</p>
            <h2 className="text-[clamp(30px,6vw,52px)] uppercase tracking-tight font-black mb-4">Your account</h2>
            <div className="grid md:grid-cols-2 gap-5 items-start">
              <div className={panel}>
                <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mb-2">Full name</label>
                <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Full name" />
                <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mt-4 mb-2">Phone</label>
                <input className={inp} value={phone} onChange={e => setPhone(e.target.value)} placeholder="+251 9XX XXX XXX" inputMode="tel" />
                <label className="text-[11px] font-bold tracking-[.14em] text-[#b8ab8d] uppercase leading-relaxed block mt-4 mb-2">Language</label>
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
                <div className="text-[#b8ab8d] mt-2">{favs.size ? [...favs].map(i => <div key={i}>♥ {(lots[i] || EMPTY_LOT).name}</div>) : 'No favourites yet — tap ♡ on a car.'}</div>
                <h3 className="font-extrabold mt-5">🎟 Your stats</h3>
                <div className="text-[#b8ab8d] mt-2 leading-loose">Tickets owned: <b className="text-[#ffdf8a]">{tickets.length}</b><br />
                  Total played: <b className="text-[#ffdf8a]">ETB {fmt(tickets.reduce((s, x) => s + (lots[x.lot] || EMPTY_LOT).price, 0))}</b></div>
              </div>
            </div>
          </section>
        )}

        <footer className="border-t border-white/10 py-10 pb-6 text-[#b8ab8d] text-sm leading-relaxed mt-4 space-y-1">
          <b className="text-[#ffdf8a]">GECH CAR EQUB</b> · Bole, Addis Ababa · Live car draw · Ethiopia<br />
          18+ only. Play responsibly. Winner verified by phone + ID.<br />
          telebirr · CBE Birr · {soon ? 'የሚቀጥለው እጣ ቀን በቅርቡ ይገለጻል' : 'መኪናውን ዛሬ ሌሊት ያሸንፉ'}
        </footer>
      </main>

      <nav className="md:hidden fixed left-3 right-3 z-[60] bg-[rgba(18,15,9,.96)] backdrop-blur-xl border border-[rgba(245,197,66,.3)] rounded-[26px] grid grid-cols-5 p-1.5 shadow-2xl" style={{bottom:"calc(10px + env(safe-area-inset-bottom))"}}>
        {[['home', '⌂', t.home], ['detail', '🎟', t.buy], ['tickets', '🎫', t.tickets], ['winners', '🏆', t.winners], ['profile', '👤', t.profile]].map(([s, ic, label]) => (
          <button key={s} onClick={() => s === 'detail' ? openDetail(cur) : go(s)}
            className={`nav-btn min-h-[58px] text-[11px] leading-tight font-bold py-2 px-0.5 rounded-[20px] touch-manipulation active:scale-95 transition ${screen === s || (s === 'detail' && screen === 'checkout') ? 'bg-[rgba(245,197,66,.22)] text-[#ffdf8a]' : 'text-[#b8ab8d]'}`}>
            <span className="block text-xl leading-none mb-1">{ic}</span>{label}</button>
        ))}
      </nav>

      {draw && (() => {
        const lot = lots.find(x => x.id === draw.lotteryId) || featured;
        const remaining = lot.remaining ?? Math.max(0, lot.total - lot.sold);
        const pct = lot.total ? Math.round(lot.sold / lot.total * 100) : 0;
        const when = lot.drawAt ? new Date(lot.drawAt).toLocaleString('en-GB', { timeZone: 'Africa/Addis_Ababa', dateStyle: 'medium', timeStyle: 'short' }) + ' EAT' : '—';
        const closes = lot.salesCloseAt ? new Date(lot.salesCloseAt).toLocaleString('en-GB', { timeZone: 'Africa/Addis_Ababa', hour: 'numeric', minute: '2-digit' }) + ' EAT' : null;
        const winner = winnersList.find(w => w.car === lot.name);
        const drawPast = lot.drawAt && new Date(lot.drawAt) <= new Date();
        const lotOpen = lotSalesOpen(lot);
        return (
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur grid items-end md:place-items-center p-0 md:p-4" onClick={()=>setDraw(null)}>
          <div onClick={e=>e.stopPropagation()} className="sheet-in max-w-[560px] w-full mx-auto text-center border border-white/15 rounded-t-[28px] md:rounded-[28px] px-5 md:px-7 pt-4 pb-[calc(28px+env(safe-area-inset-bottom))] md:py-8 relative overflow-hidden max-h-[94dvh] overflow-y-auto"
            style={{ background: 'radial-gradient(500px 300px at 50% 0,rgba(245,197,66,.25),transparent),#12100a' }}>
            <div className="md:hidden w-12 h-1.5 bg-white/25 rounded-full mx-auto mb-3"/>
            <p className="text-[#f5c542] tracking-[.22em] text-[11px] leading-relaxed font-bold">{lotOpen ? (isDrawLive(lot) ? '● LIVE NOW' : `● LIVE ${drawWhenLabel(lot).toUpperCase()} EAT`) : `● ${t.nextDrawSoon.toUpperCase()}`}{lot.location ? ` · ${lot.location.toUpperCase()}` : ''}</p>
            <h2 className="text-[32px] md:text-[38px] uppercase tracking-tight font-black mt-1.5 leading-none">{lot.name}</h2>
            <p className="text-[#b8ab8d] text-sm mt-1.5">{lot.spec}{lotOpen && lot.tag ? ` · ${lot.tag}` : ''}{lotOpen && lot.status ? ` · ${lot.status}` : ` · ${t.salesOpeningSoon}`}</p>

            {lotOpen && <p className="text-[11px] tracking-[.22em] font-bold text-[#b3aa99] mt-6">COUNTDOWN TO THE DRAW</p>}
            {lotOpen ? (
            <div className="flex gap-2 justify-center mt-2">
              {cd.map((v,i) => (
                <div key={i} className="w-[68px] h-[64px] rounded-[20px] grid place-items-center bg-white/[.03] border border-[rgba(245,197,66,.55)]">
                  <div><b key={v} className="cd-num text-[28px] text-white block leading-none tabular-nums">{v}</b><span className="text-[9px] tracking-[.2em] text-[#b3aa99] font-black">{['HOURS','MINS','SECS'][i]}</span></div>
                </div>
              ))}
            </div>
            ) : (
              <p className="playful uppercase text-white text-[22px] leading-tight mt-6 px-2 text-balance">{t.nextDrawSoon}</p>
            )}
            <p className="text-[#b8ab8d] text-sm mt-2">{lotOpen ? <>Draw: <b className="text-[#ffdf8a]">{when}</b>{closes ? <> · Sales close {closes}</> : null}</> : <>{t.salesOpeningSoon} — checkout is closed. Do not pay yet.</>}</p>

            <div className="grid grid-cols-4 gap-2 mt-4">
              {[[`ETB ${fmt(lot.price)}`,'Ticket'],[`${fmt(lot.sold)} / ${fmt(lot.total)}`,'Sold'],[fmt(remaining),'Remaining'],[fmt(lot.part),'Players']].map(([v,k])=>(
                <div key={k} className="bg-white/[.03] border border-white/10 rounded-2xl px-1 py-3">
                  <b className="text-[#ffdf8a] text-[13px] md:text-[15px] block tabular-nums">{v}</b>
                  <span className="text-[10px] tracking-widest text-[#b8ab8d] font-extrabold uppercase">{k}</span>
                </div>
              ))}
            </div>
            <div className="h-[9px] bg-[#26200f] rounded-full overflow-hidden mt-2.5"><i className="block h-full bg-gradient-to-r from-[#b8860b] to-[#fff0b3] transition-all duration-1000" style={{width:pct+'%'}}/></div>
            <p className="text-[#b3aa99] text-xs mt-1">{pct}% filled</p>

            <div className="w-[132px] h-[132px] mx-auto my-5 rounded-full border-2 border-[rgba(245,197,66,.4)] grid place-items-center relative" style={{ animation: 'spinSlow 14s linear infinite' }}>
              <div className="absolute inset-2.5 rounded-full border border-dashed border-[rgba(245,197,66,.6)]" />
              <div className="text-center" style={{ animation: 'spinSlow 14s linear infinite reverse' }}>
                <div className="text-[38px] font-black tracking-widest text-[#ffdf8a] leading-none">{winner ? pad(winner.no) : '····'}</div>
                <div className="text-[9px] tracking-[.24em] text-[#b3aa99] font-black mt-1">{winner ? 'WINNING NUMBER' : 'WINNING NUMBER'}</div>
              </div>
            </div>
            <p className="text-[#b8ab8d] text-sm -mt-1">{winner ? `🏆 ${winner.n} won with #${pad(winner.no)}` : lotOpen ? 'The winning number will appear here at the draw.' : 'The winning number will appear here after the official draw.'}</p>

            <div className="text-left bg-white/[.03] border border-white/10 rounded-3xl p-4 mt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold">🎟 My numbers</h3>
                <span className="text-[#b3aa99] text-xs font-bold">{draw.myNumbers?.length ? `${draw.myNumbers.length} ticket${draw.myNumbers.length>1?'s':''} · ETB ${fmt(lot.price * draw.myNumbers.length)}` : ''}</span>
              </div>
              {draw.myLoading ? <p className="text-[#b8ab8d] text-sm mt-2">Loading your numbers…</p>
              : draw.myNumbers?.length ? (
                <div className="flex gap-2 flex-wrap mt-3">
                  {draw.myNumbers.map(n => <span key={n} className="bg-gradient-to-br from-[#ffe89a] to-[#b8860b] text-[#1c1300] font-black px-3.5 py-2 rounded-full text-sm tabular-nums">#{pad(n)}</span>)}
                </div>
              ) : (
                <div className="mt-2">
                  <p className="text-[#b8ab8d] text-sm">{lotOpen ? 'You have no tickets yet for this draw.' : 'No tickets yet — sales have not opened.'}</p>
                  <div className="flex gap-2 flex-wrap mt-3">
                    <button className={`${btn} !px-4 !py-3 text-sm flex-1`} onClick={() => { setDraw(null); openDetail(Math.max(0, lots.findIndex(x=>x.id===lot.id))); }}>{lotOpen ? `Buy Ticket — ETB ${fmt(lot.price)}` : t.viewCars}</button>
                    <button className={`${ghost} !min-h-[52px] !px-4 !py-3 text-sm`} onClick={() => { setDraw(null); go('tickets'); }}>Find My Tickets</button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex gap-2.5 justify-center flex-wrap">
              {lotOpen && lot.streamUrl && <a className={btn} href={lot.streamUrl} target="_blank" rel="noreferrer">▶ Watch Stream</a>}
              <button className={ghost} onClick={() => setDraw(null)}>Close</button>
            </div>
          </div>
        </div>); })()}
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

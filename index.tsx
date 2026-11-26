import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { getLastOrder, saveOrder } from "@/lib/orders.functions";
import { toast, Toaster } from "sonner";
import logo from "@/assets/logo.png.asset.json";
import veggies from "@/assets/veggies.png.asset.json";
import qr from "@/assets/qr.png.asset.json";
import { CATEGORIES, PRODUCTS, UNITS, buildOrderText, tomorrow, type Line } from "@/lib/order";

const PHONE = "02-22935187";
const LINE_ID = "@koa1650d";
const LINE_URL = "https://line.me/R/ti/p/%40koa1650d";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "北極行｜新鮮蔬果 食材配送・餐飲店家線上叫貨" },
      { name: "description", content: "每日清晨現批發貨，品項齊全、準時送達。手機 30 秒選好品項，一鍵送出叫貨單。" },
      { property: "og:title", content: "北極行｜新鮮蔬果 食材配送" },
      { property: "og:description", content: "專為餐飲店家打造的省心叫貨夥伴，每日清晨現批直送。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const C = "自訂:";
type Sel = { qty: number; unit: string; note: string; open: boolean };

async function copy(text: string, msg: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(msg);
  } catch {
    toast.error("複製失敗，請長按手動複製");
  }
}

const btn = "inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 font-bold transition active:scale-95";

function Index() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("全部");
  const [sel, setSel] = useState<Record<string, Sel>>({});
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState({ store: "", phone: "", date: tomorrow(), note: "" });

  const [lookup, setLookup] = useState("");
  const [busy, setBusy] = useState(false);
  const loadLast = async () => {
    const name = lookup.trim();
    if (!name) { toast.error("請輸入店家名稱"); return; }
    setBusy(true);
    try {
      const last = await getLastOrder({ data: { store: name } });
      if (!last) { toast.error(`找不到「${name}」的叫貨紀錄，請確認名稱與上次相同`); return; }
      setSel(Object.fromEntries(last.items.filter((i) => i.id.startsWith(C) || PRODUCTS.some((p) => p.id === i.id)).map((i) => [i.id, { qty: i.qty, unit: i.unit, note: i.note, open: !!i.note }])));
      setInfo({ store: last.store, phone: last.phone, note: last.note, date: tomorrow() });
      toast.success(`已帶入 ${last.store} ${new Date(last.at).toLocaleDateString("zh-TW")} 的叫貨，可再調整數量`);
    } catch { toast.error("讀取失敗，請稍後再試"); } finally { setBusy(false); }
  };
  const [sending, setSending] = useState(false);
  const submit = async () => {
    if (!info.store.trim()) { toast.error("請先填寫店家/客戶名稱"); return; }
    const items = Object.entries(sel).filter(([, x]) => x.qty > 0).map(([id, x]) => ({ id, qty: x.qty, unit: x.unit, note: x.note.trim() }));
    setSending(true);
    try {
      await saveOrder({ data: { store: info.store.trim(), phone: info.phone, date: info.date, note: info.note, items } });
      setSel({}); setInfo({ store: "", phone: "", date: tomorrow(), note: "" }); setOpen(false);
      toast.success("叫貨單已送出！北極行已收到，謝謝您 🙏");
    } catch { toast.error("送出失敗，請稍後再試或直接打電話叫貨"); } finally { setSending(false); }
  };

  const list = PRODUCTS.filter((p) => (cat === "全部" || p.category === cat) && p.name.includes(q.trim()));
  const get = (id: string, unit: string): Sel => sel[id] ?? { qty: 0, unit, note: "", open: false };
  const upd = (id: string, unit: string, patch: Partial<Sel>) =>
    setSel((s) => ({ ...s, [id]: { ...get(id, unit), ...patch } }));

  const lines: Line[] = PRODUCTS.flatMap((p) => {
    const s = sel[p.id];
    return s && s.qty > 0 ? [{ name: p.name, qty: s.qty, unit: s.unit, note: s.note.trim() }] : [];
  });
  const customs = Object.entries(sel).filter(([id]) => id.startsWith(C));
  customs.forEach(([id, x]) => { if (x.qty > 0) lines.push({ name: id.slice(C.length), qty: x.qty, unit: x.unit, note: x.note.trim() }); });
  const [newName, setNewName] = useState("");
  const addCustom = () => {
    const n = newName.trim().slice(0, 40);
    if (!n) { toast.error("請輸入菜名"); return; }
    upd(C + n, "斤", { qty: Math.max(1, get(C + n, "斤").qty) });
    setNewName("");
    toast.success(`已加入「${n}」，可調整數量與單位`);
  };
  const text = useMemo(() => buildOrderText(info, lines), [info, lines]);

  const reset = () => {
    setSel({});
    setInfo({ store: "", phone: "", date: tomorrow(), note: "" });
    setOpen(false);
    toast("已清空，可以重新填寫");
  };

  return (
    <div className="min-h-screen bg-background pb-28 font-sans text-foreground">
      <Toaster position="top-center" />
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5">
          <a href="#top" className="flex items-center gap-2">
            <img src={logo.url} alt="北極行 Logo" className="h-11 w-11 shrink-0 rounded-full" />
            <span className="leading-tight">
              <b className="block text-lg text-brand">北極行</b>
              <span className="text-xs text-primary">新鮮蔬果 食材配送</span>
            </span>
          </a>
          <nav className="flex items-center gap-1.5 text-sm">
            <a href="#about" className="hidden rounded-2xl px-3 py-2 font-bold text-brand hover:bg-card sm:block">關於北極行</a>
            <a href="#order" className="rounded-2xl bg-primary px-3.5 py-2 font-bold text-primary-foreground shadow-soft">立即線上叫貨</a>
          </nav>
        </div>
      </header>

      <section id="top" className="relative overflow-hidden bg-hero-wash">
        <div aria-hidden className="pointer-events-none absolute inset-0 select-none text-5xl opacity-70">
          <span className="absolute left-[6%] top-8 rotate-[-12deg]">🥕</span>
          <span className="absolute right-[8%] top-12 rotate-12">🍅</span>
          <span className="absolute bottom-10 left-[10%]">🥬</span>
          <span className="absolute bottom-16 right-[12%] rotate-[-8deg]">🌽</span>
        </div>
        <div className="relative mx-auto max-w-3xl px-5 py-16 text-center sm:py-24">
          <img src={logo.url} alt="北極行白熊" className="mx-auto mb-4 h-28 w-28 rounded-full shadow-soft" />
          <span className="inline-block rounded-full bg-accent px-4 py-1 text-sm font-bold text-accent-foreground">每日清晨批發・新鮮蔬果直送</span>
          <h1 className="mt-5 text-3xl font-bold leading-snug text-brand sm:text-5xl">北極行｜<span className="text-primary">新鮮蔬果 食材配送</span></h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">每日清晨現批發貨，品項齊全、準時送達，專為餐飲店家打造的省心叫貨夥伴。</p>
          <div className="mx-auto mt-8 grid max-w-md gap-3 sm:max-w-none sm:grid-cols-3">
            <a href="#order" className={`${btn} bg-primary text-primary-foreground shadow-soft`}>🛒 立即線上叫貨</a>
            <a href={LINE_URL} target="_blank" rel="noreferrer" onClick={() => copy(LINE_ID, `已複製 LINE ID ${LINE_ID}`)} className={`${btn} bg-line text-line-foreground shadow-soft`}>💬 加 LINE 洽談 ({LINE_ID})</a>
            <a href={`tel:${PHONE.replace(/-/g, "")}`} className={`${btn} border-2 border-brand bg-background text-brand`}>📞 撥打電話 ({PHONE})</a>
          </div>
          <img src={veggies.url} alt="手繪水彩蔬果" className="mx-auto mt-10 w-full max-w-xl rounded-2xl" />
        </div>
      </section>

      <section id="about" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-14">
        <h2 className="text-center text-2xl font-bold text-brand sm:text-3xl">為什麼選擇北極行</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["🌅", "每日清晨現批直送", "當日最新鮮貨源，準時配送不耽誤備料。"],
            ["🧺", "全品項一站式購足", "葉菜、根莖、辛香料、菇菌、水果、餐飲食材一次齊全。"],
            ["📦", "規格彈性好配合", "箱裝、散斤、餐飲常用規格皆可依需求調配。"],
            ["📱", "手機 30 秒輕鬆叫貨", "免裝 App，點選數量一鍵送出叫貨單。"],
          ].map(([e, t, d]) => (
            <div key={t} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/25 text-2xl">{e}</div>
              <h3 className="mt-3 text-lg font-bold text-brand">{t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="order" className="scroll-mt-16 bg-card py-12">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="text-center text-2xl font-bold text-brand sm:text-3xl">線上叫貨單</h2>
          <p className="mx-auto mt-3 max-w-2xl rounded-2xl border border-accent bg-background p-3 text-center text-sm text-muted-foreground">
            💡 菜價均為每日批發時價，本系統專供快速填寫品項與數量，批發後直接發貨。
          </p>
          <div className="mx-auto mt-4 max-w-2xl rounded-2xl border-2 border-accent bg-accent/15 p-3">
            <p className="text-sm font-bold text-brand">🔁 老客戶快速叫貨：輸入店家名稱，帶入上次叫的品項</p>
            <div className="mt-2 flex gap-2">
              <input value={lookup} onChange={(e) => setLookup(e.target.value)} onKeyDown={(e) => e.key === "Enter" && loadLast()} placeholder="例如：阿明小吃" className="min-w-0 flex-1 rounded-2xl border-2 border-input bg-background px-4 py-2.5 outline-none focus:border-primary" />
              <button onClick={loadLast} disabled={busy} className="shrink-0 rounded-2xl bg-brand px-4 py-2.5 font-bold text-primary-foreground disabled:opacity-60">{busy ? "查詢中…" : "帶入上次"}</button>
            </div>
          </div>
          <div className="sticky top-[61px] z-20 -mx-4 mt-5 bg-card px-4 pb-3 pt-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 搜尋食材，例如：高麗菜" className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 outline-none focus:border-primary" />
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {CATEGORIES.map((c) => (
                <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-2xl px-4 py-2 text-sm font-bold ${cat === c ? "bg-brand text-primary-foreground" : "border border-border bg-background text-brand"}`}>{c}</button>
              ))}
            </div>
          </div>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p) => {
              const s = get(p.id, p.unit);
              const on = s.qty > 0;
              return (
                <div key={p.id} className={`rounded-2xl border-2 bg-background p-4 transition ${on ? "border-primary shadow-soft" : "border-border"}`}>
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{p.emoji}</span>
                    <div className="flex-1">
                      <b className="text-lg text-brand">{p.name}</b>
                      <div className="text-xs text-muted-foreground">{p.category}</div>
                    </div>
                    <select aria-label={`${p.name}單位`} value={s.unit} onChange={(e) => upd(p.id, p.unit, { unit: e.target.value })} className="rounded-2xl border border-input bg-card px-3 py-2">
                      {UNITS.map((u) => <option key={u}>{u}</option>)}
                    </select>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button aria-label="減少" onClick={() => upd(p.id, p.unit, { qty: Math.max(0, s.qty - 1) })} className="h-11 w-11 rounded-2xl border-2 border-brand text-xl font-bold text-brand">－</button>
                    <input inputMode="decimal" aria-label={`${p.name}數量`} value={s.qty || ""} placeholder="0" onChange={(e) => { const n = parseFloat(e.target.value); upd(p.id, p.unit, { qty: isNaN(n) || n < 0 ? 0 : n }); }} className="h-11 w-full flex-1 rounded-2xl border-2 border-input text-center text-lg font-bold outline-none focus:border-primary" />
                    <button aria-label="增加" onClick={() => upd(p.id, p.unit, { qty: s.qty + 1 })} className="h-11 w-11 rounded-2xl bg-primary text-xl font-bold text-primary-foreground">＋</button>
                  </div>
                  <button onClick={() => upd(p.id, p.unit, { open: !s.open })} className="mt-2 text-sm text-accent-foreground underline-offset-2 hover:underline">
                    {s.open ? "▲ 收起備註" : `▼ 單品備註${s.note ? "（已填）" : ""}`}
                  </button>
                  {s.open && (
                    <input value={s.note} onChange={(e) => upd(p.id, p.unit, { note: e.target.value })} placeholder="如：切洗、大小顆、熟度需求" className="mt-2 w-full rounded-2xl border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary" />
                  )}
                </div>
              );
            })}
            {list.length === 0 && <p className="col-span-full py-10 text-center text-muted-foreground">找不到這項食材，可在下方「自己加」新增 🙂</p>}
          </div>
          <div className="mt-6 rounded-2xl border-2 border-dashed border-primary bg-background p-4">
            <p className="font-bold text-brand">➕ 清單上沒有的菜？自己加</p>
            <div className="mt-2 flex gap-2">
              <input value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCustom()} placeholder="例如：山藥、九層塔" className="min-w-0 flex-1 rounded-2xl border-2 border-input bg-background px-4 py-2.5 outline-none focus:border-primary" />
              <button onClick={addCustom} className="shrink-0 rounded-2xl bg-primary px-4 py-2.5 font-bold text-primary-foreground">加入</button>
            </div>
            <div className="mt-3 grid gap-2">
              {customs.map(([id, x]) => (
                <div key={id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-2">
                  <b className="flex-1 text-brand">{id.slice(C.length)}</b>
                  <button aria-label="減少" onClick={() => upd(id, x.unit, { qty: Math.max(0, x.qty - 1) })} className="h-10 w-10 rounded-2xl border-2 border-brand font-bold text-brand">－</button>
                  <input inputMode="decimal" aria-label={`${id.slice(C.length)}數量`} value={x.qty || ""} placeholder="0" onChange={(e) => { const n = parseFloat(e.target.value); upd(id, x.unit, { qty: isNaN(n) || n < 0 ? 0 : n }); }} className="h-10 w-16 rounded-2xl border-2 border-input text-center font-bold" />
                  <button aria-label="增加" onClick={() => upd(id, x.unit, { qty: x.qty + 1 })} className="h-10 w-10 rounded-2xl bg-primary font-bold text-primary-foreground">＋</button>
                  <select aria-label="單位" value={x.unit} onChange={(e) => upd(id, x.unit, { unit: e.target.value })} className="rounded-2xl border border-input bg-background px-2 py-2">{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
                  <button aria-label="移除" onClick={() => setSel((s) => { const { [id]: _, ...r } = s; return r; })} className="px-2 text-muted-foreground">✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-5xl px-4 py-12">
        <div className="grid items-center gap-6 rounded-2xl border-2 border-brand bg-card p-6 sm:grid-cols-[1fr_auto]">
          <div>
            <div className="flex items-center gap-2"><img src={logo.url} alt="" className="h-12 w-12 rounded-full" /><b className="text-2xl text-brand">北極行</b></div>
            <p className="mt-1 font-bold text-primary">新鮮蔬果 食材配送</p>
            <p className="mt-4">📞 電話：<a className="font-bold text-brand" href={`tel:${PHONE.replace(/-/g, "")}`}>{PHONE}</a></p>
            <p className="mt-1">💬 LINE 官方帳號：<button className="font-bold text-brand" onClick={() => copy(LINE_ID, "已複製 LINE ID")}>{LINE_ID}</button></p>
          </div>
          <a href={LINE_URL} target="_blank" rel="noreferrer" className="mx-auto block rounded-2xl border-2 border-accent bg-background p-2 text-center text-xs text-muted-foreground"><img src={qr.url} alt="LINE QR Code" className="h-32 w-32" />掃描加 LINE</a>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">© 北極行 新鮮蔬果 食材配送</p>
      </footer>

      {lines.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <span className="font-bold text-brand">已選 <span className="text-primary">{lines.length}</span> 項食材</span>
            <button onClick={() => setOpen(true)} className={`${btn} flex-1 bg-primary text-primary-foreground shadow-soft`}>檢視並產生叫貨單</button>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 sm:items-center" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-background p-5 sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-brand">確認叫貨單</h3>
              <button aria-label="關閉" onClick={() => setOpen(false)} className="h-10 w-10 rounded-2xl bg-card text-xl">✕</button>
            </div>
            <div className="mt-4 grid gap-3">
              {([["store", "店家/客戶名稱", "text"], ["phone", "聯絡電話", "tel"], ["date", "希望到貨日期", "date"]] as const).map(([k, l, t]) => (
                <label key={k} className="text-sm font-bold text-brand">{l}{k === "store" && <span className="text-destructive"> *必填</span>}
                  <input type={t} value={info[k]} onChange={(e) => setInfo({ ...info, [k]: e.target.value })} className="mt-1 w-full rounded-2xl border-2 border-input px-4 py-2.5 font-normal text-foreground outline-none focus:border-primary" />
                </label>
              ))}
              <label className="text-sm font-bold text-brand">整單備註
                <textarea value={info.note} onChange={(e) => setInfo({ ...info, note: e.target.value })} rows={2} className="mt-1 w-full rounded-2xl border-2 border-input px-4 py-2.5 font-normal text-foreground outline-none focus:border-primary" />
              </label>
            </div>
            <pre className="mt-4 whitespace-pre-wrap rounded-2xl border border-border bg-card p-4 font-sans text-sm">{text}</pre>
            <div className="mt-4 grid gap-2">
              <button onClick={submit} disabled={sending} className={`${btn} bg-primary text-primary-foreground shadow-soft disabled:opacity-60`}>{sending ? "送出中…" : "✅ 送出叫貨單"}</button>
              <a href={LINE_URL} target="_blank" rel="noreferrer" className={`${btn} border-2 border-line text-primary`}>開啟 LINE 對話</a>
              <button onClick={reset} className={`${btn} text-muted-foreground`}>清空重填</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

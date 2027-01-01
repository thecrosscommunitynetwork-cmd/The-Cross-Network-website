// Magpye Map today: sign-ups, new members and social posts waiting, from the site's counts-only feed.
const FEED = "https://themagpyemap.co.uk/api/widget/today", ADMIN = "https://themagpyemap.co.uk/#admin";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, design: "rounded", ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

const TEAL = "#3FA7C2", INK = "#F4F6F8", INK25 = "#F4F6F840";
const S = system({ ground: "#111418", well: "#1B2229", ink: INK, gray: "#F4F6F8B3", accent: TEAL, muted: "#F4F6F89E" });
const { t, second, round, root } = S;
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };

// The feed's day is the UK day. Before the first load, or after midnight with no new load, today is 0.
const fresh = ctx => { const s = ctx.state; if (!s.at) return null; const shift = dayOf(ctx.now, "Europe/London") - dayOf(s.at, "Europe/London");
  if (shift <= 0) return s; const week = [...s.week.slice(Math.min(shift, 7)), ...Array(Math.min(shift, 7)).fill(0)]; return { ...s, week, signups: 0, members: 0 }; };
const weekSum = d => d.week.reduce((a, b) => a + b, 0);

// The motif: a magpie-wing strip of 7 days, today at the right. A day with none is a dot on the base line.
const bars = (d, w, h, ctx, labels) => { const max = Math.max(1, ...d.week), bw = Math.min(18, Math.floor(w / 7) - 8), gap = (w - 7 * bw) / 6, today = dayOf(ctx.now, "Europe/London");
  return ZStack({ width: w, label: count(weekSum(d), "sign-up") + " in the last 7 days, " + d.week[6] + " today" }, VStack({ spacing: 4, width: w },
    HStack({ spacing: gap, align: "bottom", height: h }, d.week.map((v, i) => ZStack({ align: "bottom", width: bw, height: h },
      Capsule({ fill: v > 0 ? TEAL : INK25, width: bw, height: Math.max(bw, (v / max) * h), accentable: i === 6 })))),
    labels ? HStack({ spacing: gap }, d.week.map((_, i) => t(sayDay(today - 6 + i, ctx.locale, { weekday: "narrow" }), 13, i === 6 ? "bold" : "regular", { color: i === 6 ? INK : S.muted, width: bw }))) : null)); };
const fact = (n, label, o = {}) => VStack({ align: "leading", spacing: 6, ...LEFT, ...o }, t(n, 20, "bold", { contentTransition: "numericText" }), second(label, 15));
const hero = (d, font = 48) => VStack({ align: "leading", spacing: 2 }, second("Sign-ups today", 15), t(d.signups, font, "bold", { contentTransition: "numericText", accentable: true }));
const stale = ctx => ctx.state.at && ctx.now - ctx.state.at > 2 * 30 * 60000;
const meta = (d, ctx) => stale(ctx) ? HStack({ spacing: 4 }, second("Checked", 15, { fixedSize: true }), Text({ date: d.at, style: "relative" }, { font: 15, color: S.gray })) : second(weekSum(d) + " this week · " + d.total + " in all", 15);

widget = {
  layout: 2,
  initialState: { at: 0, signups: 0, week: [0, 0, 0, 0, 0, 0, 0], members: 0, waiting: 0, total: 0 },
  refreshMinutes: 30,
  async load(ctx) {
    const r = await fetch(FEED);
    if (!r.ok) throw new Error("HTTP " + r.status + " for the Magpye Map counts: " + (await r.text()).slice(0, 200));
    const j = await r.json();
    if (!j || !Array.isArray(j.week) || j.week.length !== 7) throw new Error("The Magpye Map counts came back in an odd shape");
    Object.assign(ctx.state, { at: j.at || ctx.now, signups: j.signups || 0, week: j.week.map(n => +n || 0), members: j.members || 0, waiting: j.waiting || 0, total: j.total || 0 });
  },
  timeline(ctx) { const d = new Date(ctx.now); return [1, 2].map(i => ({ at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i).getTime() + 60000, state: {} })); },
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, d = fresh(ctx) || ctx.state, col = { ...root, align: "leading", spacing: 0 };
    const again = side => round("arrow-clockwise", "Refresh", "refresh", undefined, { frameAlign: side });
    const waiting = t(count(d.waiting, "post") + " waiting", 13, "semibold", { color: d.waiting ? TEAL : INK });
    if (f === "small") return VStack(col, hero(d), Spacer({ minLength: 0 }),
      VStack({ align: "leading", spacing: 6 }, second(count(d.members, "new member"), 13), waiting));
    if (f === "medium") return VStack(col,
      HStack({ align: "top", spacing: 12, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 0, ...LEFT }, hero(d)),
        VStack({ align: "trailing", spacing: 0 }, again("topTrailing"), bars(d, 154, 44, ctx, true))),
      Spacer({ minLength: 0 }),
      HStack({ spacing: 16, maxWidth: "infinity" }, second(count(d.members, "new member") + " today", 13, { fixedSize: true }), Spacer({ minLength: 0 }), waiting));
    const xl = f === "extraLarge", bh = xl ? 40 : 66;
    const top = [
      HStack({ height: 32, maxWidth: "infinity" }, t("Magpye Map", 17, "semibold", LEFT), again("trailing")),
      VStack({ align: "leading", spacing: 4, margin: { vertical: 16 } }, hero(d, xl ? 34 : 48), meta(d, ctx)),
      bars(d, W, bh, ctx, true),
      HStack({ spacing: 16, margin: { top: 16 }, maxWidth: "infinity" }, fact(d.members, "New members"), Link(ADMIN, fact(d.waiting, "Posts waiting", { padding: { trailing: 4 } })))];
    if (!xl) return VStack(col, ...top, Spacer({ minLength: 0 }));
    const today = dayOf(ctx.now, "Europe/London");
    const rh = Math.max(32, Math.floor((ctx.height - 40 - 287) / 7));
    return VStack(col, ...top, List({ id: "days", spacing: 0, margin: { top: 16 } },
      d.week.map((v, i) => 6 - i).map(back => HStack({ height: rh, maxWidth: "infinity" },
        t(back === 0 ? "Today" : sayDay(today - back, ctx.locale), 15, back === 0 ? "semibold" : "regular", LEFT),
        t(count(d.week[6 - back], "sign-up"), 15, "semibold", { color: d.week[6 - back] ? INK : S.muted, monospacedDigit: true })))));
  },
  lockScreen: {
    circular: ctx => { const d = fresh(ctx) || ctx.state; return VStack({ spacing: 0 }, Icon("users", { font: 17, label: "Sign-ups today" }), Text(String(d.signups), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const d = fresh(ctx) || ctx.state; return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("Magpye Map", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(count(d.signups, "sign-up") + " today", { font: 15, lineLimit: 1 }),
      Text(count(d.waiting, "post") + " waiting", { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const d = fresh(ctx) || ctx.state; return Text("Magpye: " + count(d.signups, "sign-up")); },
  },
};

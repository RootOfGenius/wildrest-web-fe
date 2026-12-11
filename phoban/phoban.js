// Trang phó bản: menu + Lò Rèn Bản Đồ (cùng luật với plugin KirBanDo) + bảng tra. Dữ liệu ở data.js (sinh từ config server).
"use strict";
const D = window.PHOBAN;

/* ---------- menu (giống trang chủ) ---------- */
const menuButton = document.querySelector(".menu-toggle");
const menu = document.getElementById("menu");
const closeMenu = () => {
  menuButton.setAttribute("aria-expanded", "false");
  menu.classList.remove("open");
};
menuButton.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") !== "true";
  menuButton.setAttribute("aria-expanded", String(open));
  menu.classList.toggle("open", open);
});
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("open")) {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".header")) closeMenu();
});
document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- tiện ích ---------- */
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr, wf) => {
  let s = 0;
  for (const x of arr) s += wf(x);
  let r = Math.random() * s;
  for (const x of arr) {
    r -= wf(x);
    if (r < 0) return x;
  }
  return arr[arr.length - 1];
};
const pickMap = (m) => pick(Object.keys(m), (k) => m[k]);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const so = (v) => String(Number.isInteger(v) ? v : v).replace(".", ",");
const MOD = Object.fromEntries(D.dong.map((d) => [d.id, d]));
const ORB = Object.fromEntries(D.ngoc.map((o) => [o.id, o]));
const COR = Object.fromEntries(D.dongMaHoa.map((c) => [c.id, c]));
const RAR = { thuong: "Thường", mathuat: "Ma Thuật", hiem: "Hiếm" };
const chu = (d, v) => d.f.replace("{v}", so(v));
const tenHiem = () => D.tenHiem.map((l) => l[R(0, l.length - 1)]).join(" ");

/* ---------- bản đồ ---------- */
let map,
  tierSel = 3,
  spent = {},
  logs = [],
  lastRes = null;

const counts = () => {
  let p = 0,
    s = 0;
  for (const m of map.mods) MOD[m.id].pre ? p++ : s++;
  return { p, s };
};
const rollV = (a) => (a[0] === a[1] ? a[0] : R(a[0], a[1]));
function addMod(over) {
  const cap = map.rarity === "mathuat" ? 1 : 3,
    c = counts(),
    kinds = [];
  if (c.p < cap) kinds.push(true);
  if (c.s < cap) kinds.push(false);
  kinds.sort(() => Math.random() - 0.5);
  for (const pre of kinds) {
    const cands = D.dong.filter((d) => d.pre === pre && d.min <= map.tier && !map.mods.some((m) => m.id === d.id));
    if (!cands.length) continue;
    const d = pick(cands, (x) => x.w);
    const maxT = Math.min(4, D.tranMuc[map.tier - 1] + (over ? 1 : 0));
    const tier = pick([1, 2, 3, 4].slice(0, maxT), (k) => D.tsMuc[k - 1]);
    map.mods.push({ id: d.id, tier, val: rollV(d.t[tier - 1]) });
    map.mods.sort((a, b) => (MOD[a.id].pre ? 0 : 1) - (MOD[b.id].pre ? 0 : 1));
    return true;
  }
  return false;
}
const rollN = (n, over) => {
  map.mods = [];
  for (let i = 0; i < n; i++) addMod(over);
};
const nMT = () => Number(pickMap(D.soDongMT));
const nHiem = () => Number(pickMap(D.soDongHiem));

function newMap(t, rar) {
  const g = D.goc;
  map = {
    tier: t,
    rarity: rar || pickMap(D.rot),
    identified: false,
    corrupted: false,
    mods: [],
    cor: null,
    imp: { tien: R(g.tien[0], g.tien[1]) + g["tien-moi-bac"] * (t - 1), quai: R(g.quai[0], g.quai[1]) + g["quai-moi-bac"] * (t - 1) },
    rname: tenHiem(),
  };
  if (map.rarity === "mathuat") rollN(nMT());
  if (map.rarity === "hiem") rollN(nHiem());
}

function why(id) {
  const m = map;
  if (m.corrupted && id !== "khainhan") return "Bản đồ đã Ma Hóa, không sửa được nữa.";
  if (id === "khainhan") return m.identified ? "Bản đồ đã được giám định." : null;
  if (id !== "mahoa" && !m.identified) return "Cần giám định bằng Ngọc Khai Nhãn trước.";
  switch (id) {
    case "diemlinh":
    case "detong":
      return m.rarity !== "thuong" ? "Chỉ dùng cho bản Thường. Dùng Ngọc Tịnh Hóa để về Thường." : null;
    case "luanhoi":
    case "thanghoa":
      return m.rarity !== "mathuat" ? "Chỉ dùng cho bản Ma Thuật." : null;
    case "khacan":
      return m.rarity !== "mathuat" ? "Chỉ dùng cho bản Ma Thuật. Bản Hiếm dùng Ngọc Thánh Ấn." : m.mods.length >= 2 ? "Bản Ma Thuật đã đủ 2 dòng." : null;
    case "honmang":
      return m.rarity !== "hiem" ? "Chỉ dùng cho bản Hiếm." : null;
    case "thanhan":
      return m.rarity !== "hiem" ? "Chỉ dùng cho bản Hiếm." : m.mods.length >= 6 ? "Bản Hiếm đã đủ 6 dòng." : null;
    case "tinhhoa":
      return m.rarity === "thuong" ? "Bản Thường không có dòng để xoá." : null;
    case "thiendinh":
      return !m.mods.length ? "Không có dòng nào để roll số." : null;
  }
  return null;
}

function use(id) {
  const r = why(id),
    o = ORB[id];
  if (r) return say(r, "bad");
  let t = "",
    bad = false;
  switch (id) {
    case "khainhan":
      map.identified = true;
      t = `Giám định: ${RAR[map.rarity]}, ${map.mods.length} dòng.`;
      break;
    case "diemlinh":
      map.rarity = "mathuat";
      rollN(nMT());
      t = `Lên Ma Thuật, ${map.mods.length} dòng.`;
      break;
    case "luanhoi":
      rollN(nMT());
      t = `Roll lại: ${map.mods.length} dòng mới.`;
      break;
    case "khacan":
      addMod();
      t = "Thêm 1 dòng.";
      break;
    case "thanghoa":
      map.rarity = "hiem";
      map.rname = tenHiem();
      addMod();
      t = `Lên Hiếm, giữ dòng cũ, giờ có ${map.mods.length} dòng.`;
      break;
    case "detong":
      map.rarity = "hiem";
      map.rname = tenHiem();
      rollN(nHiem());
      t = `Lên Hiếm, ${map.mods.length} dòng.`;
      break;
    case "honmang":
      map.rname = tenHiem();
      rollN(nHiem());
      t = `Roll lại: ${map.mods.length} dòng mới.`;
      break;
    case "thanhan":
      addMod();
      t = `Thêm 1 dòng, giờ có ${map.mods.length} dòng.`;
      break;
    case "tinhhoa":
      map.rarity = "thuong";
      map.mods = [];
      t = "Xoá hết dòng, về Thường.";
      break;
    case "thiendinh":
      for (const m of map.mods) m.val = rollV(MOD[m.id].t[m.tier - 1]);
      t = "Roll lại con số các dòng.";
      break;
    case "mahoa": {
      const k = pickMap(D.maHoa);
      map.corrupted = true;
      if (k === "hong") {
        t = "Hỏng: không có gì thay đổi.";
        bad = true;
      }
      if (k === "vo") {
        map.rarity = "thuong";
        map.mods = [];
        t = "Vỡ nát: mất hết dòng, về Thường.";
        bad = true;
      }
      if (k === "roll") {
        map.rarity = "hiem";
        map.rname = tenHiem();
        rollN(nHiem(), true);
        t = `Roll lại thành Hiếm ${map.mods.length} dòng.`;
      }
      if (k === "them") {
        map.cor = D.dongMaHoa[R(0, D.dongMaHoa.length - 1)];
        t = `Thêm dòng Ma Hóa: ${map.cor.f}.`;
      }
      t += " Bản đồ đã bị khoá.";
    }
  }
  spent[id] = (spent[id] || 0) + 1;
  logs.unshift({ o: o.ten.replace("Ngọc ", ""), t, bad });
  say(`${o.ten}: ${t}`, bad ? "bad" : "ok");
  lastRes = null;
  render(true);
}

function tong(real) {
  let q = 0,
    r = 0,
    p = map.imp.quai;
  if (real || map.identified)
    for (const m of map.mods) {
      const d = MOD[m.id];
      q += d.q[m.tier - 1];
      r += d.r[m.tier - 1];
      if (d.pack) p += m.val;
    }
  if (map.cor) {
    q += map.cor.q;
    r += map.cor.r;
  }
  if (!map.identified && map.rarity !== "thuong") q += D.chuaGiamDinh;
  return { q, r, p };
}
const tienPct = (s) => Math.round(((1 + map.imp.tien / 100) * (1 + s.p / 100) - 1) * 100);
const doKho = () => Math.min(21, map.mods.reduce((a, m) => a + m.tier, 0) + (map.cor ? 3 : 0));
function tenHien() {
  const m = map;
  if (!m.identified || m.rarity === "thuong") return [D.tenBanDo, ""];
  if (m.rarity === "mathuat") {
    const pre = m.mods.find((x) => MOD[x.id].pre),
      suf = m.mods.find((x) => !MOD[x.id].pre);
    return [`${D.tenBanDo}${pre ? " " + MOD[pre.id].adj : ""}${suf ? " " + MOD[suf.id].adj : ""}`, ""];
  }
  return [m.rname, D.tenBanDo];
}

function render(flash) {
  const m = map,
    [n1, n2] = tenHien(),
    s = tong(false);
  let h = `<div class="tt ${m.rarity}${flash ? " flash" : ""}"><div class="tt-head"><div class="tt-nm">${esc(n1)}</div>${n2 ? `<div class="tt-nm2">${esc(n2)}</div>` : ""}</div><div class="tt-body">`;
  h += `<div class="prop">Bậc bản đồ: <b>${m.tier}</b> · Độ hiếm: <b>${RAR[m.rarity]}</b></div>`;
  if (m.identified) {
    h += `<div class="prop">Số lượng đồ rơi: <b>+${s.q}%</b></div><div class="prop">Độ hiếm đồ rơi: <b>+${s.r}%</b></div><div class="prop">Số quái: <b>+${s.p}%</b></div><div class="prop">Tiền rơi: <b>+${tienPct(s)}%</b></div>`;
    h += `<div class="sep"></div><div class="ml imp">+${m.imp.tien}% tiền rơi</div><div class="ml imp">+${m.imp.quai}% số quái</div>`;
    if (m.mods.length) {
      h += '<div class="sep"></div>';
      for (const x of m.mods) {
        const d = MOD[x.id];
        h += `<div class="ml"><span>${esc(chu(d, x.val))}</span><small>${d.pre ? "Tiền tố" : "Hậu tố"} · mức ${x.tier} · +${d.q[x.tier - 1]}% SL · +${d.r[x.tier - 1]}% ĐH</small></div>`;
      }
    }
    if (m.cor) h += `<div class="ml cor"><span>${esc(m.cor.f)}</span><small>Ma Hóa · +${m.cor.q}% SL · +${m.cor.r}% ĐH</small></div>`;
    const k = doKho();
    h += `<div class="sep"></div><div class="hint">Độ khó</div><div class="danger" aria-label="Độ khó ${k} trên 21">${Array.from({ length: 21 }, (_, i) => `<i class="${i < k ? "on" : ""}"></i>`).join("")}</div>`;
  } else {
    if (m.rarity !== "thuong") h += `<div class="prop">Số lượng đồ rơi: <b>+${D.chuaGiamDinh}%</b> (chưa giám định)</div>`;
    if (m.cor) h += `<div class="sep"></div><div class="ml cor"><span>${esc(m.cor.f)}</span></div>`;
    h += `<div class="sep"></div><div class="cor">Chưa giám định</div><div class="hint">Dùng Ngọc Khai Nhãn để xem dòng. Vẫn chạy được, dòng ẩn vẫn có tác dụng.</div>`;
  }
  if (m.corrupted) h += `<div class="sep"></div><div class="cor"><b>Ma Hóa</b></div>`;
  h += `<div class="sep"></div><div class="hint">Cầm ngọc trên con trỏ rồi bấm vào bản đồ · PE dùng /bando</div></div></div>`;
  document.getElementById("tt").innerHTML = h;
  document.getElementById("orbs").innerHTML = D.ngoc
    .map((o) => {
      const r = why(o.id);
      return `<button type="button" class="orb${r ? " off" : ""}" style="--oc:${o.mau}" data-id="${o.id}" title="${esc(r || o.mo)}"><span class="gem"></span><span class="n">${esc(o.ten.replace("Ngọc ", ""))}${spent[o.id] ? ` ×${spent[o.id]}` : ""}</span><span class="p">${esc(o.mo)}</span></button>`;
    })
    .join("");
  document.getElementById("tiers").innerHTML =
    [1, 2, 3, 4, 5].map((t) => `<button type="button" aria-pressed="${t === tierSel}" data-t="${t}">Bậc ${t}</button>`).join("") +
    `<button type="button" class="button button-small" id="pick">Nhặt bản đồ</button>`;
  document.getElementById("log").innerHTML =
    logs
      .slice(0, 40)
      .map((l) => `<li><span class="o">${esc(l.o)}</span><span class="${l.bad ? "bad" : ""}">${esc(l.t)}</span></li>`)
      .join("") || "<li><span></span><span>Chưa có gì.</span></li>";
  const cnt = Object.values(spent).reduce((a, b) => a + b, 0);
  document.getElementById("spent").textContent = cnt ? `Đã dùng ${cnt} viên ngọc.` : "Chưa dùng viên ngọc nào.";
  renderRes();
}

/* ---------- chạy thử: cùng công thức với plugin ---------- */
function runOnce() {
  const s = tong(true),
    t = map.tier,
    k = 1 + s.q / 100,
    rr = 1 + s.r / 100,
    pk = 1 + s.p / 100,
    T = D.thuong;
  const ma = Math.round((T.maTinh[0] + T.maTinh[1] * t) * k * pk * (0.75 + Math.random() * 0.5));
  const tien = Math.round(T.tien * t * (1 + map.imp.tien / 100) * pk * (0.8 + Math.random() * 0.4));
  const n = Math.round((T.ngoc[0] + T.ngoc[1] * t) * k * pk * (0.6 + Math.random() * 0.8));
  const orbs = {},
    roi = D.ngoc.filter((o) => o.w > 0);
  for (let i = 0; i < n; i++) {
    const o = pick(roi, (x) => x.w * (x.w <= 60 ? rr : 1));
    orbs[o.id] = (orbs[o.id] || 0) + 1;
  }
  const maps = [];
  if (Math.random() < Math.min(T.bdCung[1], T.bdCung[0] * k)) maps.push(t);
  if (Math.random() < Math.min(T.bdThem[1], T.bdThem[0] * k)) maps.push(t);
  if (t < 5 && Math.random() < Math.min(T.bdLen[1], T.bdLen[0] * rr)) maps.push(t + 1);
  return { ma, tien, orbs, maps, hac: T.hac[t - 1], s };
}
function renderRes() {
  const el = document.getElementById("res");
  if (!lastRes) {
    el.innerHTML = '<span class="pb-spent">Chưa chạy lượt nào. Chạy thử tính cả dòng đang ẩn nếu bản đồ chưa giám định.</span>';
    return;
  }
  const r = lastRes,
    f = (x, d) => (r.avg ? x.toFixed(d) : x);
  const orbs =
    D.ngoc
      .filter((o) => r.orbs[o.id])
      .map((o) => `<span class="chip">${esc(o.ten.replace("Ngọc ", ""))} <b>${f(r.orbs[o.id], 2)}</b></span>`)
      .join("") || '<span class="pb-spent">không rơi ngọc</span>';
  const maps = r.avg
    ? `<span class="chip">Bản đồ cùng bậc <b>${r.mapSame.toFixed(2)}</b></span>${map.tier < 5 ? `<span class="chip">Bản đồ bậc ${map.tier + 1} <b>${r.mapUp.toFixed(2)}</b></span>` : ""}`
    : r.maps.length
      ? r.maps.map((t) => `<span class="chip">Bản đồ bậc <b>${t}</b></span>`).join("")
      : '<span class="pb-spent">không rơi bản đồ</span>';
  el.innerHTML = `<span class="pb-spent">${r.avg ? "Trung bình mỗi lượt (100 lượt)" : "Kết quả 1 lượt"} · cả nhóm cùng chia</span>
    <div class="pb-chips"><span class="chip">Ma Tinh <b>${f(r.ma, 1)}</b></span><span class="chip">Hắc Ma Tinh <b>${r.hac}</b></span><span class="chip">Tiền <b>$${Math.round(r.tien).toLocaleString("vi-VN")}</b></span></div>
    <div class="pb-chips">${orbs}</div><div class="pb-chips">${maps}</div>`;
}
function say(t, c) {
  const m = document.getElementById("msg");
  m.textContent = t;
  m.className = "pb-msg " + (c || "");
}

document.getElementById("lo-ren").addEventListener("click", (e) => {
  const o = e.target.closest(".orb");
  if (o) return use(o.dataset.id);
  const tb = e.target.closest("[data-t]");
  if (tb) {
    tierSel = +tb.dataset.t;
    return render();
  }
  if (e.target.closest("#pick")) {
    newMap(tierSel);
    logs.unshift({ o: "Nhặt", t: `Bản đồ bậc ${tierSel}, ${RAR[map.rarity]}, chưa giám định.` });
    say("Nhặt được bản đồ mới.", "ok");
    lastRes = null;
    return render(true);
  }
  if (e.target.closest("#run1")) {
    lastRes = runOnce();
    return renderRes();
  }
  if (e.target.closest("#run100")) {
    const a = { ma: 0, tien: 0, orbs: {}, mapSame: 0, mapUp: 0, avg: true, hac: D.thuong.hac[map.tier - 1] };
    for (let i = 0; i < 100; i++) {
      const r = runOnce();
      a.ma += r.ma / 100;
      a.tien += r.tien / 100;
      for (const k in r.orbs) a.orbs[k] = (a.orbs[k] || 0) + r.orbs[k] / 100;
      for (const t of r.maps) t === map.tier ? (a.mapSame += 0.01) : (a.mapUp += 0.01);
    }
    lastRes = a;
    return renderRes();
  }
  if (e.target.closest("#reset")) {
    spent = {};
    logs = [];
    say("");
    render();
  }
});

/* ---------- bảng tra (chỉ mức chung chung, không ghi %) ---------- */
const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase()
    .replace(/\s+/g, "-");
const tag = (m) => `<span class="pb-tag muc-${slug(m)}">${esc(m)}</span>`;
const nguonCua = (id) => {
  const l = D.nguon.filter((n) => n.ngoc === id).map((n) => `${esc(n.nguon)} <small>(${esc(n.muc.toLowerCase())})</small>`);
  if (id === "thanhan") l.push("Quỷ Vương trên bản đồ Hiếm <small>(cực hiếm)</small>");
  else l.push("Phó bản");
  return l.join("<br>");
};
document.getElementById("tbl-ngoc").innerHTML =
  "<thead><tr><th>Ngọc</th><th>Tác dụng</th><th>Độ hiếm</th><th>Rơi từ</th></tr></thead><tbody>" +
  D.ngoc
    .map((o) => `<tr><td style="color:${o.mau};font-weight:700">${esc(o.ten)}</td><td>${esc(o.mo)}</td><td>${tag(o.muc)}</td><td>${nguonCua(o.id)}</td></tr>`)
    .join("") +
  "</tbody>";
const muc = (d, i) => {
  const a = d.t[i],
    v = d.id === "tuyetsinh" ? "có" : a[0] === a[1] ? so(a[0]) : `${so(a[0])}–${so(a[1])}`;
  return `${v}<br><small>+${d.q[i]} SL · +${d.r[i]} ĐH</small>`;
};
document.getElementById("tbl-dong").innerHTML =
  "<thead><tr><th>Loại</th><th>Dòng</th><th>Mức 1</th><th>Mức 2</th><th>Mức 3</th><th>Mức 4 (Ma Hóa)</th><th>Từ bậc</th><th>Hay gặp</th></tr></thead><tbody>" +
  D.dong
    .map(
      (d) =>
        `<tr><td class="${d.pre ? "pb-pre" : "pb-suf"}">${d.pre ? "Tiền tố" : "Hậu tố"}</td><td>${esc(d.f.replace("{v}", "X"))}</td>${[0, 1, 2, 3]
          .map((i) => `<td>${muc(d, i)}</td>`)
          .join("")}<td>${d.min}</td><td>${tag(d.muc)}</td></tr>`,
    )
    .join("") +
  D.dongMaHoa
    .map((c) => `<tr><td style="color:var(--pb-mahoa)">Ma Hóa</td><td>${esc(c.f)}</td><td colspan="4"><small>+${c.q} SL · +${c.r} ĐH · chỉ ra từ Ngọc Ma Hóa</small></td><td>1</td><td>${tag("Cực hiếm")}</td></tr>`)
    .join("") +
  "</tbody>";
document.getElementById("tbl-shop").innerHTML =
  "<thead><tr><th>Đổi</th><th>Nhận</th></tr></thead><tbody>" +
  D.shop.map((s) => `<tr><td>${s.gia} Ma Tinh</td><td>1 ${esc(s.lay)}</td></tr>`).join("") +
  "</tbody>";
document.getElementById("hac").textContent = D.thuong.hac.map((n, i) => `bậc ${i + 1}: ${n}`).join(" · ");
document.querySelectorAll('[data-pb="nhom"]').forEach((e) => (e.textContent = D.phoban.nhom));
document.querySelectorAll('[data-pb="phut"]').forEach((e) => (e.textContent = D.phoban.phut));
document.querySelectorAll('[data-pb="pha"]').forEach((e) => (e.textContent = D.pha.length + " pha: " + D.pha.join(" → ")));

/* ---------- mở đầu: bản Ma Thuật bậc 3 đã giám định ---------- */
newMap(3, "mathuat");
map.identified = true;
rollN(2);
logs = [
  { o: "Khai Nhãn", t: "Giám định: Ma Thuật, 2 dòng." },
  { o: "Nhặt", t: "Bản đồ bậc 3, Ma Thuật, chưa giám định." },
];
render();

// Kalkulator rute SPBU Kudus — Dijkstra pada graf 20 simpul / 22 sisi.

const N = SPBU.length;
const byNo = (no) => SPBU[no - 1];
const label = (no) => `${no} ${byNo(no).nama}`;
const km = (v) => v.toFixed(2).replace(".", ",");
const km1 = (v) => v.toFixed(1).replace(".", ",");

// Daftar ketetanggaan (graf tak berarah)
const adj = Array.from({ length: N + 1 }, () => []);
const sisiKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const infoSisi = new Map();
for (const [a, b, jalan, lurus, menit] of SISI) {
  adj[a].push({ ke: b, w: jalan });
  adj[b].push({ ke: a, w: jalan });
  infoSisi.set(sisiKey(a, b), { a, b, jalan, lurus, menit });
}

// Dijkstra dari satu SPBU asal: jarak, pendahulu, dan urutan simpul ditetapkan.
function dijkstra(asal) {
  const dist = Array(N + 1).fill(Infinity);
  const prev = Array(N + 1).fill(null);
  const tetap = Array(N + 1).fill(false);
  const urutan = [];
  dist[asal] = 0;

  for (let i = 0; i < N; i++) {
    let u = -1;
    for (let v = 1; v <= N; v++) {
      if (!tetap[v] && (u === -1 || dist[v] < dist[u])) u = v;
    }
    if (u === -1 || dist[u] === Infinity) break;
    tetap[u] = true;
    urutan.push(u);
    for (const { ke, w } of adj[u]) {
      if (!tetap[ke] && dist[u] + w < dist[ke]) {
        dist[ke] = dist[u] + w;
        prev[ke] = u;
      }
    }
  }
  return { dist, prev, urutan };
}

function jalur(prev, tujuan) {
  const p = [];
  for (let v = tujuan; v !== null; v = prev[v]) p.unshift(v);
  return p;
}

// Hasil Dijkstra semua asal (dipakai untuk matriks & peringkat)
const SEMUA = [null];
for (let s = 1; s <= N; s++) SEMUA.push(dijkstra(s));

// Semua lintasan sederhana (tanpa mengulang SPBU) dari a ke b, dengan DFS.
function semuaLintasan(a, b) {
  const hasil = [];
  const dikunjungi = new Set([a]);
  const p = [a];
  (function dfs(u, d) {
    if (u === b) { hasil.push({ p: [...p], d }); return; }
    for (const { ke, w } of adj[u]) {
      if (dikunjungi.has(ke)) continue;
      dikunjungi.add(ke); p.push(ke);
      dfs(ke, d + w);
      dikunjungi.delete(ke); p.pop();
    }
  })(a, 0);
  return hasil.sort((x, y) => x.d - y.d);
}

function kumulatif(p) {
  const c = [0];
  for (let i = 1; i < p.length; i++) c.push(c[i - 1] + infoSisi.get(sisiKey(p[i - 1], p[i])).jalan);
  return c;
}

function waktuJalur(p) {
  let t = 0;
  for (let i = 1; i < p.length; i++) t += infoSisi.get(sisiKey(p[i - 1], p[i])).menit;
  return t;
}

// ---------- Elemen ----------
const $ = (id) => document.getElementById(id);
const elAsal = $("asal"), elTujuan = $("tujuan"), elMode = $("mode"), elJenis = $("jenis"), elCakupan = $("cakupan");
const svg = $("graf");
const NS = "http://www.w3.org/2000/svg";

function opsi(sel, items, nilai) {
  sel.innerHTML = items.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
  sel.value = nilai;
}
const daftar = SPBU.map((s) => [s.no, label(s.no)]);
opsi(elAsal, daftar, 1);
opsi(elTujuan, daftar, 20);
opsi(elCakupan, [["semua", "Semua pasangan SPBU"], ...SPBU.map((s) => [s.no, `SPBU ${label(s.no)}`])], "semua");

// ---------- Gambar graf ----------
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};

const gMap = el("image", { href: "assets/peta-kudus.jpg", x: 0, y: 0, width: 2112, height: 1232 }, svg);
const gEdges = el("g", {}, svg);
const gLabels = el("g", {}, svg);
const gNodes = el("g", {}, svg);
const edgeEls = new Map();
const nodeEls = new Map();

for (const s of SISI) {
  const [a, b, jalan] = s;
  const A = byNo(a), B = byNo(b);
  const line = el("line", { class: "edge", x1: A.x, y1: A.y, x2: B.x, y2: B.y }, gEdges);
  // Label sisi pendek digeser tegak lurus agar tidak menutupi simpul
  const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy);
  const geser = len < 130 ? 36 : 0;
  const mx = (A.x + B.x) / 2 - (dy / len) * geser, my = (A.y + B.y) / 2 + (dx / len) * geser;
  const g = el("g", { class: "edge-lbl" }, gLabels);
  el("rect", { x: mx - 30, y: my - 17, width: 60, height: 34, rx: 6 }, g);
  const t = el("text", { x: mx, y: my + 1 }, g);
  t.textContent = km1(jalan);
  edgeEls.set(sisiKey(a, b), { line, g });
}

for (const s of SPBU) {
  const g = el("g", { class: "node", tabindex: 0, role: "button", "aria-label": `SPBU ${label(s.no)}` }, gNodes);
  el("circle", { cx: s.x, cy: s.y, r: 24 }, g);
  const t = el("text", { x: s.x, y: s.y + 1 }, g);
  t.textContent = s.no;
  const nm = el("text", { class: "nm", x: s.x + 36, y: s.y - 30 }, g);
  nm.textContent = s.nama;
  g.addEventListener("click", () => klikSimpul(s.no));
  g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); klikSimpul(s.no); } });
  nodeEls.set(s.no, g);
}

$("tampilPeta").addEventListener("change", (e) => {
  gMap.style.display = e.target.checked ? "" : "none";
  svg.classList.toggle("no-map", !e.target.checked);
});

// Klik simpul: pertama = asal, kedua = tujuan
let tungguTujuan = false;
function klikSimpul(no) {
  if (!tungguTujuan) {
    elAsal.value = no;
    tungguTujuan = true;
    tampilkan(no, null);
  } else {
    if (no === +elAsal.value) return;
    elTujuan.value = no;
    tungguTujuan = false;
    hitung();
  }
}

// ---------- Tampilkan hasil ----------
function sorot(p) {
  const on = new Set();
  for (let i = 1; i < p.length; i++) on.add(sisiKey(p[i - 1], p[i]));
  for (const [k, { line, g }] of edgeEls) {
    line.classList.toggle("on", on.has(k));
    g.classList.toggle("on", on.has(k));
  }
  // Sisi rute digambar paling atas
  for (const k of on) {
    const { line, g } = edgeEls.get(k);
    gEdges.appendChild(line);
    gLabels.appendChild(g);
  }
  const ujung = new Set([p[0], p[p.length - 1]]);
  const lewat = new Set(p);
  for (const [no, g] of nodeEls) {
    g.classList.toggle("end", ujung.has(no));
    g.classList.toggle("on", lewat.has(no) && !ujung.has(no));
  }
}

function tampilkan(asal, tujuan) {
  const terjauh = elMode.value === "terjauh";
  renderLangkah(asal, terjauh ? null : tujuan);
  renderMatriksSel(asal, tujuan);

  if (tujuan === null) {
    sorot([asal]);
    $("hasil").innerHTML = `
      <h2>Asal: SPBU ${label(asal)}</h2>
      <p class="sub">Klik SPBU lain di peta sebagai tujuan.</p>`;
    return;
  }

  const lintasan = semuaLintasan(asal, tujuan);
  const pilihan = terjauh ? lintasan[lintasan.length - 1] : lintasan[0];
  const p = terjauh ? pilihan.p : jalur(SEMUA[asal].prev, tujuan);
  const jarak = terjauh ? pilihan.d : SEMUA[asal].dist[tujuan];
  const kum = kumulatif(p);
  const pembanding = terjauh ? lintasan[0].d : lintasan[lintasan.length - 1].d;
  const menit = waktuJalur(p);
  const langsung = MATRIKS_JALAN[asal - 1][tujuan - 1];
  sorot(p);

  const chips = p.map((no, i) => {
    const c = `<span class="chip"><span class="n">${no}</span>${byNo(no).nama}${i ? ` <small>${km1(kum[i])}</small>` : ""}</span>`;
    return i ? `<span class="arrow">→</span>${c}` : c;
  }).join("");

  $("hasil").innerHTML = `
    <h2>SPBU ${label(asal)} → SPBU ${label(tujuan)}</h2>
    <p class="sub">${lintasan.length === 1
      ? `Hanya ada 1 lintasan antara kedua SPBU ini, jadi rute terdekat dan terjauh sama.`
      : terjauh
      ? `Rute terjauh: lintasan terpanjang tanpa melewati SPBU yang sama dua kali, dari ${lintasan.length} lintasan yang mungkin (rute terdekat ${km(pembanding)} km).`
      : `Rute terpendek menurut Dijkstra, dari ${lintasan.length} lintasan yang mungkin (rute terjauh ${km(pembanding)} km).`}
      Rute wajib mengikuti sisi graf. Angka kecil = jarak kumulatif dari asal (km).</p>
    <div class="stats">
      <div class="stat main"><b>${km(jarak)} km</b><span>jarak rute ${terjauh ? "terjauh" : "terpendek"}</span></div>
      <div class="stat"><b>±${km1(menit)} mnt</b><span>waktu tempuh (perkiraan)</span></div>
      <div class="stat"><b>${p.length - 1}</b><span>sisi, melewati ${p.length} SPBU</span></div>
      <div class="stat"><b>${km(langsung)} km</b><span>jalan langsung tanpa singgah</span></div>
    </div>
    <div class="route">${chips}</div>`;
}

function hitung() {
  const a = +elAsal.value, b = +elTujuan.value;
  tungguTujuan = false;
  if (a === b) {
    tampilkan(a, null);
    $("hasil").innerHTML = `<h2>Asal dan tujuan sama</h2><p class="sub">Pilih SPBU tujuan yang berbeda dari asal.</p>`;
    return;
  }
  tampilkan(a, b);
  tandaiPeringkat();
}

elAsal.addEventListener("change", hitung);
elTujuan.addEventListener("change", hitung);
elMode.addEventListener("change", hitung);
$("tukar").addEventListener("click", () => {
  [elAsal.value, elTujuan.value] = [elTujuan.value, elAsal.value];
  hitung();
});

// ---------- Langkah Dijkstra ----------
function renderLangkah(asal, tujuan) {
  const { dist, prev, urutan } = SEMUA[asal];
  const diJalur = tujuan ? new Set(jalur(prev, tujuan)) : new Set();
  $("langkahBox").querySelector("summary").textContent = `Langkah Dijkstra dari SPBU ${label(asal)}`;
  $("langkah").innerHTML =
    `<thead><tr><th>Urutan ditetapkan</th><th class="num">Jarak (km)</th><th>Lewat SPBU</th></tr></thead><tbody>` +
    urutan.map((v, i) => `<tr class="${diJalur.has(v) ? "on" : ""}"><td>${i + 1}. ${label(v)}</td><td class="num">${km(dist[v])}</td><td>${prev[v] ?? "–"}</td></tr>`).join("") +
    `</tbody>`;
}

// ---------- Matriks ----------
function renderMatriks() {
  let h = `<thead><tr><th>Asal \\ Tujuan</th>${SPBU.map((s) => `<th>${s.no}</th>`).join("")}</tr></thead><tbody>`;
  for (let i = 1; i <= N; i++) {
    const d = SEMUA[i].dist;
    const lain = d.slice(1).filter((_, j) => j + 1 !== i);
    const mn = Math.min(...lain), mx = Math.max(...lain);
    h += `<tr><th>${label(i)}</th>`;
    for (let j = 1; j <= N; j++) {
      if (i === j) { h += `<td class="self">–</td>`; continue; }
      const cls = d[j] === mn ? "min" : d[j] === mx ? "max" : "";
      h += `<td class="${cls}" data-a="${i}" data-b="${j}">${km1(d[j])}</td>`;
    }
    h += `</tr>`;
  }
  $("matriks").innerHTML = h + `</tbody>`;
  $("matriks").addEventListener("click", (e) => {
    const td = e.target.closest("td[data-a]");
    if (!td) return;
    elAsal.value = td.dataset.a;
    elTujuan.value = td.dataset.b;
    hitung();
    $("hasil").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function renderMatriksSel(a, b) {
  for (const td of $("matriks").querySelectorAll("td.sel")) td.classList.remove("sel");
  if (b) $("matriks").querySelector(`td[data-a="${a}"][data-b="${b}"]`)?.classList.add("sel");
}

// ---------- Tabel sisi ----------
function renderSisi() {
  $("tabelSisi").innerHTML =
    `<thead><tr><th>Dari – Ke</th><th class="num">Jalan (km)</th><th class="num">Lurus (km)</th><th class="num">Waktu (mnt)</th></tr></thead><tbody>` +
    SISI.map(([a, b, j, l, m]) => `<tr><td>${label(a)} – ${label(b)}</td><td class="num">${km(j)}</td><td class="num">${km(l)}</td><td class="num">${km1(m)}</td></tr>`).join("") +
    `</tbody>`;
}

// ---------- Terdekat & terjauh ----------
function renderPeringkat(pilih = true) {
  const jenis = elJenis.value;
  const cakupan = elCakupan.value;
  const pasangan = [];

  if (cakupan === "semua") {
    // Graf tak berarah: jarak Dijkstra simetris, cukup pasangan i < j
    for (let i = 1; i <= N; i++)
      for (let j = i + 1; j <= N; j++) pasangan.push({ a: i, b: j, d: SEMUA[i].dist[j] });
  } else {
    const a = +cakupan;
    for (let j = 1; j <= N; j++) if (j !== a) pasangan.push({ a, b: j, d: SEMUA[a].dist[j] });
  }

  pasangan.sort((x, y) => (jenis === "terdekat" ? x.d - y.d : y.d - x.d));
  const top = pasangan.slice(0, 5);

  $("peringkat").innerHTML = top.map((p, i) => `
    <li><button type="button" data-a="${p.a}" data-b="${p.b}">
      <span class="rk">${i + 1}</span>
      <span>${p.a} ${byNo(p.a).nama} → ${p.b} ${byNo(p.b).nama}</span>
      <span class="km">${km1(p.d)} km</span>
    </button></li>`).join("");

  if (pilih) pilihPeringkat(top[0].a, top[0].b);
  else tandaiPeringkat();
}

function tandaiPeringkat() {
  const a = elAsal.value, b = elTujuan.value, dijkstraAktif = elMode.value === "terdekat";
  for (const btn of $("peringkat").querySelectorAll("button"))
    btn.classList.toggle("active", dijkstraAktif && btn.dataset.a === a && btn.dataset.b === b);
}

function pilihPeringkat(a, b) {
  elMode.value = "terdekat";
  elAsal.value = a;
  elTujuan.value = b;
  hitung();
}

$("peringkat").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (btn) pilihPeringkat(+btn.dataset.a, +btn.dataset.b);
});
elJenis.addEventListener("change", () => renderPeringkat());
elCakupan.addEventListener("change", () => renderPeringkat());

// ---------- Mulai ----------
renderMatriks();
renderSisi();
renderPeringkat(false);
hitung();

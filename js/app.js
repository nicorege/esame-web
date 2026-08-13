/* ============================================================
   TRAPZONE — logica SPA demo
   - routing a viste (home / artista)
   - carrello in memoria (+ persistenza localStorage)
   - checkout simulato (spinner ~2s -> successo)
   - animazioni GSAP + ScrollTrigger
   ============================================================ */

gsap.registerPlugin(ScrollTrigger);

/* ------------------ Stato ------------------ */
const CART_KEY = "trapzone_cart";
let cart = loadCart(); // { [productId]: { artistId, qty } }

/* ------------------ Utils ------------------ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const euro = (n) => "€ " + n.toFixed(2).replace(".", ",");

function loadCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || {}; }
  catch { return {}; }
}
function saveCart() { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }

function findProduct(pid) {
  for (const a of ARTISTS) {
    const p = a.products.find((x) => x.id === pid);
    if (p) return { product: p, artist: a };
  }
  return null;
}

/* ------------------ Tema accento per-artista ------------------ */
function setAccent(artist) {
  document.documentElement.style.setProperty("--accent", artist.accent);
  document.documentElement.style.setProperty("--accent2", artist.accent2 || artist.accent);
}

/* ============================================================
   HOME — griglia artisti
   ============================================================ */
function renderArtists() {
  const grid = $("#artistsGrid");
  grid.innerHTML = ARTISTS.map((a) => `
    <button data-artist="${a.id}"
            class="artist-card group text-left rounded-2xl overflow-hidden"
            style="--accent:${a.accent};--accent2:${a.accent2}">
      <div class="artist-poster relative aspect-[4/5] overflow-hidden">
        <img src="${a.img}" alt="${a.name}" loading="lazy"
             class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <span class="absolute top-4 left-4 z-10 font-graff text-lg px-3 py-1 rounded-full border border-white/20 bg-black/40 backdrop-blur-sm">${a.tag}</span>
      </div>
      <div class="relative p-5 flex items-center justify-between">
        <div>
          <h3 class="font-display text-2xl uppercase leading-none">${a.name}</h3>
          <p class="text-zinc-500 font-graff text-lg">${a.city}</p>
        </div>
        <span class="font-graff text-xl px-4 py-2 rounded-full btn-neon" style="--accent:${a.accent}">Entra →</span>
      </div>
    </button>
  `).join("");

  // click -> pagina artista
  $$("[data-artist]", grid).forEach((el) =>
    el.addEventListener("click", () => openArtist(el.dataset.artist))
  );

  // animazione di entrata allo scroll
  ScrollTrigger.batch("#artistsGrid > *", {
    start: "top 88%",
    onEnter: (els) =>
      gsap.fromTo(els,
        { y: 60, opacity: 0, scale: .96 },
        { y: 0, opacity: 1, scale: 1, duration: .7, stagger: .12, ease: "power3.out", overwrite: true }
      ),
  });
}

/* ============================================================
   PAGINA ARTISTA — prodotti
   ============================================================ */
function openArtist(artistId) {
  const a = ARTIST_BY_ID[artistId];
  if (!a) return;
  setAccent(a);

  // popola hero
  $("#artistBadgeImg").src = a.img;
  $("#artistBadgeImg").alt = a.name;
  $("#artistBadge").style.setProperty("--accent", a.accent);
  $("#artistTag").textContent = "// " + a.tag;
  $("#artistName").textContent = a.name;
  $("#artistBio").textContent = a.bio;
  $("#artistGlow").style.background = a.accent;
  $("#artistCount").textContent = a.products.length + " pezzi";

  // popola prodotti
  const grid = $("#productsGrid");
  grid.innerHTML = a.products.map((p) => productCard(p, a)).join("");
  wireProductCards(grid, a);

  showPage("artist");

  // animazioni ingresso
  gsap.fromTo("#artistHero > div",
    { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: "power3.out" });
  gsap.fromTo("#productsGrid > *",
    { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .08, ease: "power3.out", delay: .15 });
}

function productCard(p, a) {
  return `
    <div class="product-card rounded-2xl p-5 flex flex-col" style="--accent:${a.accent}">
      <div class="product-emoji rounded-xl aspect-square grid place-items-center mb-4">
        <span class="text-7xl select-none">${p.emoji}</span>
      </div>
      <span class="font-graff text-base text-zinc-500 uppercase">${p.type}</span>
      <h3 class="font-display text-xl uppercase leading-tight">${p.name}</h3>
      <div class="mt-2 flex items-center justify-between">
        <span class="font-graff text-2xl text-gold">${euro(p.price)}</span>
      </div>

      <!-- quantità -->
      <div class="mt-4 flex items-center gap-3">
        <span class="font-graff text-lg text-zinc-400">Qtà</span>
        <div class="flex items-center rounded-full border border-white/15 overflow-hidden">
          <button class="qty-btn w-9 h-9 grid place-items-center text-xl" data-step="-1">−</button>
          <span class="qty-val w-10 text-center font-body font-semibold" data-qty="1">1</span>
          <button class="qty-btn w-9 h-9 grid place-items-center text-xl" data-step="1">+</button>
        </div>
      </div>

      <button class="add-btn mt-4 btn-neon rounded-xl py-3 font-graff text-xl tracking-wide" style="--accent:${a.accent}"
              data-add="${p.id}">
        AGGIUNGI 🛒
      </button>
    </div>`;
}

function wireProductCards(grid, artist) {
  $$(".product-card", grid).forEach((card) => {
    const valEl = $(".qty-val", card);
    // stepper quantità
    $$(".qty-btn", card).forEach((btn) =>
      btn.addEventListener("click", () => {
        let q = parseInt(valEl.dataset.qty, 10) + parseInt(btn.dataset.step, 10);
        q = Math.max(1, Math.min(99, q));
        valEl.dataset.qty = q;
        valEl.textContent = q;
        gsap.fromTo(valEl, { scale: 1.4 }, { scale: 1, duration: .25, ease: "back.out(3)" });
      })
    );
    // aggiungi al carrello
    $(".add-btn", card).addEventListener("click", (e) => {
      const pid = e.currentTarget.dataset.add;
      const qty = parseInt(valEl.dataset.qty, 10);
      addToCart(pid, artist.id, qty);
      // reset qty a 1
      valEl.dataset.qty = 1; valEl.textContent = 1;
      gsap.fromTo(e.currentTarget, { scale: .92 }, { scale: 1, duration: .3, ease: "back.out(3)" });
    });
  });
}

/* ============================================================
   CARRELLO
   ============================================================ */
function addToCart(pid, artistId, qty) {
  if (cart[pid]) cart[pid].qty += qty;
  else cart[pid] = { artistId, qty };
  saveCart();
  renderCart();
  bumpCartCount();
  showToast();
}

function changeQty(pid, delta) {
  if (!cart[pid]) return;
  cart[pid].qty += delta;
  if (cart[pid].qty <= 0) delete cart[pid];
  saveCart();
  renderCart();
  updateCartCount();
}

function removeItem(pid) {
  delete cart[pid];
  saveCart();
  renderCart();
  updateCartCount();
}

function cartTotal() {
  return Object.entries(cart).reduce((sum, [pid, item]) => {
    const f = findProduct(pid);
    return f ? sum + f.product.price * item.qty : sum;
  }, 0);
}

function cartQtyTotal() {
  return Object.values(cart).reduce((s, i) => s + i.qty, 0);
}

function renderCart() {
  const wrap = $("#cartItems");
  const empty = $("#cartEmpty");
  const entries = Object.entries(cart);

  $("#cartTotal").textContent = euro(cartTotal());
  $("#checkoutBtn").disabled = entries.length === 0;

  if (entries.length === 0) {
    wrap.classList.add("hidden");
    empty.classList.remove("hidden");
    wrap.innerHTML = "";
    return;
  }
  wrap.classList.remove("hidden");
  empty.classList.add("hidden");

  wrap.innerHTML = entries.map(([pid, item]) => {
    const { product: p, artist: a } = findProduct(pid);
    return `
      <div class="flex gap-3 items-center rounded-xl border border-white/10 bg-black/30 p-3" style="--accent:${a.accent}">
        <div class="product-emoji w-14 h-14 rounded-lg grid place-items-center text-3xl shrink-0">${p.emoji}</div>
        <div class="flex-1 min-w-0">
          <p class="font-display text-base uppercase truncate">${p.name}</p>
          <p class="font-graff text-sm text-zinc-500">${a.name} · ${euro(p.price)}</p>
          <div class="mt-1 flex items-center gap-2">
            <button class="qty-btn w-7 h-7 grid place-items-center rounded border border-white/15" data-cart-step="-1" data-pid="${pid}">−</button>
            <span class="w-6 text-center font-semibold">${item.qty}</span>
            <button class="qty-btn w-7 h-7 grid place-items-center rounded border border-white/15" data-cart-step="1" data-pid="${pid}">+</button>
          </div>
        </div>
        <div class="text-right shrink-0">
          <p class="font-graff text-lg text-gold">${euro(p.price * item.qty)}</p>
          <button class="text-zinc-500 hover:text-red-400 text-sm mt-1" data-cart-remove="${pid}">Rimuovi</button>
        </div>
      </div>`;
  }).join("");

  // eventi righe carrello
  $$("[data-cart-step]", wrap).forEach((b) =>
    b.addEventListener("click", () => changeQty(b.dataset.pid, parseInt(b.dataset.cartStep, 10))));
  $$("[data-cart-remove]", wrap).forEach((b) =>
    b.addEventListener("click", () => removeItem(b.dataset.cartRemove)));
}

/* ---- badge contatore ---- */
function updateCartCount() {
  const count = cartQtyTotal();
  const el = $("#cartCount");
  el.textContent = count;
  el.style.transform = count > 0 ? "scale(1)" : "scale(0)";
}
function bumpCartCount() {
  updateCartCount();
  gsap.fromTo("#cartCount", { scale: 1.6 }, { scale: 1, duration: .35, ease: "back.out(4)" });
}

/* ---- apri/chiudi drawer ---- */
function openCart() {
  $("#cartDrawer").classList.remove("closed");
  const ov = $("#drawerOverlay");
  ov.classList.remove("pointer-events-none");
  ov.style.opacity = "1";
}
function closeCart() {
  $("#cartDrawer").classList.add("closed");
  const ov = $("#drawerOverlay");
  ov.style.opacity = "0";
  ov.classList.add("pointer-events-none");
}

/* ============================================================
   CHECKOUT SIMULATO (spinner ~2s -> successo)
   ============================================================ */
function startCheckout() {
  if (cartQtyTotal() === 0) return;
  const ov = $("#checkoutOverlay");
  ov.classList.remove("hidden");
  ov.classList.add("flex");
  $("#checkoutLoading").classList.remove("hidden");
  $("#checkoutSuccess").classList.add("hidden");
  gsap.fromTo(ov, { opacity: 0 }, { opacity: 1, duration: .3 });

  // simulazione elaborazione pagamento
  setTimeout(() => {
    $("#checkoutLoading").classList.add("hidden");
    const ok = $("#checkoutSuccess");
    ok.classList.remove("hidden");
    gsap.fromTo(".check-circle", { scale: 0, rotate: -30 }, { scale: 1, rotate: 0, duration: .6, ease: "back.out(2.5)" });
    gsap.fromTo("#checkoutSuccess h2, #checkoutSuccess p, #checkoutDone",
      { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .1, delay: .15 });
  }, 2000);
}

function finishCheckout() {
  // svuota carrello e chiudi tutto
  cart = {};
  saveCart();
  renderCart();
  updateCartCount();
  const ov = $("#checkoutOverlay");
  gsap.to(ov, { opacity: 0, duration: .3, onComplete: () => {
    ov.classList.add("hidden");
    ov.classList.remove("flex");
    closeCart();
    goHome();
  }});
}

/* ============================================================
   ROUTING VISTE
   ============================================================ */
function showPage(name) {
  $$(".page").forEach((p) => p.classList.remove("active"));
  $("#page-" + name).classList.add("active");
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  ScrollTrigger.refresh();
}
function goHome() {
  document.documentElement.style.setProperty("--accent", "#ff2ec4");
  showPage("home");
}

/* ============================================================
   TOAST
   ============================================================ */
let toastTimer;
function showToast() {
  const t = $("#toast");
  clearTimeout(toastTimer);
  gsap.to(t, { y: 0, opacity: 1, duration: .3, ease: "power2.out" });
  toastTimer = setTimeout(() => {
    gsap.to(t, { y: 96, opacity: 0, duration: .3, ease: "power2.in" });
  }, 1600);
}

/* ============================================================
   ANIMAZIONI HERO (intro)
   ============================================================ */
function playHeroIntro() {
  const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
  tl.from("#heroKicker", { y: 20, opacity: 0, duration: .5 })
    .from("#heroLine1", { y: 40, opacity: 0, duration: .6 }, "-=.2")
    .from("#heroLine2", { y: 60, opacity: 0, scale: .9, duration: .7 }, "-=.35")
    .from("#heroSub", { y: 20, opacity: 0, duration: .5 }, "-=.3")
    .from("#heroCta", { y: 20, opacity: 0, duration: .5 }, "-=.3");

  // parallax leggero sui blob e sul titolo allo scroll
  gsap.to("#heroLine2", {
    yPercent: 30, ease: "none",
    scrollTrigger: { trigger: "#page-home", start: "top top", end: "40% top", scrub: true },
  });
}

/* ============================================================
   BIND GLOBALI
   ============================================================ */
function bindGlobal() {
  // logo / nav home
  $$("[data-nav='home']").forEach((el) =>
    el.addEventListener("click", (e) => { e.preventDefault(); goHome(); }));

  // scroll interno (hero CTA)
  $$("[data-scroll]").forEach((el) =>
    el.addEventListener("click", () => {
      const target = $(el.dataset.scroll);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }));

  // carrello
  $("#cartBtn").addEventListener("click", openCart);
  $("#cartClose").addEventListener("click", closeCart);
  $("#drawerOverlay").addEventListener("click", closeCart);
  $("#checkoutBtn").addEventListener("click", startCheckout);
  $("#checkoutDone").addEventListener("click", finishCheckout);

  // ESC chiude drawer
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCart(); });
}

/* ------------------ AVVIO ------------------ */
document.addEventListener("DOMContentLoaded", () => {
  renderArtists();
  renderCart();
  updateCartCount();
  bindGlobal();
  playHeroIntro();
});

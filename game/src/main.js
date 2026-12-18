// Emberfall Duels — a complete lantern-spirit card duel against the Keeper.
// Play spirits with energy, wake them next turn (Swift strikes at once),
// fight through Guards, and bring the Keeper from 30 life to zero before
// your own lantern gutters out. Mouse and keyboard both play the whole game.

import { CARD_POOL, SUITS, buildDeck, cardById } from "./cards.js";
import { sfx } from "./audio.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");
let seed = Number(params.get("seed") || 20261218) >>> 0;
function rng() { // mulberry32 — same seed, same duel
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, SHOT ? 0 : ms));
let uidSeq = 1;

const G = {
  phase: "title", // title | player | keeper | over
  turn: 1, busy: false, attacker: null, aim: 0,
  stats: { played: 0, damage: 0, slain: 0 },
  player: null, keeper: null,
};
function newSide() {
  return { life: 30, deck: buildDeck(rng), hand: [], board: [], energy: 0, maxEnergy: 0, fatigue: 0 };
}
function unit(id, ready = false) {
  const c = cardById(id);
  return { uid: uidSeq++, id, atk: c.atk, hp: c.hp, maxHp: c.hp, ready: ready || !!c.swift, guard: !!c.guard };
}

/* ---------------- card elements ---------------- */
function cardEl(id, opts = {}) {
  const c = cardById(id);
  const suit = SUITS[c.suit];
  const el = document.createElement("div");
  el.className = "card" + (c.kind === "spell" ? " spell" : "") + (opts.cls ? " " + opts.cls : "");
  el.style.setProperty("--suit", suit.colour);
  el.style.setProperty("--art-a", suit.artA);
  el.style.setProperty("--art-b", suit.artB);
  const hp = opts.hp ?? c.hp;
  el.innerHTML =
    `<span class="cost">${c.cost}</span><span class="suit-gem">${suit.glyph}</span>` +
    `<div class="art">${c.art}</div><div class="cname">${c.name}</div>` +
    `<div class="ctype">${c.kind === "spell" ? "✦ SPELL ✦" : suit.glyph + " " + c.suit.toUpperCase()}</div>` +
    `<div class="ctext">${c.text}</div>` +
    (c.kind === "spirit"
      ? `<div class="stats"><span class="stat atk" title="Attack">${opts.atk ?? c.atk}</span>` +
        `<span class="stat hp${hp < c.hp ? " hurt" : ""}" title="Health">${hp}</span></div>`
      : `<div class="stats"><span></span><span class="stat hp" title="Spell">✦</span></div>`) +
    (opts.key ? `<span class="key-hint">key ${opts.key}</span>` : "") +
    (opts.sleeping ? `<span class="zzz">💤</span>` : "");
  if (opts.title) el.title = opts.title;
  return el;
}
function backEl() {
  const el = document.createElement("div");
  el.className = "card-back";
  el.textContent = "🏮";
  return el;
}

/* ---------------- rendering ---------------- */
function floater(anchorEl, text, colour) {
  if (!anchorEl) return;
  const stage = $("stage").getBoundingClientRect();
  const r = anchorEl.getBoundingClientRect();
  const f = document.createElement("div");
  f.className = "floater";
  f.textContent = text;
  f.style.color = colour;
  f.style.left = ((r.left + r.width / 2 - stage.left) / stage.width * 100) + "%";
  f.style.top = ((r.top + r.height / 3 - stage.top) / stage.height * 100) + "%";
  $("floaters").appendChild(f);
  setTimeout(() => f.remove(), 1250);
}
function banner(text) {
  const b = $("banner");
  b.textContent = text;
  b.classList.remove("hidden", "pop");
  void b.offsetWidth;
  b.classList.add("pop");
  setTimeout(() => b.classList.add("hidden"), 1200);
}
function log(text) { $("log-line").textContent = text; }

function render() {
  const P = G.player, K = G.keeper;
  if (!P) return;
  $("player-life").textContent = Math.max(0, P.life);
  $("keeper-life").textContent = Math.max(0, K.life);
  $("player-life-fill").style.width = Math.max(0, P.life / 30 * 100) + "%";
  $("keeper-life-fill").style.width = Math.max(0, K.life / 30 * 100) + "%";
  $("player-deck").textContent = "Deck " + P.deck.length;
  $("keeper-deck").textContent = "Deck " + K.deck.length;
  const badge = $("turn-badge");
  badge.textContent = G.phase === "player" ? "YOUR TURN · " + G.turn
    : G.phase === "keeper" ? "KEEPER'S TURN" : "DUEL OVER";
  badge.classList.toggle("keeper", G.phase !== "player");
  $("end-turn-btn").disabled = G.phase !== "player" || G.busy;

  const pips = $("energy-pips");
  pips.innerHTML = `<span>⚡ ${P.energy}/${P.maxEnergy}</span>`;
  for (let i = 0; i < P.maxEnergy; i++) {
    const pip = document.createElement("span");
    pip.className = "pip" + (i < P.energy ? "" : " spent");
    pip.textContent = "◆";
    pips.appendChild(pip);
  }

  const kh = $("keeper-hand");
  kh.innerHTML = "";
  K.hand.forEach((_, i) => {
    const b = backEl();
    b.style.transform = `rotate(${(i - (K.hand.length - 1) / 2) * 5}deg)`;
    kh.appendChild(b);
  });

  renderBoard($("keeper-board"), K, "keeper");
  renderBoard($("player-board"), P, "player");

  const hand = $("player-hand");
  hand.innerHTML = "";
  P.hand.forEach((id, i) => {
    const c = cardById(id);
    const playable = G.phase === "player" && !G.busy && c.cost <= P.energy &&
      (c.kind === "spell" || P.board.length < 5);
    const el = cardEl(id, { cls: playable ? "playable" : "unplayable", key: i + 1 });
    const tilt = (i - (P.hand.length - 1) / 2) * 4;
    el.style.transform = `rotate(${tilt}deg) translateY(${Math.abs(tilt) * 0.16}em)`;
    el.addEventListener("click", () => { sfx.wake(); playCard(i); });
    hand.appendChild(el);
  });
  $("keeper-face").classList.toggle("targetable",
    !!G.attacker && !K.board.some((u) => u.guard));
}
function renderBoard(row, side, who) {
  row.innerHTML = "";
  if (!side.board.length) {
    const empty = document.createElement("div");
    empty.className = "board-empty";
    empty.textContent = who === "keeper" ? "— no enemy spirits —" : "— your spirits gather here —";
    row.appendChild(empty);
    return;
  }
  for (const u of side.board) {
    const mine = who === "player";
    const cls = [];
    if (mine && u.ready && G.phase === "player" && !G.busy) cls.push("ready");
    if (mine && !u.ready) cls.push("sleeping");
    if (G.attacker === u.uid) cls.push("attacker");
    if (!mine && G.attacker && (!side.board.some((x) => x.guard) || u.guard)) cls.push("targetable");
    const el = cardEl(u.id, { cls: cls.join(" "), atk: u.atk, hp: u.hp, sleeping: mine && !u.ready });
    el.dataset.uid = u.uid;
    el.addEventListener("click", () => { sfx.wake(); boardClick(who, u.uid); });
    row.appendChild(el);
  }
}
function boardEl(uid) { return document.querySelector(`.card[data-uid="${uid}"]`); }

/* ---------------- duel flow ---------------- */
function draw(side, who) {
  if (!side.deck.length) {
    side.fatigue += 1;
    side.life -= side.fatigue;
    log((who === "player" ? "Your" : "The Keeper's") + ` deck is empty — fatigue bites for ${side.fatigue}!`);
    return;
  }
  if (side.hand.length < 8) side.hand.push(side.deck.pop());
}
function startDuel() {
  G.player = newSide();
  G.keeper = newSide();
  G.turn = 1; G.attacker = null; G.busy = false;
  G.stats = { played: 0, damage: 0, slain: 0 };
  for (let i = 0; i < 5; i++) draw(G.player, "player");
  for (let i = 0; i < 4; i++) draw(G.keeper, "keeper");
  $("title-screen").classList.add("hidden");
  $("end-screen").classList.add("hidden");
  $("table-screen").classList.remove("hidden");
  beginPlayerTurn(true);
  banner("DUEL!");
  sfx.deal();
}
function beginPlayerTurn(first = false) {
  const P = G.player;
  G.phase = "player";
  G.attacker = null;
  P.maxEnergy = Math.min(8, 2 + G.turn);
  P.energy = P.maxEnergy;
  P.board.forEach((u) => { u.ready = true; });
  if (!first) draw(P, "player");
  log(`Turn ${G.turn} — ${P.energy} energy. Play cards, strike, then end your turn.`);
  render();
  checkEnd();
}
async function endTurn() {
  if (G.phase !== "player" || G.busy) return;
  G.attacker = null;
  G.phase = "keeper";
  G.busy = true;
  banner("KEEPER'S TURN");
  sfx.turn();
  render();
  await keeperTurn();
  G.busy = false;
  if (G.phase === "over") return;
  G.turn += 1;
  beginPlayerTurn();
  banner("YOUR TURN");
  sfx.turn();
}

function playCard(index) {
  const P = G.player, K = G.keeper;
  if (G.phase !== "player" || G.busy) return;
  const id = P.hand[index];
  if (!id) return;
  const c = cardById(id);
  if (c.cost > P.energy) { log(`Not enough energy — ${c.name} costs ${c.cost}⚡.`); return; }
  if (c.kind === "spirit" && P.board.length >= 5) { log("Your board is full (5 spirits)."); return; }
  P.hand.splice(index, 1);
  P.energy -= c.cost;
  G.stats.played += 1;
  sfx.play(c.cost);
  if (c.kind === "spell") {
    if (c.spell === "heal") {
      P.life = Math.min(30, P.life + 5);
      log("🌸 Heal Bloom restores 5 life.");
      sfx.heal();
      render(); floater($("player-life"), "+5 ♥", "#7CFC9A");
    } else {
      log("☄️ Starfall rains on every enemy spirit for 3!");
      sfx.starfall();
      K.board.forEach((u) => { u.hp -= 3; });
      render();
      K.board.forEach((u) => floater(boardEl(u.uid), "-3", "#c4b5fd"));
      sweepDead();
    }
  } else {
    const u = unit(id);
    P.board.push(u);
    log(`${c.art} ${c.name} joins your side${c.swift ? " — Swift, it may strike now!" : "."}`);
    if (c.spark === "draw") { draw(P, "player"); log("🦉 Dusk Owl draws you a card."); }
    if (c.spark === "ping" && K.board.length) {
      const target = K.board[Math.floor(rng() * K.board.length)];
      target.hp -= 1;
      log(`🏹 Flame Archer pings ${cardById(target.id).name} for 1.`);
      render(); floater(boardEl(target.uid), "-1", "#ffb84d");
      sweepDead();
    }
    render();
    const el = boardEl(u.uid);
    if (el) el.classList.add("dealt");
  }
  render();
  checkEnd();
}

function boardClick(who, uid) {
  if (G.phase !== "player" || G.busy) return;
  if (who === "player") {
    const u = G.player.board.find((x) => x.uid === uid);
    if (!u || !u.ready) { if (u) log(`${cardById(u.id).name} is still waking 💤 — it strikes next turn.`); return; }
    G.attacker = G.attacker === uid ? null : uid;
    if (G.attacker) { sfx.select(); log(`${cardById(u.id).name} (${u.atk}ATK) — click an enemy spirit or the Keeper 🏮.`); }
    render();
  } else if (G.attacker) {
    attack(G.attacker, uid);
  }
}
function attack(attackerUid, targetUid) {
  const P = G.player, K = G.keeper;
  const atk = P.board.find((u) => u.uid === attackerUid);
  if (!atk || !atk.ready) return;
  if (targetUid === "face") {
    if (K.board.some((u) => u.guard)) { log("🛡 A Guard blocks the way — fight it first!"); return; }
    atk.ready = false;
    K.life -= atk.atk;
    G.stats.damage += atk.atk;
    log(`${cardById(atk.id).name} strikes the Keeper for ${atk.atk}!`);
    sfx.strike();
    render();
    const el = boardEl(atk.uid); if (el) el.classList.add("lunging");
    floater($("keeper-face"), "-" + atk.atk, "#ff8a5d");
    $("keeper-face").classList.add("shaking");
    setTimeout(() => $("keeper-face").classList.remove("shaking"), 500);
  } else {
    const def = K.board.find((u) => u.uid === targetUid);
    if (!def) return;
    if (K.board.some((u) => u.guard) && !def.guard) { log("🛡 A Guard blocks the way — fight it first!"); return; }
    atk.ready = false;
    def.hp -= atk.atk;
    atk.hp -= def.atk;
    log(`${cardById(atk.id).name} ATK ${cardById(def.id).name} — both take the blow.`);
    sfx.strike();
    render();
    const aEl = boardEl(atk.uid), dEl = boardEl(def.uid);
    if (aEl) aEl.classList.add("lunging");
    if (dEl) { dEl.classList.add("shaking"); floater(dEl, "-" + atk.atk, "#ff8a5d"); }
    if (aEl) floater(aEl, "-" + def.atk, "#ff5d73");
    sweepDead();
  }
  G.attacker = null;
  render();
  checkEnd();
}
function sweepDead() {
  for (const [side, who] of [[G.player, "player"], [G.keeper, "keeper"]]) {
    const dead = side.board.filter((u) => u.hp <= 0);
    dead.forEach((u) => {
      if (who === "keeper") G.stats.slain += 1;
      log(`✨ ${cardById(u.id).name} dissolves into embers.`);
    });
    side.board = side.board.filter((u) => u.hp > 0);
  }
  render();
}

/* ---------------- the Keeper AI ---------------- */
async function keeperTurn() {
  const K = G.keeper, P = G.player;
  K.maxEnergy = Math.min(8, 2 + G.turn);
  K.energy = K.maxEnergy;
  K.board.forEach((u) => { u.ready = true; });
  draw(K, "keeper");
  render();
  await sleep(750);

  // Play the dearest affordable cards first; heal when hurt, starfall a crowd.
  let guard = 0;
  while (guard++ < 8) {
    const options = K.hand.map((id, i) => ({ id, i, c: cardById(id) }))
      .filter(({ c }) => c.cost <= K.energy)
      .filter(({ c }) => c.kind === "spell"
        ? (c.spell === "heal" ? K.life <= 22 : P.board.length >= 2)
        : K.board.length < 5)
      .sort((a, b) => b.c.cost - a.c.cost);
    if (!options.length) break;
    const { id, i, c } = options[0];
    K.hand.splice(i, 1);
    K.energy -= c.cost;
    sfx.play(c.cost);
    if (c.kind === "spell") {
      if (c.spell === "heal") {
        K.life = Math.min(30, K.life + 5);
        log("🏮 The Keeper blooms with healing light (+5 ♥).");
        sfx.heal(); render(); floater($("keeper-face"), "+5 ♥", "#7CFC9A");
      } else {
        log("☄️ The Keeper calls Starfall on your spirits!");
        sfx.starfall();
        P.board.forEach((u) => { u.hp -= 3; });
        render();
        P.board.forEach((u) => floater(boardEl(u.uid), "-3", "#c4b5fd"));
        sweepDead();
      }
    } else {
      const u = unit(id);
      K.board.push(u);
      log(`🏮 The Keeper summons ${c.art} ${c.name} (${c.atk}ATK/${c.hp}♥).`);
      if (c.spark === "draw") draw(K, "keeper");
      if (c.spark === "ping" && P.board.length) {
        const t = P.board[Math.floor(rng() * P.board.length)];
        t.hp -= 1;
        render(); floater(boardEl(t.uid), "-1", "#ffb84d");
        sweepDead();
      }
      render();
      const el = boardEl(u.uid); if (el) el.classList.add("dealt");
    }
    if (checkEnd()) return;
    await sleep(780);
  }

  // Attack: clear Guards, take favourable trades, otherwise go for the face.
  for (const u of [...K.board]) {
    if (G.phase === "over" || !u.ready || u.hp <= 0) continue;
    const guards = P.board.filter((x) => x.guard);
    const lethal = !guards.length &&
      K.board.filter((x) => x.ready).reduce((sum, x) => sum + x.atk, 0) >= P.life;
    let target = null;
    if (guards.length) target = guards.sort((a, b) => a.hp - b.hp)[0];
    else {
      const trade = lethal ? null : P.board.filter((x) => x.hp <= u.atk && x.atk >= 3)
        .sort((a, b) => b.atk - a.atk)[0];
      if (trade && (u.hp > trade.atk || P.life > 12)) target = trade;
    }
    u.ready = false;
    sfx.strike();
    if (target) {
      target.hp -= u.atk;
      u.hp -= target.atk;
      log(`🏮 ${cardById(u.id).name} ATK your ${cardById(target.id).name}.`);
      render();
      const aEl = boardEl(u.uid), dEl = boardEl(target.uid);
      if (aEl) aEl.classList.add("shaking");
      if (dEl) { dEl.classList.add("shaking"); floater(dEl, "-" + u.atk, "#ff5d73"); }
      if (aEl) floater(aEl, "-" + target.atk, "#ff8a5d");
      sweepDead();
    } else {
      P.life -= u.atk;
      log(`🏮 ${cardById(u.id).name} strikes you for ${u.atk}!`);
      render();
      floater($("player-life"), "-" + u.atk, "#ff5d73");
    }
    if (checkEnd()) return;
    await sleep(820);
  }
  log("The Keeper lowers its lantern. Your move.");
  render();
}

/* ---------------- end of duel ---------------- */
function checkEnd() {
  if (G.phase === "over" || !G.player) return G.phase === "over";
  if (G.keeper.life > 0 && G.player.life > 0) return false;
  G.phase = "over";
  G.busy = false;
  const won = G.keeper.life <= 0;
  setTimeout(() => showEnd(won), SHOT ? 0 : 900);
  render();
  return true;
}
function showEnd(won) {
  $("table-screen").classList.add("hidden");
  $("title-screen").classList.add("hidden");
  const end = $("end-screen");
  end.classList.remove("hidden");
  end.classList.toggle("defeat", !won);
  $("end-art").textContent = won ? "🏮✨🦊" : "🌑🏮";
  $("end-title").textContent = won ? "VICTORY!" : "DEFEAT";
  $("end-sub").textContent = won
    ? "The Keeper bows, and the Last Lantern is yours to carry."
    : "Your lantern gutters out… but embers remember. Duel again?";
  $("end-stats").innerHTML =
    `<div class="stat-chip"><b>${G.turn}</b>turns</div>` +
    `<div class="stat-chip"><b>${G.stats.played}</b>cards played</div>` +
    `<div class="stat-chip"><b>${G.stats.damage}</b>damage dealt</div>` +
    `<div class="stat-chip"><b>${G.stats.slain}</b>spirits felled</div>` +
    `<div class="stat-chip"><b>${Math.max(0, G.player.life)} ♥</b>life left</div>`;
  if (won) sfx.win(); else sfx.lose();
}

/* ---------------- input ---------------- */
$("start-btn").addEventListener("click", () => { sfx.wake(); startDuel(); });
$("rematch-btn").addEventListener("click", () => { sfx.wake(); startDuel(); });
$("end-turn-btn").addEventListener("click", () => { sfx.wake(); endTurn(); });
$("keeper-face").addEventListener("click", () => {
  sfx.wake();
  if (G.attacker) attack(G.attacker, "face");
});
document.addEventListener("keydown", (e) => {
  sfx.wake();
  if (G.phase === "title" && (e.key === " " || e.key === "Enter")) { e.preventDefault(); startDuel(); return; }
  if (G.phase === "over" && e.key === " ") { e.preventDefault(); startDuel(); return; }
  if (G.phase !== "player" || G.busy) return;
  if (/^[1-8]$/.test(e.key)) playCard(Number(e.key) - 1);
  else if (e.key === "e" || e.key === "E") endTurn();
  else if (e.key === "Tab") {
    e.preventDefault();
    const ready = G.player.board.filter((u) => u.ready);
    if (!ready.length) { log("No spirit is ready to strike yet."); return; }
    const idx = ready.findIndex((u) => u.uid === G.attacker);
    const next = ready[(idx + 1) % ready.length];
    G.attacker = next.uid; G.aim = 0;
    sfx.select();
    log(`${cardById(next.id).name} ready — ←/→ aim, Enter strikes.`);
    render();
  } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && G.attacker) {
    e.preventDefault();
    const targets = aimTargets();
    G.aim = (G.aim + (e.key === "ArrowRight" ? 1 : -1) + targets.length) % targets.length;
    const t = targets[G.aim];
    log("Aiming at " + (t === "face" ? "the Keeper 🏮" : cardById(G.keeper.board.find((u) => u.uid === t).id).name) + " — Enter strikes.");
    render();
    const el = t === "face" ? $("keeper-face") : boardEl(t);
    if (el) el.classList.add("targetable");
  } else if (e.key === "Enter" && G.attacker) {
    const targets = aimTargets();
    attack(G.attacker, targets[Math.min(G.aim, targets.length - 1)]);
  } else if (e.key === "Escape") { G.attacker = null; render(); }
});
function aimTargets() {
  const guards = G.keeper.board.filter((u) => u.guard);
  const pool = guards.length ? guards : G.keeper.board;
  return [...pool.map((u) => u.uid), ...(guards.length ? [] : ["face"])];
}

/* ---------------- ambience + title fan ---------------- */
(function embers() {
  const box = $("embers");
  for (let i = 0; i < 26; i++) {
    const dot = document.createElement("i");
    const size = 3 + rng() * 6;
    dot.style.width = dot.style.height = size + "px";
    dot.style.left = rng() * 100 + "%";
    dot.style.animationDuration = 7 + rng() * 9 + "s";
    dot.style.animationDelay = -rng() * 12 + "s";
    box.appendChild(dot);
  }
})();
(function titleFan() {
  const fan = $("title-fan");
  ["serpent", "fox", "dragon", "kirin", "guard"].forEach((id, i, arr) => {
    const el = cardEl(id);
    el.style.transform = `rotate(${(i - (arr.length - 1) / 2) * 9}deg) translateY(${Math.abs(i - 2) * 0.55}em)`;
    fan.appendChild(el);
  });
})();

/* ---------------- deterministic screenshot states ---------------- */
function shotState(kind) {
  G.player = newSide(); G.keeper = newSide();
  G.turn = 6; G.stats = { played: 9, damage: 11, slain: 4 };
  const P = G.player, K = G.keeper;
  P.life = 24; K.life = 19;
  P.maxEnergy = 6; P.energy = 5; K.maxEnergy = 6; K.energy = 0;
  P.deck = P.deck.slice(0, 11); K.deck = K.deck.slice(0, 12);
  P.hand = ["kirin", "bloom", "serpent", "starfall", "sprite"];
  K.hand = ["fox", "guard", "owl", "dragon"];
  P.board = [unit("guard", true), unit("fox", true), unit("archer", false)];
  P.board[0].hp = 3;
  K.board = [unit("serpent", true), unit("guard", true), unit("sprite", true)];
  K.board[0].hp = 2;
  G.phase = "player";
  $("title-screen").classList.add("hidden");
  if (kind === "table") {
    $("table-screen").classList.remove("hidden");
    G.attacker = P.board[1].uid;
    log("Moon Fox (3ATK) — click an enemy spirit or the Keeper 🏮.");
    render();
  } else if (kind === "win" || kind === "lose") {
    if (kind === "win") { K.life = 0; P.life = 14; } else { P.life = 0; K.life = 9; }
    G.phase = "over";
    showEnd(kind === "win");
  }
}
if (SHOT === "table" || SHOT === "win" || SHOT === "lose") shotState(SHOT);
// shot=title (or no shot) leaves the title screen up, fan and all.
export { CARD_POOL };

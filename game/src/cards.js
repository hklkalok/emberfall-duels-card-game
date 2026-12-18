// Emberfall Duels — the card pool. Every spirit belongs to a suit told apart
// by colour and shape: Ember (orange flame), Tide (blue wave), Moon (violet
// crescent) and Bloom (green leaf). Costs are the blue gem, attack the amber
// shield, health the red heart.

export const SUITS = {
  ember: { glyph: "🔥", colour: "#f97316", artA: "#7c2d12", artB: "#f97316" },
  tide:  { glyph: "🌊", colour: "#0284c7", artA: "#0c2d57", artB: "#0ea5e9" },
  moon:  { glyph: "🌙", colour: "#7c3aed", artA: "#2e1065", artB: "#8b5cf6" },
  bloom: { glyph: "🍃", colour: "#16a34a", artA: "#052e16", artB: "#22c55e" },
};

// kind: "spirit" fights on the board, "spell" resolves at once.
// guard: enemies must attack it first. swift: may attack the turn it lands.
// spark: a small effect when played. copies: how many ride in each 24-card deck.
export const CARD_POOL = [
  { id: "sprite",  name: "Ember Sprite",  suit: "ember", kind: "spirit", cost: 1, atk: 2, hp: 2, art: "🧚", text: "A spark with opinions.", copies: 3 },
  { id: "fox",     name: "Moon Fox",      suit: "moon",  kind: "spirit", cost: 2, atk: 3, hp: 2, art: "🦊", swift: true, text: "Swift: strikes at once.", copies: 3 },
  { id: "guard",   name: "Lantern Guard", suit: "ember", kind: "spirit", cost: 2, atk: 1, hp: 5, art: "🏮", guard: true, text: "Guard: fight it first.", copies: 3 },
  { id: "archer",  name: "Flame Archer",  suit: "ember", kind: "spirit", cost: 3, atk: 2, hp: 3, art: "🏹", spark: "ping", text: "Spark: deal 1 to a foe.", copies: 2 },
  { id: "serpent", name: "Tide Serpent",  suit: "tide",  kind: "spirit", cost: 3, atk: 4, hp: 3, art: "🐍", text: "Counts tides in heartbeats.", copies: 3 },
  { id: "owl",     name: "Dusk Owl",      suit: "moon",  kind: "spirit", cost: 3, atk: 3, hp: 4, art: "🦉", spark: "draw", text: "Spark: draw a card.", copies: 2 },
  { id: "golem",   name: "Stone Golem",   suit: "bloom", kind: "spirit", cost: 4, atk: 3, hp: 7, art: "🗿", guard: true, text: "Guard: a dreaming wall.", copies: 2 },
  { id: "kirin",   name: "Ember Kirin",   suit: "ember", kind: "spirit", cost: 5, atk: 6, hp: 5, art: "🦄", swift: true, text: "Swift: hooves of coals.", copies: 1 },
  { id: "dragon",  name: "Lantern Dragon", suit: "moon", kind: "spirit", cost: 6, atk: 7, hp: 7, art: "🐉", text: "Scales like lit windows.", copies: 1 },
  { id: "bloom",   name: "Heal Bloom",    suit: "bloom", kind: "spell",  cost: 2, art: "🌸", spell: "heal", text: "Restore 5 life.", copies: 2 },
  { id: "starfall", name: "Starfall",     suit: "moon",  kind: "spell",  cost: 5, art: "☄️", spell: "starfall", text: "Deal 3 to all foes.", copies: 2 },
];

export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) for (let i = 0; i < card.copies; i++) deck.push(card.id);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

# emberfall-duels-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hklkalok/emberfall-duels-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hklkalok/emberfall-duels-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duels** — a lantern-spirit card duel against the Keeper of the
Last Lantern. Both duelists start at 30 life with a 24-card deck. Spend
growing energy to summon spirits from four suits (Ember, Tide, Moon, Bloom),
wake them next turn — Swift spirits strike at once — fight through Guards,
and land Heal Bloom or Starfall at the moment that turns the table. The
Keeper plays its dearest cards, clears your Guards, takes favourable trades
goes for your face when the way is open, and takes lethal the moment it sees it.

Features:

- A complete duel: title screen, table with both hands, life totals, energy,
  deck counts, victory and defeat screens with match stats and a rematch
- Eleven original cards with readable cost gems, attack shields and health
  hearts, told apart by suit colour and shape
- Mouse and full keyboard play (1–8 play, Tab picks an attacker, arrows aim,
  Enter strikes, E ends the turn)
- Synthesized WebAudio chimes, rising embers, floating damage — no assets,
  no network, plain static files under `game/`

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>

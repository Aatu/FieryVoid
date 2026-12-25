# Fiery Void — Strategic Campaign Manual

*A complete player and Campaign Master (CM) reference covering every UI screen, control, and rule in the Fiery Void Campaign Layer.*

---

## Table of Contents
1. [Overview](#1-overview)
2. [Campaign Hub & Setup (`campaigns.php`)](#2-campaign-hub--setup-campaignsphp)
3. [Map Layer Studio](#3-map-layer-studio)
4. [Campaign Economy & Fleet Modeler (Setup)](#4-campaign-economy--fleet-modeler-setup)
5. [Campaign Play Interface (`campaignPlay.php`)](#5-campaign-play-interface-campaignplayphp)
6. [The Campaign Turn Loop & Phases](#6-the-campaign-turn-loop--phases)
7. [Economy, Bureaucracy, Colony Tiers & Planet Quality](#7-economy-bureaucracy-colony-tiers--planet-quality)
8. [Fleet HQ Upgrades, Admirals, Raid Commanders & Reinforcements](#8-fleet-hq-upgrades-admirals-raid-commanders--reinforcements)
9. [Facilities & Orbital Construction](#9-facilities--orbital-construction)
10. [Movement, Hyperspace, Stances & Fog of War](#10-movement-hyperspace-stances--fog-of-war)
11. [Supply Network, Convergence, Raiding & Repairs](#11-supply-network-convergence-raiding--repairs)
12. [Combat Declaration, FV Tactical Bridge & CPU Defense](#12-combat-declaration-fv-tactical-bridge--cpu-defense)
13. [Diplomacy & Campaign History](#13-diplomacy--campaign-history)

---

## 1. Overview

The **Fiery Void Campaign Layer** adds a strategic 4X turn-based galaxy map on top of Fiery Void's tactical ship-to-ship combat engine:

* **Strategic Layer (`FVCampaign` database):** Star systems, jump gate corridors, fog of war, planetary economies, shipyards, fleet movement, diplomacy, and combat declarations.
* **Tactical Layer (`B5CGM` database):** When opposing fleets clash and at least one commander declares **Attack** (or **Defend**), the campaign automatically generates a real **Fiery Void tactical battle** with **12-category Simultaneous Movement**, system-derived terrain, and exact carryover of ships, upgrades, and prior damage. When the battle ends, surviving ship damage, destroyed sections, losses, and forced retreats sync straight back to the galaxy map.

---

## 2. Campaign Hub & Setup (`campaigns.php`)

The **Campaign Hub** is the entry point for all campaigns:

* **Your Campaigns:** Lists active and setup campaigns you are playing in or managing as Campaign Master (CM), with a turn-ready indicator and an **Open** button.
* **Join Campaigns:** Lists open campaigns and campaigns where you hold a reserved invite slot.
* **Recent Campaign Activity:** Shows public phase-change activity across campaigns (click to inspect public campaign info).
* **New Campaign:** Opens the **Campaign Setup Modal**.

### Campaign Setup Modal
* **Campaign Name, Players (2–16), Rule Set:** Core settings. Slot 1 is automatically assigned to the creator as **Campaign Master (CM)**.
* **Player Slots & FV Invites:** Reserve slots for specific Fiery Void usernames or leave slots open for anyone to join.
* **Accepted Races / Factions:** Filter by **Tier 1 / 2 / 3 / Ancient / Other**, toggle **Show Custom Races**, search by name, or click **All / None**.
* **Campaign Map Preview:** Live miniature galaxy preview with a **Setup Campaign Map** button opening the Map Layer Studio.
* **Campaign Economy & Fleet Caps:** Live summary of starting credits, Fleet HQ caps, upkeep, and equal-share fleet estimates, with a **Configure Economy & Model** button opening the Economy & Fleet Modeler.
* **Export / Import Settings (JSON):** Save your entire campaign configuration (name, rule set, players, accepted races, map config, economy/supply/bureaucracy rules, CPU defense difficulty, and planet qualities) to a `.json` file or re-import it later to recreate or share balanced templates.

### Campaign Lobby (Pre-Start)
Once generated, campaigns open in **Setup & Lobby**:
* Joined players choose their **Race/Faction** and **Empire Color** (from 12 distinct colors).
* Choosing a race auto-populates that player's starting 3-star home cluster (1 Homeworld + 2 Standard Colonies) inside their Start Zone, linked via Jump Gate to the corridor gateway star.
* Players click **Ready to Start**. Once all joined players are ready, the campaign activates and enters **Initial Fleet Build**.

---

## 3. Map Layer Studio

Opened from **Setup Campaign Map** inside Campaign Setup:

* **Generator Tab:** Configure map width/height, star system count, **Habitable Planet Rate (%)**, **Resource Abundance**, regions, minimum star spacing, start zone diameter, **Jump Gate Corridors (1–4)**, and gate density.
* **Customize Map Tab:**
  * **All / Neutral Systems / Homesystems / Space Terrain** subtabs to inspect, move, add, or edit individual stars, planets, moons, asteroid belts, nebulae, jump gates, and race blueprint clusters.
  * **Inline System & Planet Views:** Edit individual planetary bodies, habitability, resources, and moons.
* **Toolbar Controls:** Toggle **Hyperspace Beacons**, switch **Fullscreen** mode, toggle floating panels, and **Export / Import Map ZIP** (CSV-based archive).

---

## 4. Campaign Economy & Fleet Modeler (Setup)

Opened via **Configure Economy & Model** in Campaign Setup. Every economic parameter is saved per campaign:

### Editable Parameters (Left Column)
| Parameter | Default | Description |
|---|---:|---|
| **Starting Credits / Fleet** | `3,000 pts` | Initial fleet build budget per player |
| **Base Fleet Limit (HQ Lv 1)** | `3,000 pts` | Max points per mobile fleet at Fleet HQ Lv 1 |
| **Fleet HQ Size Bonus** | `+500 pts/lvl` | Additional max fleet size per HQ level above Lv 1 |
| **Fleet HQ Max Level** | `4` | Maximum Fleet HQ tier (`1..8`) |
| **Base Ship Upkeep** | `10%` | Per-turn upkeep on all active ship points |
| **Fleet HQ Upkeep Base (% at Lv 2)** | `2%` | Escalating fixed HQ upkeep (`0% / 2% / 5% / 9%...` of max fleet size) |
| **System Defense Fleet** | `800 pts` | Point cap for `SYSTEM_DEFENSE` garrisons |
| **Raid Commander Cap** | `1,200 pts` | Max fleet size controlled by a Raid Commander |
| **CPU Defense Difficulty** | `Normal` | FV CPU opponent difficulty (`Normal` or `Hard`) for uncommanded defenses |
| **Supply Base Lv 1 (pts)** | `300 pts` | Base supply capacity for fighters, missiles & std repairs |
| **Supply Bonus / Level** | `+200 pts/lvl` | Additional supply capacity per Supply Base upgrade (`300 / 500 / 700 / 900`) |
| **Non-Gate Supply Loss** | `10% / 1u` | Supply transit loss per `1.0u` between non-gate systems |
| **Jump Gate Supply Loss** | `0% / hop` | Supply transit loss across Jump Gate → Jump Gate hops |
| **Homeworld Income** | `400 / turn` | Fixed Homeworld income (`1.0×` quality) |
| **Colony Base Income** | `150 / turn` | Multiplied by Planet Quality |
| **Outpost Upkeep** | `50 / turn` | Flat upkeep (`-50/t`) for Outposts |
| **Found Outpost Cost** | `200 pts` | Lump-sum cost to claim an unclaimed system as an Outpost |
| **Outpost → Colony Cost** | `600 pts` | Lump-sum cost to upgrade an Outpost to a Colony |
| **Planet Quality Multipliers** | `0.6 / 0.8 / 1.0 / 1.2 / 1.4` | Poor, Marginal, Standard, Rich, Pristine |

### Live Economy & Fleet Modeler (Right Column)
Updates in real time as you adjust economy settings, map settings, or player count:
* **Equal-Share Empire Calculation:** Uses your current map's habitable neutral systems and neutral planet quality distribution to model each player's equal share (`1 Homeworld + 2 Starting Colonies + floor(habitableNeutral / players)`).
* **Defense Garrison Coverage Selector:** Test `Border Worlds (up to 6)`, `None`, `Half of Planets`, or `All Planets`.
* **KPI Cards:** Starting Rebuild Pace, Equal-Share Gross Income, Break-Even Max Fleets, and Active War Fleets (10-turn rebuild pace).
* **Gross Allocation Bar:** Visual split between Mobile Fleet Upkeep, SDF Garrisons, and 10-Turn Rebuild Reserve.
* **Fleet HQ Progression Table:** Shows every HQ tier (`Lv 1 → Lv N`), its fleet count × fleet size, combined ship + HQ upkeep, planets needed (break-even & 10-turn rebuild), and whether it fits the map's equal share.

---

## 5. Campaign Play Interface (`campaignPlay.php`)

### Top HUD Bar
* **Campaign Title & Kicker:** Displays the campaign name.
* **Turn Badge (`Turn N`):** Current campaign turn number.
* **Phase Badge:** Current phase name (hover for description).
* **Ready Counter (`X / Y Ready`):** How many joined players have ended the current interactive phase.
* **Treasury Pill (`650 pts (+455/t · BP 6/8)`):** Current credits, projected net income/turn, and current **Bureaucracy Points (`BP Used / Cap`)**. Hover for an itemized breakdown; **click to open the Economy Ledger**.
* **Commander & Faction Badge:** Your color dot, username, and faction.
* **`Command ▾` Dropdown Menu** *(always visible)*:
  * **Economy Ledger:** Opens the 5-tab Empire Economy Ledger (Overview & Homeworld Upgrades, Systems, Fleets, Supply Network, Construction Queue).
  * **Diplomacy & Standings:** Opens the Diplomatic Relations & Declared Standings Matrix.
  * **Fleet Manager:** Opens the Fleet Manager (manage **Admirals & Raid Commanders** with racial portraits, assign commanders to fleets, group/merge fleets, rename, inspect SCS, change stances).
  * **Campaign & Battle History:** Opens the Imperial Archives (all tactical battle records & full campaign activity log).
* **FV Fleet Builder** *(shown during Initial Fleet Build)*: Opens Fiery Void's Fleet Builder (`gamelobby.php?campaignId=...`) to assemble your starting fleet.
* **End Phase / End Turn Button:** Marks you ready for the current interactive phase (click again to undo before all players lock in).
* **`CM Functions ▾`** *(Campaign Master only)*: Includes **Close Campaign** (permanently deletes the campaign and all its data).
* **Campaign Hub:** Returns to `campaigns.php`.

### Phase Flow Bar & Phase Action Bar
* **Phase Flow Bar:** Displays progress across `Initial Fleet › 1. Deploy › 2. Orders › 3. Resolve › 4. Declare › 5. Combat › 6. Clean Up`.
* **Phase Action Bar** *(directly beneath the phase bar)*: Shows a phase-specific toggle button during key phases:
  * **Initial Fleet:** `Purchase Starting Fleet` (toggles Initial Fleet Banner)
  * **1. Deploy:** `Deploy Ships (N)` (toggles the draggable Deploy Ships Panel)
  * **4. Declare:** `Combat Declarations (N pending)` (toggles the draggable Combat Decisions Panel)
  * **5. Combat:** `Active Combats (N)` (toggles the draggable Current Turn Combats Panel)

### Galaxy Map Canvas
* **Pan & Zoom:** Click-drag empty space to pan; scroll wheel or bottom-left **`-` / `100%` / `+`** buttons to zoom.
* **Sensors Button:** Toggles all friendly sensor range rings on the galaxy map.
* **Supply Button:** Toggles the **Supply Line Overlay**, drawing shortest-loss supply corridors from your Supply Bases to every active fleet, showing **total supply points present**, transit loss (`%` and `pts`), multi-base convergence (`[N bases]`), `SUPPLY CUT OFF`, and `RAIDED` system rings.
* **Star Systems:** Colored by owner, with subtle resource/homeworld halos. Clicking a system focuses it and opens **System Details** on the far left.
* **Adaptive Fleet Icons & Supply Pills:** Fleet badges fan out symmetrically around the upper arc of each star with guaranteed non-overlapping spacing; Supply Overlay pills adaptively shift to the first unobstructed position around each system so they never cover fleet icons, combat badges, or system labels.
* **System Facility Bar:** Compact icon bar beneath each system's name (Shipyards, Star Bases, Sensor Stations, Supply Bases, Bureaucracy Hubs, Mining Stations, etc.).
* **Combat Icons:** Positioned centered above contested systems (clearing orbiting fleet icons). **Gray** when undeclared, **red** on Attack/Defend or active Battle, **blue** on Retreat; enlarges on mouseover. Clicking opens the Combat Declaration / Resolution dialog.
* **Retreat Preview Arrow:** Dashed cyan vector line showing your exact retreat leg while Retreat is selected in `4. Combat Declaration`.

![Galaxy Map Supply Overlay, Adaptive Fleet Icons & Contested Combat Badge](docs/campaign-manual/supply-overlay.jpg)
*Galaxy Map with the Supply Overlay enabled: green dashed Jump Gate supply corridor from Minbari Prime to Contested Crossroads, adaptive side-by-side fleet icons, combat declaration badge, and non-overlapping supply pill.*

### Right-Side Outliner (`Empire Overview`)
* **Your Systems:** Lists all owned systems with `HOME` / `YARD` / build-queue badges, a **pin icon** (opens System Hex View), and an **expand chevron (`▾`)** listing clickable buildings, build queues, and quick action buttons (`Manage`, `Build Ships`, `Facilities`, `System View`).
* **Your Fleets & Ships:** Lists all your fleets (with stance badges, ship counts, and clickable ship sub-rows) plus any un-deployed reserve ships.

### Left-Side Selection Details Window (`#cpDetailsPanel`)
Defaults to the **far left side** of the screen (draggable by its title bar):
* **System Details:** Owner, coordinates, colony tier, planet quality & multiplier, net income/turn, planets/resources/moons, quick **Found Outpost** or **Upgrade Outpost → Colony** button, clickable **Buildings & Facilities** list, clickable **Fleets Present** list, and a 2×2 equal-size action grid (`System Hex Map`, `Manage System`, `Build Ships`, `Build Facilities`).
* **Building Details:** Status, hull %, supply status, FV unit class, orbiting planet, description, and contextual interactive buttons (`Build Ships` on Shipyards, `Fleet Manager` & `Economy Ledger` on Fleet HQs, `Cancel & Refund` on in-build facilities, `Manage Facilities`, `← System Details`, and `Open System Hex Map`).
* **Fleet Details:** Sensor range, jump speed, hyperspace capability, **Order Move** / pending move route breakdown (with per-leg detection risk), **Fleet Stance** selector, assigned vessels list, and **Inspect Fleet (SCS)** (opens the draggable/resizable in-page SCS inspector).
* **Hex Details:** Shows all objects located in a clicked system hex.

### Star System Tactical Hex Map & System Management Modal
* **Star System Hex Map (`15×9`):** Numbered tactical hexes (`0805` center star), planets, moons, asteroid belts, orbital stations, and fleets. Clicking a planet opens the inline **Planet View** sidebar.
* **System Management Modal (`3 Tabs`):**
  1. **Overview & Queue:** Colony tier, planet quality, net income, Outpost → Colony upgrade button, active build queues (with **Cancel & Refund**), and operational facilities.
  2. **Shipyard (Build Ships):** Launch the full Fiery Void Fleet Selector to queue new ships. Optionally pick a **Destination on Completion** (any Commander-led fleet) so all ships finishing together auto-launch as a flank-speed **Reinforcement Convoy**.
  3. **Facilities & Planets:** Select any planet or asteroid belt in the system and queue orbital structures or colonies/outposts (Homeworld Government Capital and Fleet HQ are upgraded directly from the Economy Ledger Overview).

---

## 6. The Campaign Turn Loop & Phases

### Pre-Loop
* **Setup & Lobby (`campaign_setup`):** Players join, pick races/colors, and ready up.
* **Initial Fleet Build (`campaign_initial`):** Players spend their starting credits (default `3,000 pts`) in the FV Fleet Builder to build their starting fleet at their Homeworld Starship Yard.

### Repeating Turn Loop
*(Before every `1. Deploy` on Turn 2+, the server automatically runs **Pre-Deploy Supply Check**: updates supply lines, resupplies ordnance/fighters, repairs in-supply units, completes finished build queues, and increments the turn counter.)*

1. **`1. Deploy Ships` (`campaign_deploy`):**
   * **Turn 1:** Deploy your starting ships to any system you own, creating or joining fleets.
   * **Turn 2+:** Newly built (`BUILT`) ships can only be deployed at an owned system with an active **Starship Yard**.
   * Both **Fleet HQ max mobile fleet count** and **per-level max fleet size** are enforced.
2. **`2. Player Turns / Orders` (`campaign_orders`):**
   * Queue ship construction at Shipyards and facility construction on planets/belts.
   * Found Outposts (`200 pts`) on unclaimed systems or upgrade Outposts → Colonies (`600 pts`).
   * Issue **Fleet Move Orders** and change **Fleet Stances**.
   * Fleets locked into a Retreat from the prior turn cannot have their move order cancelled or overwritten.
3. **`3. Process Orders` (`campaign_process_orders`, automatic):**
   * Executes all pending `MOVE_FLEET` orders (advancing each fleet 1 turn's worth of legs along its plotted route).
   * If **0 contested systems** exist after movement, the campaign **automatically skips** both `4. Combat Declaration` and `5. Combat Resolution` straight to **`6. Clean Up`**.
4. **`4. Combat Declaration` (`campaign_combat`):**
   * Any system containing active fleets from **2 or more players** is contested and displays a clickable Combat Icon above the star (**gray** until you choose).
   * Players choose **Attack** (or **Defend** if they own the system) or **Retreat** via the map icon or the **Combat Declarations** phase panel.
   * Opponent choices remain **hidden** until all players lock in via **End Combat Declaration**.
   * Selecting **Retreat** previews the withdrawal arrow on the galaxy map; choices can be changed freely until locking in.
5. **`5. Combat Resolution` (`campaign_combat_resolution`):**
   * Automatically skipped straight to `6. Clean Up` if **every** contested system ended in mutual Retreat.
   * For every contested system where at least one side declared **Attack / Defend**, the server **automatically generates a Fiery Void tactical battle** on phase entry.
   * Players cannot click **End Combat Resolution** while active combats remain unresolved (blocked with a popup warning).
6. **`6. Clean Up` (`campaign_post_combat_repair`):**
   * Upon entering Clean Up, **turn income & upkeep** are calculated and applied to every player's treasury.
   * Players review damage/repairs and click **End Clean Up** to roll into the next turn's automatic Supply Check and **`1. Deploy Ships`**.

---

## 7. Economy, Bureaucracy, Colony Tiers & Planet Quality

$$\text{Net Income / Turn} = \underbrace{(\text{Homeworld} + \sum \text{Colonies} \times \text{Quality})}_{\text{Gross}} - \underbrace{\text{Overextension}}_{\text{if BP > Cap}} - \underbrace{(50 \times \text{Outposts})}_{\text{Outpost Upkeep}} - \underbrace{\text{Gov Cap + Fleet HQ Upkeep}}_{\text{Homeworld Upgrades}} - \underbrace{(10\% \times \text{Active Ship Pts})}_{\text{Mobile + SDF Upkeep}} \pm \underbrace{\text{Raid Siphons}}_{\text{Supply Raiding}}$$

* **Settlement:** Applied once per turn on entering **6. Clean Up**. Destroyed ships and ships still `IN_BUILD` do not pay upkeep. Treasury clamps at `≥ 0`.

### Bureaucracy & Homeworld Government Capital
Imperial expansion is governed by **Bureaucracy Points (BP)** produced by your Homeworld's **Government Capital** (upgraded directly in **Economy Ledger → Overview**, not built as separate stations):

| Territory / Facility | Admin Burden (BP) | Notes |
|---|---:|---|
| **Homeworld** | **`0 BP`** | Seat of government; always free |
| **Outpost** | **`1 BP`** | Frontier claim / sensor post |
| **Colony** | **`3 BP`** | Base administrative burden |
| **Colony + Bureaucracy Hub (`350 pts`)** | **`2 BP` (`-1 BP`)** | Reduces that Colony's burden from `3 → 2 BP` |

| Gov Capital Level | Bureaucracy Cap (BP) | Upgrade Cost | Turn Upkeep |
|---|---:|---:|---:|
| **Lv 1** *(Starter)* | **`8 BP`** | Free | `0 / turn` |
| **Lv 2** | **`14 BP`** (`+6`) | `400 pts` | `-40 / turn` |
| **Lv 3** | **`22 BP`** (`+8`) | `750 pts` | `-100 / turn` |
| **Lv 4** *(Max)* | **`32 BP`** (`+10`) | `1,200 pts` | `-180 / turn` |

* **Hard Cap vs. Soft Overextension:** Founding a new Outpost (`+1 BP`) or upgrading an Outpost → Colony (`+2 net BP`) is blocked if it would exceed your BP cap. If conquest or losing a Bureaucracy hub pushes you involuntarily over cap, an **Overextension Penalty** of **`-15%` gross colony income per excess BP** (capped at `-75%`) applies until you upgrade your Government Capital or build Bureaucracy hubs.

### Colony Tiers (3 Levels + Unclaimed)
| Tier | Net Income (at `1.0×`) | Expansion Cost | Notes |
|---|---:|---:|---|
| **Unclaimed (`NONE`)** | `0 / turn` | `200 pts` to Found Outpost | Must be claimed in `2. Orders` |
| **Outpost (`OUTPOST`)** | **`-50 / turn`** | `600 pts` to Upgrade → Colony | Flat upkeep regardless of planet quality |
| **Colony (`COLONY`)** | **`+150 / turn × Quality`** | — | Core economic growth engine (3-turn payback on Standard world) |
| **Homeworld (`HOMEWORLD`)** | **`+400 / turn`** | Max 1 per player | Fixed at `1.0×` quality |

### Planet Quality Multipliers (Colonies Only)
| Quality | Multiplier | Colony Income / Turn |
|---|---:|---:|
| **Poor** | `0.6×` | `+90 / turn` |
| **Marginal** | `0.8×` | `+120 / turn` |
| **Standard** *(Starting Colonies)* | `1.0×` | `+150 / turn` |
| **Rich** | `1.2×` | `+180 / turn` |
| **Pristine** | `1.4×` | `+210 / turn` |

### Economy Ledger (`Command ▾ → Economy Ledger`, or click the Treasury Pill)
* **Overview & Projection:** 4 KPI cards (Treasury, Net Income, **Bureaucracy BP**, **Fleet HQ Command**), **Homeworld Upgrades** cards (**Government Capital Lv 1→4** & **Fleet HQ Lv 1→4**), Income vs. Recurring Expenses balance sheet, and a **5-Turn Projection Table**.
* **Systems & Income:** Itemized table of every owned system, tier, quality, facility count, and net income.
* **Fleets & Repairs:** Itemized upkeep per mobile fleet, SDF, and unassigned ship, plus a **Damaged Units & Repairs** table showing hull %, supply status, shipyard requirement, and estimated turns to 100%.
* **Supply Network:** Capacity / Used / Lost / Available KPIs, active **Supply Bases** with **Upgrade (Lv 1→4)** buttons, and **Fleet Supply Corridors** (source bases, hops, loss %, lost pts, demand, and `Supplied` / `Raided` / `Short` / `Cut Off` status).
* **Construction Queue:** Itemized `IN_BUILD` ships (cost, turns left, future upkeep), `IN_BUILD` facilities, and operational infrastructure counts.

---

## 8. Fleet HQ Upgrades, Admirals, Raid Commanders & Reinforcements

There is **no longer a hard limit on the number of fleets** you can create. Instead, interstellar movement and human control in tactical battles are governed by your **Admirals** and **Raid Commanders**, whose caps scale with your Homeworld **Fleet HQ** upgrade level (`Lv 1 → Lv 4`, upgraded in **Economy Ledger → Overview**):

| Fleet HQ Level | Upgrade Cost | Max Admirals | Admiral Fleet Cap | Max Raid Commanders | Raid Fleet Cap | Fixed Fleet HQ Upkeep |
|---|---:|---:|---:|---:|---:|---:|
| **Lv 1** *(Starter)* | Free | **1** | `3,000 pts` | **1** | `1,200 pts` | `0%` (`0 / turn`) |
| **Lv 2** | `600 pts` | **2** | `3,500 pts` | **2** | `1,200 pts` | `2%` (`-90 / turn`) |
| **Lv 3** | `900 pts` | **3** | `4,000 pts` | **3** | `1,200 pts` | `5%` (`-225 / turn`) |
| **Lv 4** *(Max)* | `1,200 pts` | **4** | `4,500 pts` | **4** | `1,200 pts` | `9%` (`-405 / turn`) |

### Admirals & Raid Commanders (Fleet Manager)
* **Free Assignable Roster:** Recruit, rename, assign, unassign, or dismiss Admirals and Raid Commanders for free (up to your Fleet HQ cap) in **Command ▾ → Fleet Manager** during `Initial`, `Deploy`, or `Orders` phases. (Locked during Combat phases to prevent teleporting commanders into active battles.)
* **Movement Requirement:** A fleet **must** have an assigned **Admiral** (up to `maxFleetPoints`) or **Raid Commander** (up to `raidFleetPoints`) to receive manual movement orders. Uncommanded fleets remain stationary (garrisons / SDFs).
* **Tactical Battle Control:** If you have at least one Admiral or Raid Commander present in a contested system, **you control all of your forces** in the Fiery Void tactical battle. If you have **no commander present** (e.g., an uncommanded SDF or garrison), your defending forces are automatically controlled by the **Fiery Void CPU Opponent** (`Normal` or `Hard` difficulty).
* **Fleet Destruction:** If a commanded fleet is destroyed in battle, its commander safely returns to your reserve pool.

### Racially Accurate Commander Portraits
Commanders automatically receive a portrait matched to your chosen faction (and can be customized in the Fleet Manager):

| Earth Alliance | Minbari | Centauri | Narn | Drazi | Brakiri |
|:---:|:---:|:---:|:---:|:---:|:---:|
| ![Earth Alliance](source/public/img/campaign/portraits/earth_alliance.jpg) | ![Minbari](source/public/img/campaign/portraits/minbari.jpg) | ![Centauri](source/public/img/campaign/portraits/centauri.jpg) | ![Narn](source/public/img/campaign/portraits/narn.jpg) | ![Drazi](source/public/img/campaign/portraits/drazi.jpg) | ![Brakiri](source/public/img/campaign/portraits/brakiri.jpg) |

| Abbai | Dilgar | Vree | Orieni | Raiders | Fleet Officer |
|:---:|:---:|:---:|:---:|:---:|:---:|
| ![Abbai](source/public/img/campaign/portraits/abbai.jpg) | ![Dilgar](source/public/img/campaign/portraits/dilgar.jpg) | ![Vree](source/public/img/campaign/portraits/vree.jpg) | ![Orieni](source/public/img/campaign/portraits/orieni.jpg) | ![Raiders](source/public/img/campaign/portraits/raiders.jpg) | ![Generic](source/public/img/campaign/portraits/generic.jpg) |

### Flank-Speed Auto-Reinforcement Convoys
* When queuing ships at a Shipyard, you may select a **Commander-led fleet** under **Destination on Completion**.
* All ships finishing on the same turn at that shipyard with the same target fleet automatically bundle into a single **Reinforcement Convoy** (`FAST_MOVE` / Flank Speed `3.0u/turn`).
* **Automated Tracking:** Convoys are not player-controlled; each turn during `3. Process Orders`, the convoy dynamically recalculates the fastest route to its target fleet's *current* system and auto-merges on arrival (respecting the target fleet's point cap).
* **Interception:** If an enemy intercepts a convoy en route, you still choose **Fight** or **Retreat** in Combat Declaration — if you choose not to retreat, the uncommanded convoy defends using the **CPU Opponent**.

### System Defense Fleets (`SYSTEM_DEFENSE` Stance)
* Capped at **`800 pts`** per fleet (`-80 / turn` upkeep at 10%).
* Cannot be given interstellar movement orders (bound to their assigned star system).
* Defended by the **CPU Opponent** unless you station an Admiral or Raid Commander in that system.

---

## 9. Facilities & Orbital Construction

Queued during **`2. Player Turns (Orders)`** via **System Management → Facilities & Planets** (1-turn build time; can be cancelled for a full refund during Orders):

| Facility | Cost | Requires | Role |
|---|---:|---|---|
| **Colony** | `400 pts` | Habitable Planet | Establishes a planetary Colony, unlocking orbital structures |
| **Outpost** | `250 pts` | Any Planet / Asteroid Belt | Frontier outpost (`2u` sensor range); allows Mining Stations |
| **Mining Station** | `300 pts` | Colony or Outpost | Extracts planetary/asteroid resources |
| **Bureaucracy** | `350 pts` | Colony | Imperial administrative hub; reduces this Colony's Admin Burden by **`-1 BP`** (`3 → 2 BP`) |
| **Long Range Sensor Station** | `400 pts` | Colony | Extends system sensor coverage to `3u` |
| **Starship Yard** | `500 pts` | Colony | Constructs ships, deploys Turn 2+ ships, and replaces destroyed ship sections |
| **Supply Base** | `450 pts` | Colony | Provides supply (`300 pts` at Lv 1; upgradable to Lv 4 in Supply Ledger) for repairs, fighters & missiles |

*(Note: **Government Capital** and **Fleet HQ** are upgraded directly from your Homeworld via **Economy Ledger → Overview**, not built as separate orbital stations.)*
| **Star Base** | `750 pts` | Colony | Fortified orbital defense station |
| **Mine Field** | `200 pts` | Colony | Defensive orbital minefield protecting Colony approaches |

---

## 10. Movement, Hyperspace, Stances & Fog of War

### Hyperspace Travel Rules
* **Jump Gate Network (`GATE`, up to `3.0u`/turn):** Available between any two systems with Jump Gates (Homeworlds always have Jump Gates). **100% detection risk**, works for all fleets (even without Jump Engines).
* **Hyperspace Beacon 1u (`HSB_1`, `≤ 1.0u`/turn):** Requires a Jump-Capable fleet. **0% detection risk** (stealth jump).
* **Hyperspace Beacon 2u (`HSB_2`, `1.0u–2.0u`/turn):** Requires a Jump-Capable fleet. **0%–50% detection risk** scaling linearly with distance beyond `1.0u`.

### Fleet Stances (Changed During `2. Orders`)
| Stance | Label | Sensor Range | Speed / Pathing |
|---|---|---|---|
| `COMBAT_READY` | **Normal** | `1u` (`2u` w/ ELINT) | Standard `1u` / fastest route |
| `EXPLORATION` | **Exploration** | `+1u` bonus (`2u`, `3u` w/ ELINT) | Fastest route |
| `FAST_MOVE` | **Run Silent / Flank** | `0u` (low emissions) | `3u` Flank Speed / Stealth (`STEALTH` pathfinding) |
| `SYSTEM_DEFENSE` | **System Defense** | Local system | Immobile garrison (`800 pt` cap, no Fleet HQ slot) |

### Sensor Fog of War (Visibility Tiers)
* **Sources:** Owned System (`1u`), Outpost (`2u`), Long Range Sensor Station (`3u`), Fleet (`1u`, or `2u` with ELINT, `+1u` in Exploration stance, `0u` in Run Silent).
* **Tier 0 (Out of Range):** Star position & name only; enemy fleets hidden.
* **Tier 1 (Long-Range Scan):** Basic planet count; enemy fleets appear as **Unknown Contacts** (ship count estimate only).
* **Tier 2 (Close Scan):** System details, enemy fleet name/owner/ship classes & points visible; hull/stance redacted.
* **Tier 3 (Full Intel / Owned):** Full visibility of all units, hull %, stances, and facilities.

---

## 11. Supply Network, Convergence, Raiding & Repairs

Supply covers **fighter replacements (`30 pts/fighter`)**, **missile/ordnance resupply (`15 pts/volley`)**, and **standard hull/system repairs (`+25%` hull/turn at `0.5×` hull cost)** — not whole-ship point costs.

### Uninterrupted Paths & Distance Attrition
* Every active fleet draws supply along the **lowest-loss uninterrupted path** from your active **Supply Bases**:
  * **Jump Gate → Jump Gate hop:** **`0%` supply loss** *(configurable in Campaign Setup)*.
  * **Non-Gate hop (up to `2.0u`):** **`10%` supply loss per `1.0u`** of distance *(configurable)*.
* **Blockades:** Enemy-owned systems and systems occupied by an enemy **Admiral** fleet block supply transit (forcing rerouting or cutting the fleet off).

### Supply Base Levels & Multi-Base Convergence
Supply Bases can be upgraded (`Lv 1 → Lv 4`) in **Economy Ledger → Supply Network** to increase capacity and absorb transit loss over more jumps:

| Supply Base Level | Cost | Default Capacity | Transit Loss Buffer |
|---|---:|---:|---:|
| **Lv 1** *(Build)* | `450 pts` | **`300 pts`** | `0%` |
| **Lv 2** *(Upgrade)* | `350 pts` | **`500 pts`** | **`-2%`** |
| **Lv 3** *(Upgrade)* | `550 pts` | **`700 pts`** | **`-4%`** |
| **Lv 4** *(Upgrade)* | `800 pts` | **`900 pts`** | **`-6%`** |

* **Multi-Base Convergence:** When a single Supply Base does not have enough remaining capacity to meet a fleet's demand, **multiple reachable Supply Bases automatically converge** (lowest-loss base first) to add more available supply.

### Enemy Raid Fleet Commerce Raiding (Siphoning)
* If an enemy **Raid Commander** fleet sits in a transit system along your supply corridor, it does not sever the corridor — instead it **raids** it:
  * Adds **`+15%` transit supply loss** along that corridor.
  * **Siphons `15%` of the corridor's supply value** (minimum `25 pts/turn` per unique raided system, capped at `30%` of the victim's turn gross colony income) directly from the victim's treasury into the raider's treasury during **6. Clean Up**.

### Resupply & Repair Rules (Checked Automatically Before `1. Deploy Ships`)
* **In Supply (`in_supply = 1`) is REQUIRED for:**
  * **Replacement Ordnance:** Expended missiles/ordnance are automatically resupplied.
  * **Fighter Replacement:** Lost fighters are automatically replaced.
  * **Intact Section & System Repairs:** Damaged systems, intact hull sections, and **damaged/inoperative facilities** repair at **`+25%` hull per turn** (damaged facilities automatically return to `ACTIVE` status once repaired to `100%`).
* **Destroyed Sections Require a Shipyard:**
  * If a ship loses an entire **Structure section** (`destroyedSections` non-empty) in tactical combat, it **must be in an owned system with an active Starship Yard** to replace the destroyed section and return to `100%` / `DEPLOYED` status.
  * While in supply *without* a Shipyard, the ship still resupplies ordnance/fighters and repairs intact sections, but remains `DAMAGED` (flagged `Shipyard Required for Destroyed Section` in the Economy Ledger).
* **Out of Supply (`in_supply = 0`):** No ordnance resupply, no fighter replacement, and no ship/building repairs.

---

## 12. Combat Declaration, FV Tactical Bridge & CPU Defense

### Phase 4 — Combat Declaration
* Triggered whenever active fleets from **2 or more players** occupy the same system after `3. Process Orders` (otherwise auto-skipped).
* **Choices:**
  * **⚔ Attack (Pick Target)** *(or **🛡 Defend** if you own the star system)*: Forces Tactical Combat in `5. Combat Resolution`. When an **attacker** clicks **⚔ Attack**, the **Star System Map** automatically opens so the attacker can choose the exact **target hex or enemy building/facility** within the system (determining the battle's terrain and raid target). You can click **⚔ Attack** again to change your target before locking in.
  * **↩ Retreat:** Available only if an **enemy-free** system (neutral or friendly; does not have to be owned) is reachable in 1 leg toward your nearest owned system using the fastest available method (**Jump Gate ≤ 3u → 2u HSB → 1u HSB**). If no enemy-free system is reachable, Retreat is disabled and combat must occur.
* **Simultaneous Secrecy:** Opponents' choices show as **`Hidden`** until all players click **End Combat Declaration**.
* **Outcome on Lock-In:**
  * **Any player chose Attack/Defend:** Advances to **`5. Combat Resolution`** and automatically generates the FV tactical battle(s).
  * **All players chose Retreat (Mutual Retreat):** Queues a **locked** (`locked: true`) Retreat movement order on each retreating mobile fleet for the next `2. Orders` phase (cannot be cancelled or overwritten) and auto-skips `5. Combat Resolution` straight to `6. Clean Up`.

### Phase 5 — Combat Resolution & Fiery Void Tactical Bridge
* **Auto-Generated FV Game (`game.php?gameid=...`):**
  * **Simultaneous Movement with 12 Initiative Categories** (`initiativeCategories: 12`).
  * **Terrain:** Derived directly from the **attacker's chosen target hex/building** on the Star System Map (asteroids, moons, nebula, or open space). If no specific target was selected, falls back to the defender's fleet hex (owned system) or a random hex (neutral system).
  * **Preloaded As-Is:** Skips the Buying lobby and launches directly into **Turn 1 Deployment** with all 2+ players seated and every ship preloaded with its exact **upgrades/enhancements, carryover damage, and criticals**.
  * **CPU-Controlled Uncommanded Defense:** Any defending side with **no Admiral or Raid Commander** present in the contested system (e.g., an SDF garrison or an intercepted Reinforcement Convoy whose owner chose not to retreat) is automatically seated with Fiery Void's built-in **CPU Opponent** (`Normal` or `Hard` difficulty). Post-battle results sync back seamlessly to the real campaign player's fleets and ships.
* **Current Turn Combats Panel** *(via the `Active Combats` phase button under the phase bar)*:
  * Lists every combat this turn with its live **FV Turn & Status** (click **↻ Refresh** to poll live progress).
  * **Any player** can click **`⚔ Go to FV Game #ID`** (to play or spectate).
  * **Participants** click **`✓ Declare Combat Finished`** once the FV game is `FINISHED` or `SURRENDERED` (clicking early while the FV game is still active pops up a warning and refuses to proceed).
* **Post-Battle Sync & Forced Losing Fleet Retreat:**
  * Writes back every ship's final outcome: destroyed ships marked `DESTROYED`, surviving ships updated with exact remaining hull %, `destroyedSections`, `damagedSystems`, raw `tacDamage`, `tacCriticals`, and `enhancements`.
  * **Targeted Facility Damage:** If the attacker wins the battle and targeted an enemy building/facility (e.g., Shipyard, Supply Base, Bureaucracy Hub, Sensor Station), that facility is heavily damaged (**`25%` hull**, **`DAMAGED` / inoperative**) and ceases operating until repaired to `100%` while in supply (`+25%`/turn).
  * **Losing Fleet(s):** Must immediately retreat via **Jump Gate** or **Jump Engine** toward their closest owned enemy-free system. **If unable to retreat, the losing fleet is completely DESTROYED.**
* **End-Phase Guard:** Clicking **End Combat Resolution** while any battle is still unresolved pops up a warning (`You still have active combats...`) and blocks advancing.

---

## 13. Diplomacy & Campaign History

### Diplomacy & Standings (`Command ▾ → Diplomacy & Standings`)
* Displays all joined commanders, their empire color, CM badge, and Race/Faction.
* Lets you declare your diplomatic standing toward each other player:
  * **Allied** (Green) · **Non-Aggression Pact** (Cyan) · **Neutral** (Silver) · **Hostile** (Amber) · **At War** (Red)
* Displays the **Declared Standings Matrix (Row → Column)** showing every player's declared standing toward **all other players** in the campaign.

### Campaign & Battle History (`Command ▾ → Campaign & Battle History`)
* **Battle History Tab:** Permanent archive of every tactical battle across all turns, displaying Turn, System, FV Game `#ID`, Terrain, Outcome (Winners, Retreated Fleets, Trapped & Destroyed Fleets), per-ship final damage/destroyed status, and a link to the completed FV game.
* **Campaign Activity Log Tab:** Full chronological record of phase transitions, colony foundations/upgrades, diplomacy declarations, builds, and battle syncs.

<?php declare(strict_types=1);
/**
 * CPU opponent - what a bot can see and what its guns can do about it: the ENGAGEMENT TABLE
 * (TACTICAL_AI_PLAN.md section 5.1). Built for one decision and thrown away with it.
 *
 * ⚠️ FIRING LEGALITY IS THE CLIENT'S, exactly as movement legality is. The server writes any fire
 * order whose weapon id names a weapon (Firing::validateFireOrders) and resolves it: arc, range,
 * line of sight, "is it loaded", "is it switched on" are all asked by weaponManager.js alone. So an
 * order built here that the page would have refused is a bot CHEATING, and nothing downstream
 * would stop it. shot() is therefore a PORT of weaponManager.selectWeapon + targetShip, and
 * tests/ai/fireOracle.js replays its answers through the real weaponManager.js. Change a targeting
 * rule in the client and it must be ported here; change anything here and run both harness halves.
 *
 * The port is deliberately NARROWER than the page (principle P4): only direct-fire weapons with
 * nothing special about them, only uncalled shots, only at an enemy. Whatever it does not
 * understand it leaves alone - weaponBlock() and unitBlock() say why.
 *
 * Hit chance is never re-derived: it is Weapon::calculateHitBase on a tentative FireOrder, the
 * formula the Fire phase itself will use. ⚠️ That method is not free of side effects - an Expert
 * Gunner's once-per-battle bonus is SPENT (written to the database) by a Piercing or a called
 * shot - so with officers in the game Piercing modes are not looked at, and nothing here calls a shot.
 *
 * The gamedata handed in must be the bot's own load AFTER prepareForPlayer(): the per-viewer mask
 * is what keeps this honest (principle P2), and its beforeTurn() sweep is what fills the same
 * weapon fields the page reads.
 */
class AIView
{
    /** @var TacGamedata */
    public ?TacGamedata $gamedata = null;
    public ?int $botId = null;
    public $team = null;
    public ?int $turn = null;
    /* Which weapons are being aimed: ballistic ones in Initial Orders (stage T4 - the page takes
       a ballistic launch in that phase and no other), direct fire in every other phase. */
    public bool $ballistics = false;

    private ?array $blocked = null;             //blockedHexes, or an empty array
    private array $shots = array();     //cache: "shooter:weapon:mode:target" => shot or false
    private array $threat = array();    //cache: enemy id => expected damage it can deal
    private array $why = array();       //cache: the same key as $shots => why there is no shot ('arc', 'range', ...)
    private ?string $refusal = null;
    private array $sent = array();      //cache: weapon object id => array(its public properties, its payload or null)
    private array $mountOrder = array(); //cache: unit id => weapon object id => place in mounts()
    private array $shieldedUnits = array(); //cache: unit id => does it carry a Shield-type defence (shielded() - stage T9)
    private array $worst = array();     //cache: unit id => worstExposure()
    private array $overlaps = array();  //cache (stage T8): unit id => whole bearing => do 2+ entries of its hit table hold it ('locations': the table)
    private array $rolledDamage = array(); //cache (stage T9, M3-M5): "weapon object:mode:needed" => rollDamage()
    private array $pulseModels = array();  //cache (G1): a pulse weapon's state => pulseModel()
    private array $pulseMeans = array();   //cache (G1): pulseModel key|need => expectedPulses()
    private array $charged = array();      //cache (G1): "weapon object:charge" => the weapon's copy at that charge (charged()); kept, so no object id is reused
    private array $sustains = array();     //cache (W2): "weapon object:id" => sustainedTargets()
    private array $combineCounts = array(); //cache (W3): "unit id:class" => its mounts of a combining class not destroyed (combineMax)
    private ?array $listedAt = null;        //cache (W3): unit id => its place in the game's list of units (serverOrder)
    /* W3: the combined shot being priced (groupShot - members in the server's order, mode, the member found to fire, whether the engine
       combined them), read by engineHitBase; null at any other time. */
    private ?array $group = null;
    /* W3 - DECISION TIME IN MOVEMENT (2026-11-28): set by MoveDecider on the view of a Movement decision, where nothing but positions
       changes (EW stands from Initial Orders). A combining weapon's estimate prices every mode it may need (combineRate) - ~3 calls of the
       hit formula where any other gun needs one, which on the budget cut 21 of 24 Ipsha ship decisions (Normal; HEAD 1). With it on, the
       mode found best for a shooter's class at a unit is remembered by DISTANCE and is the only one priced at that distance again: its
       rate is the engine's, at the state asked; it can fall short of the best only where the best mode turns on the bearing alone (the
       section a shot meets). Off for every other decision, which keeps the full answer. */
    public bool $combineMemo = false;
    private array $bestModes = array(); //"shooter:kind:unit:distance" => the mode combineRate found best there
    private array $ceilings = array();  //"weapon object:criticals:combineMax" => its modes by combineCeiling, best first (combineRate)


    //Where TacGamedata::hideStealthShipMovement puts a unit this viewer may not see.
    const HIDDEN_Q = -10000;

    /* The seat's level and seed (stage T5f): what the bot is able to do (skill()) and what its random choices are drawn
       from (noise()). A view made without them plays Normal. */
    public $level = AIConfig::DEFAULT_LEVEL;
    private int $seed = 0;
    //The enemy unit id the fleet's heavy guns go for this Movement phase (stage T5f-3, the skill 'fleetFocus'), or null.
    public ?int $focus = null;
    //Plan 10.16: the bot's ships that move with the fleet, worked out once for this view (ShipDecider::fleetTable) - null until asked.
    public ?array $fleet = null;

    public function __construct(TacGamedata $gamedata, int $botId, string $level = AIConfig::DEFAULT_LEVEL, int $seed = 0)
    {
        $this->gamedata = $gamedata;
        $this->botId = (int)$botId;
        $this->turn = (int)$gamedata->turn;
        $this->ballistics = ((int)$gamedata->phase === 1);
        $this->team = $gamedata->getPlayerTeam();
        $this->blocked = is_array($gamedata->blockedHexes) ? $gamedata->blockedHexes : array();
        $this->level = isset(AIConfig::SKILLS[$level]) ? $level : AIConfig::DEFAULT_LEVEL;
        $this->seed = (int)$seed;
    }

    /* For the ladder harness only (selfPlayHarness --skill=hard:manoeuvres=swap): level => skill => value, read before
       AIConfig::SKILLS - a tuning question asked without editing the levels. Nothing in a game sets it. */
    public static $overrides = array();

    //One of the level's player skills (AIConfig::SKILLS).
    public function skill(string $name)
    {
        if (isset(self::$overrides[$this->level]) && array_key_exists($name, self::$overrides[$this->level])) return self::$overrides[$this->level][$name];
        return AIConfig::SKILLS[$this->level][$name];
    }

    /* A draw from the standard normal distribution, fixed by the seat's seed, the turn and $key - the same question gets
       the same answer, so a game replays exactly (plan 5.8). The global generators are left alone. */
    public function noise(string $key): int|float
    {
        $words = unpack('N2', hash('sha256', $this->seed . '|' . $this->turn . '|' . $key, true));
        $u1 = ($words[1] + 1) / 4294967297;
        $u2 = ($words[2] + 1) / 4294967297;
        return sqrt(-2 * log($u1)) * cos(2 * M_PI * $u2);
    }

    // ------------------------------------------------------------------ units

    //Is this unit on the board and alive, as far as this viewer can tell?
    public function onBoard(BaseShip $unit): bool
    {
        if ($unit->isDestroyed() || $unit->isTerrain()) return false;
        if ($unit->getTurnDeployed($this->gamedata) > $this->turn) return false;
        if (!empty($unit->removed)) return false; //docked in a hangar, or gone through a jump point

        $last = $unit->getLastMovement();
        if (!$last || !$last->position) return false;
        if ((int)$last->position->q <= self::HIDDEN_Q) return false; //hidden from this viewer

        return true;
    }

    //The bot's own units that are on the board.
    public function myUnits(): array
    {
        $units = array();
        foreach ($this->gamedata->ships as $unit) {
            if ((int)$unit->userid === $this->botId && $this->onBoard($unit)) $units[] = $unit;
        }
        return $units;
    }

    //Every unit the bot may aim at: hostile, visible, and a thing the page lets a player click.
    public function enemies(): array
    {
        $units = array();
        foreach ($this->gamedata->ships as $unit) {
            if ($this->team === null || $unit->team == $this->team) continue;
            if ((int)$unit->userid === $this->botId) continue;
            if (!$this->onBoard($unit)) continue;
            if ($unit->Huge > 0 || !$unit->isTargetableBy()) continue;
            $units[] = $unit;
        }
        return $units;
    }

    /* Why NONE of this unit's weapons may be given an order by the bot, or null when they may.
       The first group is the page's own refusals (weaponManager.targetShip's opening lines and
       selectWeapon); the second is P4 - states the bot has no handler for. */
    public function unitBlock(BaseShip $unit): ?string
    {
        if (!$this->onBoard($unit)) return 'not on the board';

        $flight = ($unit instanceof FighterFlight);
        if (!$flight && ($unit->isDisabled() || $this->pageDisabled($unit))) return 'disabled';
        /* Stage T9, M2: a Hunter-Killer flight is the bot's to fly and ram with - but not while it is Uncontrolled (ELINT jamming, a
           control-node shortfall): the server flies it and declares its rams (AutomatedMovement), and refuses a player's orders for it
           (Firing::validateFireOrders). */
        if (!empty($unit->remoteControl) && AutomatedMovement::isUnderAutomatedControl($unit, $this->gamedata)) return 'uncontrolled - the server flies it';
        if (HangarOps::bayCarrierAttachedTo($unit, $this->gamedata) !== null) return 'riding a docking bay';

        if (!empty($unit->trueStealth)) return 'stealth unit';        //firing reveals it: a decision the bot cannot make yet
        if (!empty($unit->mine)) return 'mine';                       //fires by itself
        //(M1/M14, 2026-12-11: a unit carrying a rider, or riding, is no longer left alone - riderBlock() holds the page's per-weapon rules)
        if (!empty($unit->skinDancing)) return 'skin dancing';
        if (JumpEngine::getUnitJumpingEngine($unit, $this->turn) !== null) return 'jumping out';

        return null;
    }

    /* M1/M14 (plans/M1_M14_BOARDING_IMPL.md Task 2) - weaponManager.targetShip's ATTACHMENT rules, per weapon (they replaced unitBlock's
       blanket "attached to another unit"): an attached FLIGHT fires only boarding weapons ('attached flight'); an attached ship fires no
       other weapon at its host ('host'), nor into a Grappling Claw's blind spot - the arc of a claw that holds the host ('claw blind spot':
       the page's tooltip says "Cannot Target", though its click and the server let it through - the bot keeps to the rule); a host never
       targets a unit attached to it ('rider' - "Parent cannot target the attached pod"). Null when none applies. */
    public function riderBlock(BaseShip $unit, Weapon $weapon, ?BaseShip $target): ?string
    {
        $boarding = BoardingRules::isBoarder($weapon) || !empty($weapon->isBoardingAction);
        if (!empty($unit->attached)) {
            if ($unit instanceof FighterFlight && !$boarding) return 'attached flight';
            if (isset($unit->attached[$target->id]) && !$boarding) return 'host';
            if (!$boarding && self::clawBlindSpot($unit, $target)) return 'claw blind spot';
        }
        if (!empty($unit->hasAttached) && isset($unit->hasAttached[$target->id])) return 'rider';
        return null;
    }

    //weaponManager.isTargetInGrapplingClawBlindSpot (Weapon::isTargetInGrapplingClawBlindSpot): $target on the arc of a claw of $shooter
    //that holds a host (hostShipId), by its bearing from the shooter
    public static function clawBlindSpot(BaseShip $shooter, ?BaseShip $target): bool
    {
        if ($shooter instanceof FighterFlight || empty($shooter->attached)) return false;
        $bearing = null;
        foreach ($shooter->systems as $system) {
            if (!($system instanceof GrapplingClaw) || $system->isDestroyed() || (int)$system->hostShipId <= 0) continue;
            if ($bearing === null) $bearing = $shooter->getBearingOnUnit($target);
            if (mathlib::isInArc($bearing, $system->startArc, $system->endArc)) return true;
        }
        return false;
    }

    /* shipManager.isDisabled, as the page asks it: a C&C carrying a "ship disabled" critical from
       before this turn. The server's own isDisabled() is asked as well (above) and the two do not
       always agree - an OSAT is never disabled to the server - so the bot fires only when BOTH
       let it. A base is the page's exception: it all but never calls one disabled. */
    private function pageDisabled(BaseShip $unit): bool
    {
        if (!empty($unit->base)) return false;

        $before = $this->turn - 1;
        foreach ($unit->systems as $system) {
            if ($system->displayName !== 'C&C') continue;
            foreach ($system->criticals as $critical) {
                if ($critical->phpclass !== 'ShipDisabledOneTurn' && $critical->phpclass !== 'ShipDisabled') continue;
                if ($critical->turn <= $before && ($critical->turnend == 0 || $critical->turnend >= $before)) return true;
            }
        }
        return false;
    }

    // ------------------------------------------------------------------ weapons

    /* The weapons of $unit the bot may order to fire now, as array('weapon' => Weapon,
       'fighter' => the Fighter carrying it, or null on a ship). */
    public function weapons(BaseShip $unit): array
    {
        $list = array();
        if ($this->unitBlock($unit) !== null) return $list;

        foreach ($this->mounts($unit) as $mount) {
            if ($this->weaponBlock($unit, $mount['weapon'], $mount['fighter']) === null) $list[] = $mount;
        }
        return $list;
    }

    //Where a weapon comes in its unit's mounts() - the order the server lists a unit's fire orders in.
    public function mountIndex(BaseShip $unit, Weapon $weapon): int
    {
        $key = (int)$unit->id;
        if (!isset($this->mountOrder[$key])) {
            $this->mountOrder[$key] = array();
            foreach ($this->mounts($unit) as $index => $mount) $this->mountOrder[$key][spl_object_id($mount['weapon'])] = $index;
        }
        $id = spl_object_id($weapon);
        return isset($this->mountOrder[$key][$id]) ? $this->mountOrder[$key][$id] : 0;
    }

    //Every weapon mount of a unit, usable or not.
    public function mounts(BaseShip $unit): array
    {
        $list = array();
        if ($unit instanceof FighterFlight) {
            foreach ($unit->systems as $fighter) {
                if (!($fighter instanceof Fighter)) continue;
                foreach ($fighter->systems as $system) {
                    if ($system instanceof Weapon) $list[] = array('weapon' => $system, 'fighter' => $fighter);
                }
            }
        } else {
            foreach ($unit->systems as $system) {
                if ($system instanceof Weapon) $list[] = array('weapon' => $system, 'fighter' => null);
            }
        }
        return $list;
    }

    /* Why the bot leaves this weapon alone this Fire phase, or null. "Not a plain gun" first
       (P4), then the page's own tests in the weapon's CURRENT mode; shot() asks loaded() again
       for the mode it tries. */
    public function weaponBlock(BaseShip $unit, Weapon $weapon, ?ShipSystem $fighter = null): ?string
    {
        if ($weapon instanceof DualWeapon || $weapon instanceof DuoWeapon) return 'compound weapon';
        if ($weapon instanceof JumpEngine) return 'jump engine';
        if ($weapon->isRammingAttack) return 'ramming';
        if ((bool)$weapon->ballistic !== $this->ballistics) return $weapon->ballistic ? 'ballistic' : 'direct fire';
        if ($weapon instanceof AmmoMissileRackS) return $this->rackBlock($unit, $weapon, $fighter);
        if ($weapon->preFires) return 'pre-firing weapon';
        /* W7: the hex weapons the bot aims by their own deciders - never offered as plain shots or launches, but fired (firesKind: not in
           NEVER_FIRED - a Proximity Laser is a gun the side can fight with, Posture::usableGuns). The Plasma Web stays 'hex-targeted' there:
           it damages fighters only, at 3 hexes. */
        if ($weapon instanceof ProximityLaserNew) return 'proximity laser';
        /* W9: the Limpet Bore Torpedo - a called shot only (canOnlyCalledShot), aimed by LimpetBoreDecider at the target's heaviest gun
           (limpetShot); never a plain launch. Not in NEVER_FIRED: it is a weapon the bot fires. */
        if ($weapon instanceof LimpetBoreTorpedo) return 'limpet bore';
        /* W8: the Antimatter Shredder - its hex mode (1) aimed by FireDecider's own hex options (shredderHex), its Antimatter Cannon modes
           (2, 3) offered as a gun's (modes() leaves the hex mode out) */
        if (($weapon->hextarget || !empty($weapon->hextargetArray)) && !($weapon instanceof AntimatterShredder)) return 'hex-targeted';
        if ($weapon->autoFireOnly || !empty($weapon->autoFireOnlyArray)) return 'fires by itself';
        //stage T9 (E1): only a weapon that splits in EVERY mode - see splitsIn(); the Ballistic Torpedo's split is ported (M8 - torpedoShot)
        if (!self::isTorpedo($weapon) && !$this->plainMode($weapon)) return 'split shots';
        //from here on some flags are read from the weapon's payload (flag()): only for a weapon that got this far
        if ($this->flag($weapon, 'duoWeapon') || $this->flag($weapon, 'dualWeapon')) return 'compound weapon';
        if ($this->flag($weapon, 'isBoardingAction')) return 'boarding';
        //(stage T9, M10: a split-arc mount is a plain gun - onArc asks every one of its arcs, as the page does)
        if ($this->flag($weapon, 'specialArcs')) return 'special arcs';
        if ($this->flag($weapon, 'hasSpecialTargeting') || $this->flag($weapon, 'canOnlyCalledShot') || $this->flag($weapon, 'reinforceAmount')) return 'special targeting';
        /* W8: an ANGULAR-SPREAD link (the Vree turrets - linkedFiringSpread 60) is offered as any gun is: FireDecider keeps a turret's
           weapons within its spread of each other (linkAllows - weaponManager.getLinkedFiringBlock). A same-target link on a direct-fire
           weapon (none today - the Thunderbolt's are racks: rackBlock) and a flight-exclusive group stay left alone. */
        if (($weapon->linkedFiringGroup !== null && $weapon->linkedFiringSpread === null) || $this->flag($weapon, 'flightExclusiveGroup')) return 'linked firing';
        /* Stage T9 (E9): a DIRECT-FIRE exclusive weapon (the Sitara's Ion Bolt, the Phalan's Plasma Gun) is offered like any gun -
           FireDecider::conflicts keeps a craft to it or to its other guns, as the page does (the test at the end of this function, and
           weaponManager.checkConflictingFireOrder). A ballistic one stays left alone: BallisticDecider has no such rule. */
        if ($weapon->exclusive && $weapon->ballistic) return 'exclusive weapon';
        if ($weapon->weaponClass === 'Support' || $this->flag($weapon, 'canTargetAllies') || $this->flag($weapon, 'canTargetAlliesArray')) return 'support weapon';
        /* Sustained fire a player switches on (an overload, in Initial Orders) the bot never does, and a Heavy Laser that is not
           overloading is a plain gun. W2: a weapon ALWAYS sustained of a class whose rule is ported (SUSTAINED - the Particle Cutter,
           the Gravitic Lance) is offered as a gun - see "W2: sustained fire"; any other always-sustained one stays left alone. */
        if ($weapon->alwaysoverloading ? !self::sustained($weapon) : $weapon->isOverloadingOnTurn($this->turn)) return 'overload / sustained fire';
        /* Stage T9 (E2 - the user, 2026-11-23: limited-ammo weapons "Just fire freely until empty for now"), as the page's
           checkOutOfAmmo asks: a weapon with an `ammunition` count (the gatlings) fires while it is above 0; an old missile rack
           (MissileLauncher, its rounds in `missileArray`) fires in a mode with a round left (modes() offers only those) on a flight,
           and freely on a ship - the page counts no ship rack's rounds, and the server's ship racks keep none.
           W6: a gun fed from its ship's Ammunition Magazine (AmmoDirectWeapon - the Grome rail guns) fires as any gun: its modes are the
           shells the magazine holds (modes() offers those with a shell left - the same E2 ruling: fired freely until empty), and it is out
           of ammunition as the page's checkOutOfAmmo finds it - no fireable shell of any of its modes left. */
        $ammunition = $this->flag($weapon, 'ammunition');
        if ($ammunition !== null && (int)$ammunition <= 0) return 'out of ammunition';
        if (self::shellFed($weapon)) {
            if ($this->shellsLeft($weapon) === 0) return 'out of ammunition';
        } else if ($weapon->checkAmmoMagazine) return 'limited ammunition';
        if ($this->flag($weapon, 'missileArray')) {
            if (!($weapon instanceof MissileLauncher)) return 'limited ammunition';
            if (count($this->modes($weapon)) == 0) return 'out of ammunition';
        }
        if (!$this->portedSpecial($weapon)) return 'special hit calculation'; //stage T9 (M3-M5): unless it is one PORTED_SPECIAL names
        //(W8: the Shredder's fixed fire control is its hex mode's alone - FireDecider prices that by the engine's own attacks)
        if (count($weapon->getFixedFireControlModes()) > 0 && !($weapon instanceof AntimatterShredder)) return 'fixed fire control';

        return $this->stateBlock($unit, $weapon, $fighter);
    }

    /* weaponBlock's last tests - this turn's state of the weapon, not its kind: lost, off, stowed, already ordered, reloading, an
       exclusive weapon of the same craft firing. Null when none applies. (W9: limpetShot asks them of a Limpet Bore too.) */
    private function stateBlock(BaseShip $unit, Weapon $weapon, ?ShipSystem $fighter = null): ?string
    {
        if ($weapon->isDestroyed()) return 'destroyed';
        if ($fighter !== null && $fighter->isDestroyed()) return 'fighter destroyed';
        if ($weapon->isOfflineOnTurn($this->turn)) return 'offline';
        if ($weapon->stowed) return 'stowed';
        if ($weapon->firedOnTurn($this->turn) || count($this->ordersThisTurn($weapon)) > 0) return 'already has an order this turn';
        if (!$this->loaded($weapon)) return 'not loaded';

        //weaponManager.checkConflictingFireOrder: on the same craft (or ship) a weapon of the same kind - direct or ballistic - has an
        //order, and one of the two is exclusive (stage T9: both ways, as the page asks it; it was only "the other is exclusive")
        foreach (($fighter !== null ? $fighter->systems : $unit->systems) as $other) {
            if ($other === $weapon || !($other instanceof Weapon) || (bool)$other->ballistic !== (bool)$weapon->ballistic) continue;
            if (!$other->exclusive && !$weapon->exclusive) continue;
            if (count($this->ordersThisTurn($other)) > 0) return 'an exclusive weapon is firing';
        }

        return null;
    }

    /* Stage T9: weaponBlock's reasons that mean the bot never fires that KIND of weapon (principle P4) - not this turn's state of it
       (lost, off, reloading, empty, already firing). */
    const NEVER_FIRED = array('compound weapon', 'pre-firing weapon', 'hex-targeted', 'split shots', 'special arcs',
        'special targeting', 'linked firing', 'exclusive weapon', 'support weapon', 'overload / sustained fire', 'limited ammunition',
        'special hit calculation', 'fixed fire control');

    /* Does the bot fire this kind of weapon at all, in the phase that is its own (direct fire or ballistic)? Posture::usableGuns asks it
       (stage T9): a unit whose guns are all of kinds it never fires - Antimatter Converters, Gravity Nets, Point Pulsars - cannot fight,
       for surrender, jumping out and the last stand. */
    public function firesKind(BaseShip $unit, Weapon $weapon, ?ShipSystem $fighter = null): bool
    {
        $kept = $this->ballistics;
        $this->ballistics = (bool)$weapon->ballistic;
        try {
            $why = $this->weaponBlock($unit, $weapon, $fighter);
        } finally {
            $this->ballistics = $kept;
        }
        return !in_array($why, self::NEVER_FIRED, true);
    }

    /* Stage T9 - the Missing systems M3 / M4 / M5 (plan 10.10): the weapons whose page-side SPECIAL hit or range calculation the bot has
       ported, by class (instanceof), and which of the two it may carry. weaponBlock leaves every other weapon with either flag alone.
         - AntimatterWeapon (M3 the Antiproton Defender, M4 the Antimatter Converter; the Vree's Antiproton Gun, Antimatter Cannon and
           Antimatter Torpedo): its RANGE penalty is its own - none / regular / double brackets, and the range itself doubled for no lock
           (doubleRangeIfNoLock). AntimatterWeapon::calculateRangePenalty (server) and antimatter.js calculateSpecialRangePenalty (page) are
           a mirror pair; the bot prices every shot with the server's own calculateHitBase, and fireOracle.js holds every pairing's chance
           to the page's. Its DAMAGE grows with the roll (rollScaled). The Converter's brackets (0 / 999) make its penalty the ordinary one
           at every range (the user, 2026-11-23: it "doesn't actually use the specialHitChanceCalculation ... in practice").
         - PointPulsar (M5): its special HIT modifier (pulse.js calculateSpecialHitChanceMod) is +4 for a CALLED shot at a fighter only -
           the called-shot penalty undone, as the server's calculateHitBase does; the bot never calls a shot, so for it the formula is the
           plain one.
         - PacketTorpedo (W4, the Gaim): its RANGE penalty skips the first 10 hexes, then 1/2 a hex (no lock doubles the penalty, as for any
           gun). PacketTorpedo::calculateRangePenalty (server) and torpedo.js calculateSpecialRangePenalty (page) are a mirror pair; the bot
           prices with the server's calculateHitBase, as above. NOT FlexPacketTorpedo (a custom-campaign launcher on no ship): its free
           range depends on a Rapid mode the PAGE marks with an individual note at commit (doIndividualNotesTransfer) - the bot sends none.
         - NexusRAMLauncher (plan 10.10 NEXUS, N3 - the Makar Federation's main missile): the Packet Torpedo's rule with 20 free hexes, then
           its full rangePenalty (1) a hex. NexusRAMLauncher::calculateRangePenalty (server) and customNexus.ts calculateSpecialRangePenalty
           (page) are a mirror pair, priced by calculateHitBase as above. */
    const PORTED_SPECIAL = array('AntimatterWeapon' => 'range', 'PointPulsar' => 'hit', 'PacketTorpedo' => 'range', 'NexusRAMLauncher' => 'range');

    //No special calculation the page asks of $weapon (the flags as the page has them - flag()), or only the kind PORTED_SPECIAL names for its class.
    private function portedSpecial(Weapon $weapon): bool
    {
        $hit = $this->flag($weapon, 'specialHitChanceCalculation') || $this->flag($weapon, 'specialHitChanceCalculationArray');
        $range = $this->flag($weapon, 'specialRangeCalculation') || $this->flag($weapon, 'specialRangeCalculationArray');
        if (!$hit && !$range) return true;
        foreach (self::PORTED_SPECIAL as $class => $kind) {
            if ($weapon instanceof $class) return !($hit && $kind !== 'hit') && !($range && $kind !== 'range');
        }
        return false;
    }

    /* Stage T9 (M3-M5): does $weapon's damage grow with how far the hit roll beats its need? Every AntimatterWeapon: X = (needed - rolled)
       / 5, rounded down, at most maxX, less 2 for each Reduced Damage critical (getX), and the damage its dmgEquation of X - the Converter's
       4X+2, the Defender's X+8. Its minDamage..maxDamage says nothing about a shot: the Converter's maxDamage 82 is "a reasonable maximum"
       for X = 20, so the plain mid-point (42) priced a 40% shot at almost three times what it does (16). See rollDamage(). */
    public static function rollScaled(Weapon $weapon): bool
    {
        return $weapon instanceof AntimatterWeapon;
    }

    /* What one hit of a rollScaled() weapon does on average, before armour, when it needs $needed percent (interception already taken
       off - the figure Weapon::fire rolls against): the weapon's own getDamage over every d100 roll that hits, 1 to $needed (100 at most),
       in its current mode. A need over 100 hits on any roll and still raises X. Remembered per weapon, mode and need. */
    private function rollDamage(Weapon $weapon, int|float|null $needed): int|float
    {
        $needed = (int)floor($needed);
        $key = spl_object_id($weapon) . ':' . (int)$weapon->firingMode . ':' . $needed;
        if (!isset($this->rolledDamage[$key])) {
            $order = new FireOrder(-1, 'normal', 0, 0, $weapon->id, -1, $this->turn, (int)$weapon->firingMode, 0, 0, 1, 0, 0, null, null, null);
            $order->needed = $needed;
            $hits = min(100, $needed);
            $sum = 0;
            if ($hits < 1) {
                $order->rolled = $needed; //no roll hits: X = 0, for a figure that is never multiplied by more than nothing
                $sum = $weapon->getDamage($order);
                $hits = 1;
            } else {
                for ($rolled = 1; $rolled <= $hits; $rolled++) {
                    $order->rolled = $rolled;
                    $sum += $weapon->getDamage($order);
                }
            }
            $this->rolledDamage[$key] = $sum / $hits;
        }
        return $this->rolledDamage[$key];
    }

    // ------------------------------------------------------------------ stage T9, M8: the Ballistic Torpedo

    /* Is $weapon a BALLISTIC TORPEDO launcher (Centauri; the Kirishiac Phased Gravitic Torpedo extends it)? It holds up to `normalload`
       torpedoes, one more each turn it does not fire, and splits its shots BY DEFAULT: each click on a unit launches one of them
       (BallisticTorpedo.doMultipleFireOrders - one 'ballistic' order, one shot, the weapon's type for its damage class) until every
       torpedo held has an order (checkFinished). The server then resolves those at a SHIP as one volley per launcher (Saturation Mode:
       BallisticTorpedo::beforeFiringOrderResolution merges them BEFORE interception - Firing::prepareFiring, then automateIntercept - so
       one roll and one interception, and 1 + one more for every `grouping` the roll beats the need by land, up to the number fired),
       and at a FLIGHT as one order and roll each, at a fighter of its own (a called shot whose fighter is gone falls back to the
       ordinary allocation - FighterFlight::getHitSystem - so a torpedo is wasted only on a flight with nobody left). */
    public static function isTorpedo(Weapon $weapon): bool
    {
        return $weapon instanceof BallisticTorpedo;
    }

    //The torpedoes a launcher holds now - what the page lets it launch (checkFinished: an order each, up to turnsloaded).
    public function torpedoes(Weapon $weapon): int
    {
        return max(0, (int)$weapon->turnsloaded);
    }

    /* How many torpedoes of a launcher holding $held the bot sends at $target in a turn, at most (the user's ruling, 2026-11-23: "2-3
       torpedoes at one or two ships, or 3-6 at a fighter flight ... Easy and Normal may simply fire 1-3 a turn at one target, Hard can
       consider splitting a bit more"): AIConfig::TORPEDO_SHIP_VOLLEY at ships, the level's 'torpedoFlightVolley' at a flight - and no
       more than the flight has craft left (each torpedo meets a fighter of its own) - per launcher (the user, 2026-11-23: "launchers shouldn't
       work together. As long as each individual launcher doesn't launch more torpedoes than a fighter flights has that's fine"). */
    public function torpedoCap(BaseShip $target, int $held): int
    {
        if ($target instanceof FighterFlight) {
            $craft = 0;
            foreach ($target->systems as $fighter) {
                if ($fighter instanceof Fighter && !$fighter->isDestroyed()) $craft++;
            }
            return max(0, min((int)$held, (int)$this->skill('torpedoFlightVolley'), $craft));
        }
        return max(0, min((int)$held, AIConfig::TORPEDO_SHIP_VOLLEY));
    }

    /* $count torpedoes of launcher $weapon of $unit at $target this turn, as the page launches them (one click each) and the server
       resolves them (isTorpedo): a shot() whose 'orders' = $count (the rows posted, 'shots' 1 each), 'pulses' = the most that land on
       one roll ($count at a ship, 1 at a flight), 'merged' = one order to the server's interception (a ship), and 'damage' the whole
       volley's. Null where the page would launch none (shot()'s tests - the weapon's own mode, its arc at launch, range, line of
       sight, fire control) or the launcher does not hold $count. The weapon is LEFT IN its mode; answers are remembered as shot()'s. */
    public function torpedoShot(BaseShip $unit, Weapon $weapon, BaseShip $target, int $count): ?array
    {
        $mode = (int)$weapon->firingMode;
        $key = 'torpedo:' . $unit->id . ':' . $weapon->id . ':' . $mode . ':' . $target->id . ':' . (int)$count . $this->jinkKey($target);
        if (!array_key_exists($key, $this->shots)) {
            $this->refusal = null;
            $shot = null;
            if (!self::isTorpedo($weapon) || $count < 1 || $count > $this->torpedoes($weapon)) $this->refuse('unloaded');
            else {
                $flight = ($target instanceof FighterFlight);
                $shot = $this->work($unit, $weapon, $target, $mode, true, $flight ? 1 : (int)$count);
                if ($shot !== null) $shot = self::asVolley($shot, $target, (int)$count);
            }
            $this->shots[$key] = $shot;
            $this->why[$key] = $this->refusal;
        }
        return $this->shots[$key];
    }

    //A torpedo shot priced at one roll of its 'pulses' (price()), made the whole volley of $count (torpedoShot).
    private static function asVolley(array $shot, ?BaseShip $target, int $count): array
    {
        $flight = ($target instanceof FighterFlight);
        $shot['orders'] = $count;
        $shot['shots'] = 1;
        $shot['pulses'] = $flight ? 1 : $count;
        $shot['merged'] = !$flight;
        if ($flight) $shot['damage'] *= $count; //an order and a roll each
        return $shot;
    }

    /* Would BallisticDecider launch $weapon of $unit this turn (weaponBlock in its ballistic form)? EWDecider asks it of a ship's torpedo
       launchers in Initial Orders, before the launches are planned. */
    public function launcherNow(BaseShip $unit, Weapon $weapon): ?bool
    {
        if (!$weapon->ballistic) return false;
        $was = $this->ballistics;
        $this->ballistics = true;
        try {
            return $this->unitBlock($unit) === null && $this->weaponBlock($unit, $weapon, null) === null;
        } finally {
            $this->ballistics = $was;
        }
    return null; }

    /* What a torpedo volley of $weapon of $shooter launched NOW should do to $target (stage T9, M8 - the user: torpedoes "backed by 1 or 2
       OEW"): the volley the bot would send there (torpedoCap), from the launch hex, priced as estimate() prices a gun - the real hit
       formula with the EW the ship carries at the time of asking, uncached - with the page's launch tests (arc as the ship stands now -
       a launch has no Movement before it - range, line of sight, fire control). No interception. 0 where nothing could be launched. */
    public function torpedoEstimate(BaseShip $shooter, Weapon $weapon, BaseShip $target): int|float
    {
        if (!self::isTorpedo($weapon)) return 0;
        return $this->launchValue($shooter, $weapon, $target, $this->turn, $this->torpedoes($weapon), true);
    }

    /* A MISSILE RACK fed from an Ammunition Magazine (AmmoMissileRackS and everything built on it,
       a fighter's rack included). Its firing modes are the kinds of round in the magazine, and
       every per-mode array it carries is filled for every round, special or not - so the general
       tests above ("has a hex-targeted mode", "has a special range calculation") would turn
       every rack away. A rack is judged by the ROUND instead: modes() offers only the plain
       damaging ones (AIConfig::BALLISTIC_ROUNDS) that the magazine still holds. */
    private function rackBlock(BaseShip $unit, AmmoMissileRackS $weapon, ?ShipSystem $fighter): ?string
    {
        if ($weapon->isDestroyed()) return 'destroyed';
        if ($fighter !== null && $fighter->isDestroyed()) return 'fighter destroyed';
        if ($weapon->isOfflineOnTurn($this->turn)) return 'offline';
        if ($weapon->stowed) return 'stowed';
        if ($weapon->hasRamProw()) return 'ramming prow';
        if ($weapon->exclusive) return 'exclusive weapon';
        /* A firing link (weaponManager.getLinkedFiringBlock). The SAME-TARGET kind (no spread: the Thunderbolt's and the Armed
           Missile Shuttle's twin racks - both missiles of one craft at one unit) is kept by BallisticDecider (linkKey); before
           stage T6a it was refused here, and the Thunderbolts of game 4774 never launched a missile. An angular spread (the Vree
           turrets) is not modelled. */
        if ($weapon->linkedFiringGroup !== null && $weapon->linkedFiringSpread !== null) return 'linked firing';
        if ($weapon->firedOnTurn($this->turn) || count($this->ordersThisTurn($weapon)) > 0) return 'already has an order this turn';
        if (!$this->loaded($weapon)) return 'not loaded';
        if (count($this->modes($weapon)) == 0) return 'no round the bot uses';

        foreach (($fighter !== null ? $fighter->systems : $unit->systems) as $other) {
            if ($other === $weapon || !($other instanceof Weapon) || !$other->exclusive || !$other->ballistic) continue;
            if (count($this->ordersThisTurn($other)) > 0) return 'an exclusive weapon is firing';
        }

        return null;
    }

    //The rounds of one kind a rack's magazine still holds, as the page counts them (AmmoMagazine.ammoCountArray).
    public function rounds(AmmoMissileRackS $weapon, int $mode): int
    {
        $magazine = $weapon->getAmmoMagazine();
        $name = isset($weapon->firingModes[$mode]) ? $weapon->firingModes[$mode] : null;
        if (!$magazine || $name === null || !isset($magazine->ammoCountArray[$name])) return 0;
        return (int)$magazine->ammoCountArray[$name];
    }

    // ------------------------------------------------------------------ W6: magazine-fed direct fire

    /* Is $weapon a DIRECT-FIRE gun fed from its unit's Ammunition Magazine (AmmoDirectWeapon - the Grome Heavy, Medium and Light
       Railguns, and the Galakar DEW mine's)? Its firing modes are the SHELLS the magazine holds (recompileFiringModes: one mode per
       kind the magazine has an entry for, a count of 0 included), each with its own fire control, damage, damage type and range
       penalty; a shot draws one shell of its mode (AmmoDirectWeapon::fire -> AmmoMagazine::doDrawAmmo, an 'AmmoUsed' note at firing).
       The page refuses the Fire-phase commit when the orders would draw more than the magazine holds - of a kind, or in all
       (AmmoMagazine.doVerifyAmmoUsage, which counts every direct-fire order of a magazine-fed weapon of the ship) - and the server
       fires whatever it is sent: keeping inside the magazine is the bot's own duty (FireDecider's shell ledger). */
    public static function shellFed(Weapon $weapon): bool
    {
        return $weapon instanceof AmmoDirectWeapon;
    }

    /* The magazine a shell-fed gun draws from AS THE PAGE FINDS IT - the first system of its unit named 'ammoMagazine'
       (weaponManager.getMagazineFireableAmmo; doVerifyAmmoUsage counts each of a ship's magazines against all its guns, and a hull
       carries one). Null for any other weapon, or a unit with none. */
    public function shellMagazine(Weapon $weapon): ?ShipSystem
    {
        if (!self::shellFed($weapon)) return null;
        $unit = $weapon->getUnit();
        if ($unit === null) return null;
        foreach ($unit->systems as $system) {
            if ($system instanceof AmmoMagazine) return $system;
        }
        return null;
    }

    //The name of the shell a shell-fed gun fires in $mode (its mode name: the magazine counts by it), or null.
    public static function shellName(Weapon $weapon, int $mode): ?string
    {
        return isset($weapon->firingModes[(int)$mode]) ? (string)$weapon->firingModes[(int)$mode] : null;
    }

    //The shells of $mode's kind the gun's magazine still holds (AmmoMagazine.ammoCountArray), 0 for none or no magazine.
    public function shells(Weapon $weapon, int $mode): int
    {
        $magazine = $this->shellMagazine($weapon);
        $name = self::shellName($weapon, $mode);
        if ($magazine === null || $name === null || !isset($magazine->ammoCountArray[$name])) return 0;
        return max(0, (int)$magazine->ammoCountArray[$name]);
    }

    /* The page's own count (weaponManager.getMagazineFireableAmmo): the shells of every FIREABLE mode of the gun (isFireableMode - a mode
       whose fire control is null against every size never fires), summed; null when its unit has no magazine (the page then calls it
       never out). checkOutOfAmmo refuses to select the gun at 0. */
    public function shellsLeft(Weapon $weapon): ?int
    {
        if ($this->shellMagazine($weapon) === null) return null;
        $total = 0;
        foreach (array_keys($weapon->firingModes) as $mode) {
            if (!self::fireableMode($weapon, (int)$mode)) continue;
            $total += $this->shells($weapon, (int)$mode);
        }
        return $total;
    }

    //weaponManager.isFireableMode: a mode whose fire control is null against all three sizes of unit can never fire (no entry: fireable).
    private static function fireableMode(Weapon $weapon, int $mode): bool
    {
        $fc = isset($weapon->fireControlArray[$mode]) ? $weapon->fireControlArray[$mode] : null;
        if (!is_array($fc)) return true;
        return !(($fc[0] ?? null) === null && ($fc[1] ?? null) === null && ($fc[2] ?? null) === null);
    }

    /* A weapon flag AS THE PAGE HAS IT, or null. Many of the flags that steer the page's targeting
       are protected on the server and reach the page only where a class sends them from its own
       stripForJson - and some have a default here that means nothing (Weapon::$specialArcs is
       true on every weapon). So: a public property is read as it is; anything else counts only
       if the weapon's payload carries it. */
    private function flag(Weapon $weapon, string $name): mixed // any weapon property (smoke batch 24: a string flightExclusiveGroup)
    {
        $key = spl_object_id($weapon);
        if (!isset($this->sent[$key])) $this->sent[$key] = array(get_object_vars($weapon), null);

        if (array_key_exists($name, $this->sent[$key][0])) return $this->sent[$key][0][$name];

        if ($this->sent[$key][1] === null) {
            try {
                $this->sent[$key][1] = (array)$weapon->stripForJson();
            } catch (Throwable $e) {
                $this->sent[$key][1] = array();
            }
        }
        return isset($this->sent[$key][1][$name]) ? $this->sent[$key][1][$name] : null;
    }

    //weaponManager.isLoaded, on the fields the page is sent.
    public function loaded(Weapon $weapon): bool
    {
        return $weapon->loadingtime <= $weapon->turnsloaded || $weapon->loadingtime <= $weapon->overloadturns;
    }

    private function ordersThisTurn(Weapon $weapon): array
    {
        $orders = array();
        foreach ($weapon->fireOrders as $fire) {
            if ((int)$fire->turn === $this->turn) $orders[] = $fire;
        }
        return $orders;
    }

    /* Stage T9, enabler E1 (TACTICAL_AI_PLAN.md 10.10): does $weapon split its shots in $mode? The page sends a splitting mode
       through the weapon's own doMultipleFireOrders (weaponManager.targetShip) - an order a click, each at a unit of its own: the
       Twin Array family's 'Split' - and every other mode through its plain loop, an order a gun, all at the unit clicked. A weapon
       with a per-mode list splits as the list says (the page's updateFiringModeData: a mode the list leaves out does not split);
       one without it splits in every mode or in none.
       The user's ruling of 2026-11-23: "Split Weapons like Twin Arrays ... almost always fire all their shots at the same target in
       practice using Firing Mode 1" - so the bot orders a weapon in its plain modes only (modes()), and a weapon with none (the
       Ballistic Torpedo, the slicers) stays left alone (weaponBlock). Hard's own split: splitShot() and FireDecider::splitGuns. */
    public function splitsIn(Weapon $weapon, int $mode): bool
    {
        if (!empty($weapon->canSplitShotsArray)) return !empty($weapon->canSplitShotsArray[(int)$mode]);
        return (bool)$weapon->canSplitShots;
    }

    //Has $weapon a firing mode that does not split its shots (splitsIn)?
    public function plainMode(Weapon $weapon): bool
    {
        foreach (array_keys($weapon->firingModes) as $mode) {
            if (!$this->splitsIn($weapon, (int)$mode)) return true;
        }
        return false;
    }

    //The firing modes of a weapon the bot will consider.
    public function modes(Weapon $weapon): array
    {
        $modes = array();
        if ($weapon instanceof AmmoMissileRackS) {
            foreach ($weapon->firingModes as $mode => $name) {
                if (in_array($name, AIConfig::BALLISTIC_ROUNDS, true) && $this->rounds($weapon, (int)$mode) > 0) $modes[] = (int)$mode;
            }
            return $modes;
        }
        /* Stage T9 (E2): an OLD missile rack (MissileLauncher - its rounds in missileArray, a mode each): on a flight only a mode with a
           round left (the page's checkOutOfAmmo; a fighter rack's fire() spends one or fizzles - so a fighter rack on anything else is
           counted too); on a ship every mode (the page asks no count, the server keeps none). */
        if ($weapon instanceof MissileLauncher) {
            $counted = ($weapon instanceof FighterMissileRack) || ($weapon->getUnit() instanceof FighterFlight);
            foreach (array_keys($weapon->firingModes) as $mode) {
                $missile = isset($weapon->missileArray[$mode]) ? $weapon->missileArray[$mode] : null;
                if ($missile === null || ($counted && (int)$missile->amount <= 0)) continue;
                $modes[] = (int)$mode;
            }
            return $modes;
        }
        foreach (array_keys($weapon->firingModes) as $mode) {
            $mode = (int)$mode;
            //stage T9 (E1): never a splitting mode - see splitsIn(); a Ballistic Torpedo splits in every mode, and that split is ported (M8)
            if ($this->splitsIn($weapon, $mode) && !self::isTorpedo($weapon)) continue;
            if ($weapon instanceof AntimatterShredder && !empty($weapon->hextargetArray[$mode])) continue; //W8: the hex mode is aimed at a hex (shredderHex)
            //W6: a shell-fed gun's mode is a shell - offered while the magazine holds one of its kind, and the mode can fire at all
            if (self::shellFed($weapon) && ($this->shells($weapon, $mode) <= 0 || !self::fireableMode($weapon, $mode))) continue;
            $type = isset($weapon->damageTypeArray[$mode]) ? $weapon->damageTypeArray[$mode] : $weapon->damageType;
            //⚠️ see the header: with officers aboard, pricing a Piercing shot may spend an Expert Gunner's bonus
            if (TacGamedata::$officersPresent && $type === 'Piercing') continue;
            if (TacGamedata::$nebulaPresent && Nebula::isEmDisabled($weapon, $mode)) continue;
            $modes[] = $mode;
        }
        return $modes;
    }

    // ------------------------------------------------------------------ one shot

    /* Can $weapon of $unit, in $mode, legally fire at $target now - and what would it do?
       Null when the page would create no order (or the bot does not understand the case).
       Otherwise:
         'mode', 'chance' (percent, before interception), 'orders' (one fire order per gun),
         'shots' (the shots each order carries), 'damageclass' (as the page stamps it),
         'damage' (expected damage of the whole volley, after armour), 'hitLoc', 'distance',
         'edge' (see onEdge: the page may price this shot differently).
       The weapon is LEFT IN $mode. Answers are remembered for the life of the view. */
    public function shot(BaseShip $unit, Weapon $weapon, ?BaseShip $target, int $mode): ?array
    {
        $key = $unit->id . ':' . $weapon->id . ':' . $mode . ':' . $target->id . $this->jinkKey($target) . $this->pivotKey($unit);
        if (!array_key_exists($key, $this->shots)) {
            $this->refusal = null;
            if (self::isTorpedo($weapon)) {
                //stage T9 (M8): a Ballistic Torpedo's shot is ONE torpedo - one click on the page (torpedoShot)
                $one = $this->work($unit, $weapon, $target, (int)$mode, true, 1);
                $this->shots[$key] = ($one !== null) ? self::asVolley($one, $target, 1) : null;
            } else {
                $this->shots[$key] = $this->work($unit, $weapon, $target, (int)$mode);
            }
            $this->why[$key] = $this->refusal;
        }
        if ($this->shots[$key] !== null && (int)$weapon->firingMode !== (int)$mode) $weapon->changeFiringMode((int)$mode);
        return $this->shots[$key];
    }

    /* Why shot() answered null for this pairing: 'mode', 'unloaded', 'target', 'fc' (no fire control
       for that size of unit), 'los', 'arc', 'range', 'chance', or 'edge' (a launch from exactly between
       two of the target's sections on a table the bot cannot price without a die - hitBase). Null when
       there is a shot, or it was never asked. */
    public function why(BaseShip $unit, Weapon $weapon, BaseShip $target, $mode)
    {
        $key = $unit->id . ':' . $weapon->id . ':' . $mode . ':' . $target->id . $this->jinkKey($target) . $this->pivotKey($unit);
        return isset($this->why[$key]) ? $this->why[$key] : null;
    }

    /* (plan 10.10 G4a) A flight's Fire-phase combat pivots this turn, as a cache-key suffix ('' for none): CombatPivotDecider prices the
       flight's guns at each facing its thrust can turn it to - its arcs turned, its fire at the pivot's -1 - and shot() must not answer
       from the unturned flight. Its pivots all go one way, so their count and the facing they end on say all the engine reads (the -1,
       an Expert Coordinator's "full 180"). */
    public function pivotKey(BaseShip $unit): string
    {
        if (!($unit instanceof FighterFlight)) return '';
        $pivots = Movement::getCombatPivots($unit, $this->turn);
        if ($pivots == 0) return '';
        $last = $unit->getLastMovement();
        return ':p' . $pivots . ':' . ($last ? (int)$last->facing : 0);
    }

    /* (2026-11-26) A flight's jinking this turn, as a cache-key suffix ('' for anything else): BallisticDecider asks the same pairing
       with a flight jinking (the jinking it would likely take once it sees the launches) - shot() must not answer from the plain one. */
    private function jinkKey(?BaseShip $target): string
    {
        if (!($target instanceof FighterFlight)) return '';
        $jink = Movement::getJinking($target, $this->turn);
        return ($jink > 0) ? ':j' . $jink : '';
    }

    private function refuse(string $reason)
    {
        $this->refusal = $reason;
        return null;
    }

    /* Stage T9, enabler E1 - Hard's split (the skill 'splitShots'): ONE gun of $weapon in its splitting $mode at $target - the order
       one click makes on the page (the Twin Array family's doMultipleFireOrders: one order, one shot, damage class 'Sweeping'), priced
       as shot() prices a volley: 'orders' 1, 'damage' one gun's share. Null where the page would make no such order, or for a weapon
       whose page split the bot has not ported (SPLIT_FAMILIES). The weapon is LEFT IN $mode; answers are remembered as shot()'s. */
    public function splitShot(BaseShip $unit, Weapon $weapon, BaseShip $target, ?int $mode): array
    {
        $key = 'split:' . $unit->id . ':' . $weapon->id . ':' . $mode . ':' . $target->id;
        if (!array_key_exists($key, $this->shots)) {
            $this->refusal = null;
            $shot = null;
            if (!in_array(get_class($weapon), self::SPLIT_FAMILIES, true) || !$this->splitsIn($weapon, (int)$mode)) $this->refuse('mode');
            else $shot = $this->work($unit, $weapon, $target, (int)$mode, true);
            if ($shot !== null) {
                $guns = max(1, $shot['orders']);
                $shot['damage'] = $shot['damage'] / $guns;
                $shot['orders'] = 1;
                $shot['shots'] = 1;
                $shot['damageclass'] = 'Sweeping';
            }
            $this->shots[$key] = $shot;
            $this->why[$key] = $this->refusal;
        }
        if ($this->shots[$key] !== null && (int)$weapon->firingMode !== (int)$mode) $weapon->changeFiringMode((int)$mode);
        return $this->shots[$key];
    }

    /* Stage T9 (the user's note 4 - AREA-EFFECT weapons): can $weapon of $unit be launched at $hex now, as weaponManager.targetHex takes
       it, and what would the page make of it? Only the weapons of AIConfig::AOE_WEAPONS (an Energy Mine: ballistic, hex-targeted - the
       page's plain loop, one order a gun, no unit, the hex in x / y). The page's tests: Initial Orders (a ballistic), the unit able to
       fire, the weapon whole, loaded and switched on, no order on it this turn (the bot never re-aims one), the hex inside its arc, no
       blocked hex in the line, within its range (0 = any). Null when it cannot; else array('mode', 'orders', 'shots', 'damageclass').
       ⚠️ The page's targetHex ENDS the whole click on a blocked line - for the bot that is simply no launch at that hex. */
    public function hexShot(BaseShip $unit, Weapon $weapon, OffsetCoordinate $hex): ?array
    {
        if (!$this->ballistics || !$weapon->ballistic || !$weapon->hextarget || $weapon->autoFireOnly) return null;
        if (!AoEDecider::isAoe($weapon) || $this->unitBlock($unit) !== null) return null;
        if ($weapon->isDestroyed() || $weapon->isOfflineOnTurn($this->turn) || !$this->loaded($weapon)) return null;
        if ($weapon->firedOnTurn($this->turn) || count($this->ordersThisTurn($weapon)) > 0) return null;
        if ($weapon->splitArcs || $this->flag($weapon, 'specialArcs')) return null; //the page asks such a weapon itself (isPosOnSpecialArc)
        if (!$this->onArcHex($unit, $weapon, $hex)) return null;
        $from = $unit->getHexPos();
        if (!$weapon->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $hex, $this->blocked)) return null;
        if ($weapon->range != 0 && $from->distanceTo($hex) > $weapon->range) return null;
        $type = isset($weapon->data['Weapon type']) ? (string)$weapon->data['Weapon type'] : (string)$weapon->weaponClass;
        return array('mode' => (int)$weapon->firingMode, 'orders' => max(1, (int)$weapon->guns), 'shots' => (int)$weapon->defaultShots, 'damageclass' => strtolower($type));
    }

    /* W7 (TACTICAL_AI_PLAN.md 10.10, "W7 as built") - the PLASMA WEB (Pak'ma'ra): a Fire-phase weapon aimed at a HEX in both its modes,
       1 Defensive (at the hex an enemy fires from: its shots at the web's own ship -10 to hit, -2 damage for Laser, Antimatter and
       Particle - PakmaraPlasmaWeb::getDefensiveHitChangeMod / getDefensiveDamageMod) and 2 Anti-Fighter (d6+2 to every craft in the hex,
       PakmaraPlasmaWeb::fire). Can $web of $unit be fired at $hex in $mode now, as weaponManager.targetHex takes it? The page's tests: the
       Fire phase, the unit able to fire (unitBlock - stricter than the page, as everywhere), the web whole, switched on, not stowed and
       loaded, no order on it this turn (the bot never re-aims one; last turn's Anti-Fighter CLOUD - a 'PersistentEffectPlasma' order of this
       turn on the web - is stripped from every viewer in the Fire phase, TacGamedata::hideSystemFireOrders, so it is never seen here); the
       hex inside its arc, a clear line (a blocked one ENDS the page's click), and within the MODE's range: 100, 3 - or with a
       ReducedRangeValue critical 2 less, never under 1 (PakmaraPlasmaWeb.initializationUpdate, the client's own rule: the server keeps
       none). Null when the page would make no order; else array('mode', 'orders', 'shots', 'damageclass') - its plain loop: an order a
       gun, 'normal', at no unit, the hex in x / y. The web is LEFT IN $mode. */
    public function webShot(BaseShip $unit, Weapon $web, OffsetCoordinate $hex, int $mode): ?array
    {
        if ($this->ballistics || !($web instanceof PakmaraPlasmaWeb) || !isset($web->firingModes[(int)$mode])) return null;
        return $this->fireHexShot($unit, $web, $hex, (int)$mode, self::webRange($web, $mode, $this->turn));
    }

    /* N4 (TACTICAL_AI_PLAN.md 10.10 NEXUS) - the CHAFF LAUNCHER (NexusChaffLauncher, the Brixadii's): a Fire-phase weapon aimed at a HEX,
       one mode, range 100 - every shot fired from that hex at the launcher's own ship this turn loses its interception (ChaffDecider).
       Can $launcher of $unit be fired at $hex now, as weaponManager.targetHex takes it? The page's tests are the Plasma Web's (webShot -
       the same plain loop of targetHex), with the weapon's own range. Null when the page would make no order; else array('mode',
       'orders', 'shots', 'damageclass'). */
    public function chaffShot($unit, Weapon $launcher, OffsetCoordinate $hex)
    {
        if ($this->ballistics || !($launcher instanceof NexusChaffLauncher)) return null;
        return $this->fireHexShot($unit, $launcher, $hex, (int)$launcher->firingMode, (int)$launcher->range);
    }

    /* N5 (TACTICAL_AI_PLAN.md 10.10 NEXUS) - the WATER CASTER (NexusWaterCaster, the Makar's and the Qom Yomin Hauler's): a Fire-phase
       weapon aimed at a HEX, one live mode (1, "Water Caster" - the boosted anti-fighter mode is commented out of the server class), range
       100 - every shot fired from that hex at the caster's own ship this turn is -10 to hit, and -2 damage for most weapon classes
       (WaterCasterDecider). The client class adds nothing to Weapon, so the page's tests are the Chaff Launcher's (fireHexShot). */
    public function casterShot($unit, Weapon $caster, OffsetCoordinate $hex)
    {
        if ($this->ballistics || !($caster instanceof NexusWaterCaster)) return null;
        return $this->fireHexShot($unit, $caster, $hex, 1, (int)$caster->range);
    }

    //webShot's, chaffShot's and casterShot's tests (the Fire phase's plain hex loop of weaponManager.targetHex) for $weapon in $mode, $range 0 = any. The weapon is LEFT IN $mode.
    private function fireHexShot($unit, Weapon $weapon, OffsetCoordinate $hex, $mode, $range)
    {
        if ((int)$this->gamedata->phase !== 3 || $this->unitBlock($unit) !== null) return null;
        if ($weapon->isDestroyed() || $weapon->isOfflineOnTurn($this->turn) || $weapon->stowed || !$this->loaded($weapon)) return null;
        if ($weapon->firedOnTurn($this->turn) || count($this->ordersThisTurn($weapon)) > 0) return null;
        if ((int)$weapon->firingMode !== (int)$mode) $weapon->changeFiringMode((int)$mode);
        if (!$this->onArcHex($unit, $weapon, $hex)) return null;
        $from = $unit->getHexPos();
        if (!$weapon->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $hex, $this->blocked)) return null;
        if ($range != 0 && $from->distanceTo($hex) > $range) return null;
        $type = isset($weapon->data['Weapon type']) ? (string)$weapon->data['Weapon type'] : (string)$weapon->weaponClass;
        return array('mode' => (int)$mode, 'orders' => max(1, (int)$weapon->guns), 'shots' => (int)$weapon->defaultShots, 'damageclass' => strtolower($type));
    }

    //A Plasma Web's range in $mode as the page has it (webShot): the mode's, and for Anti-Fighter a ReducedRangeValue critical's 2 off (at least 1).
    public static function webRange(Weapon $web, int $mode, ?int $turn): int
    {
        $range = isset($web->rangeArray[(int)$mode]) ? (int)$web->rangeArray[(int)$mode] : (int)$web->range;
        if ((int)$mode !== 2) return $range;
        foreach ($web->criticals as $crit) {
            //shipManager.criticals.countCriticalOnTurn: begun by this turn, not ended before it
            if ($crit->phpclass === 'ReducedRangeValue' && (int)$crit->turn <= $turn && ((int)$crit->turnend === 0 || (int)$crit->turnend >= $turn)) return max(1, $range - 2);
        }
        return $range;
    }

    /* W7 - the PROXIMITY LASER (Kor-Lyan, Hyach - ProximityLaserNew: the one system that replaced the launcher pair; its old two-system
       form is commented out of every hull). A player fires it in Initial Orders in TWO clicks, both ported here and judged by fireOracle.js
       (replayLasers):
         1. a HEX (weaponManager.targetHex -> its doMultipleHexFireOrders): a 'ballistic' order at no unit, the hex in x / y, damage class
            'Targeter' - the hex the laser will fire FROM (ProximityLaserNew::getFiringHex) - laserHex();
         2. a SHIP (weaponManager.targetShip -> doMultipleFireOrders, once initializationUpdate has turned the weapon into one aimed at
            units: any arc, no range, line of sight not asked): the laser order at it, damage class 'Laser', one shot - laserShot().
       laserHex: the page's tests for the first click - Initial Orders, the unit able to fire, the laser whole, switched on, loaded, with a
       shot of ammunition left (checkOutOfAmmo) and no order this turn; the hex inside its arc, a clear line from where the unit stands (a
       blocked one ENDS the click), within its range of 30 from it. Null when it cannot; else the order's array('mode', 'shots',
       'damageclass' => 'Targeter'). */
    public function laserHex(BaseShip $unit, Weapon $laser, OffsetCoordinate $hex): ?array
    {
        if (!$this->ballistics || !($laser instanceof ProximityLaserNew) || !$laser->hextarget) return null;
        if ($this->unitBlock($unit) !== null) return null;
        if ($laser->isDestroyed() || $laser->isOfflineOnTurn($this->turn) || $laser->stowed || !$this->loaded($laser)) return null;
        if ((int)$laser->ammunition <= 0) return null;
        if ($laser->firedOnTurn($this->turn) || count($this->ordersThisTurn($laser)) > 0) return null;
        if (!$this->onArcHex($unit, $laser, $hex)) return null;
        $from = $unit->getHexPos();
        if (!$laser->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $hex, $this->blocked)) return null;
        if ((int)$laser->range != 0 && $from->distanceTo($hex) > (int)$laser->range) return null;
        return array('mode' => (int)$laser->firingMode, 'shots' => (int)$laser->defaultShots, 'damageclass' => 'Targeter');
    }

    /* The second click, with the first one's hex: may the laser fire FROM $hex at $target, and what does the page price it at? The page's
       tests (targetShip, the weapon now any-arc, unlimited, LoS-blind): a unit it may target (an enemy - the bot's - not a mine, nor terrain
       too large to shoot), the fire control for its size - none for fighters - and nothing else. The chance is the engine's own
       (ProximityLaserNew::calculateHitBase with the Targeter order standing first on the weapon, as the server resolves it: the range
       penalty counted from the hex, no OEW, and a sure miss when the line from the hex to the target is blocked) where $target stands now -
       what the page previews; $at (an OffsetCoordinate) prices it where the target is guessed to END instead - the decider's question.
       Null when the page would make no order; else array('mode', 'chance', 'damage', 'shots' => 1, 'damageclass' => 'Laser', 'distance' -
       from the hex). The Targeter order is taken off the weapon again, and the target put back. */
    public function laserShot(BaseShip $unit, Weapon $laser, OffsetCoordinate $hex, BaseShip $target, ?OffsetCoordinate $at = null): ?array
    {
        $targeter = $this->laserHex($unit, $laser, $hex);
        if ($targeter === null) return null;
        if ($target->team == $unit->team || !empty($target->mine) || !empty($target->Huge) || $target->isTerrain()) return null;
        if ($this->riderBlock($unit, $laser, $target) !== null) return null; //M1/M14 final review #5: the ship pick is a targetShip click
        $fc = $laser->fireControl;
        $index = ($target instanceof FighterFlight) ? 0 : (($target->shipSizeClass < 2) ? 1 : 2);
        if (!isset($fc[$index])) return null;

        $first = new FireOrder(-1, 'ballistic', $unit->id, -1, $laser->id, -1, $this->turn, $targeter['mode'], 100, 0, $targeter['shots'], 0, 0, (int)$hex->q, (int)$hex->r, 'Targeter');
        $kept = $laser->fireOrders;
        $laser->fireOrders = array_merge(array($first), $kept);
        $moved = false;
        if ($at !== null && !$at->equals($target->getHexPos())) {
            $last = $target->getLastMovement();
            $target->movement[] = new MovementOrder(-1, 'move', new OffsetCoordinate($at->q, $at->r), 0, 0, (int)$last->speed, (int)$last->heading, (int)$last->facing, false, $this->turn, 0, 0);
            $moved = true;
        }
        try {
            $order = new FireOrder(-1, 'ballistic', $unit->id, $target->id, $laser->id, -1, $this->turn, $targeter['mode'], 0, 0, 1, 0, 0, null, null, 'Laser');
            $answers = $this->hitBase($laser, $unit, $target, $order);
            if (count($answers) == 0) return null;
            $distance = $hex->distanceTo($target->getHexPos());
            $chance = 0;
            $damage = 0;
            foreach ($answers as $answer) {
                $chance += $answer['weight'] * $answer['needed'];
                $hit = $this->damagePerHit($laser, $unit, $target, $answer['loc'], $distance, $answer['needed']);
                $damage += $answer['weight'] * $this->atChance($laser, $hit, max(0, min(100, $answer['needed'])));
            }
            /* 'edge': on a line between two sections - the engine ROLLS the section there (hitBase priced the roll's expectation).
               'autoMiss': why the engine's need is a sure miss the page's preview does not show - 'distance' (the target more than the
               laser's 30 hexes from where the shooter launched: Weapon::isInDistanceRange), 'los' (the line from the hex blocked:
               ProximityLaserNew::calculateHitBase) - or null. */
            $autoMiss = null;
            $reach = max((int)$laser->range, (int)$laser->distanceRange);
            $launch = $unit->getLastTurnMovement($this->turn);
            if ($reach > 0 && $launch && Mathlib::getDistanceHex($launch->position, $target) > $reach) $autoMiss = 'distance';
            else if (count($this->blocked) > 0 && Mathlib::isLoSBlocked($hex, $target->getHexPos(), $this->blocked)) $autoMiss = 'los';
            return array('mode' => $targeter['mode'], 'chance' => (int)round($chance), 'damage' => $damage, 'shots' => 1, 'damageclass' => 'Laser', 'distance' => $distance,
                'edge' => count($answers) > 1 || $this->onEdgeFrom($hex, $target), 'autoMiss' => $autoMiss);
        } finally {
            $laser->fireOrders = $kept;
            if ($moved) array_pop($target->movement);
        }
    return null; }

    //onEdge() for a shot from a HEX (the Proximity Laser's): is the hex exactly on a line between two of the target's sections?
    public function onEdgeFrom(OffsetCoordinate $hex, BaseShip $target): bool
    {
        return fmod((float)$target->getBearingOnPos(Mathlib::hexCoToPixel($hex)), 30) == 0;
    }

    /* W9 (TACTICAL_AI_PLAN.md 10.10, "W9 as built") - the LIMPET BORE TORPEDO (Kor-Lyan: the Fenja, the Leklant, the Lekra; the Taloki
       base's LimpetBoreTorpedoBase is never a CPU unit). A ballistic that makes CALLED SHOTS ONLY (canOnlyCalledShot). A player selects it
       in Initial Orders and clicks a SYSTEM in an enemy ship's window (InitialPhaseStrategy.onSystemTargeted - the icon refuses a destroyed
       system), which the page takes when weaponManager.canCalledshot lets it - limpetCallable() - and then makes the order in targetShip's
       plain loop: one 'ballistic' order, calledid the system, the weapon's mode and shots, damage class 'matter', at the chance
       calculateHitChange gives the called shot (no called-shot penalty: calledShotMod 0). Every other test is any launch's (work()): fire
       control for the size (none for fighters), a clear line, the arc at launch (any in the same hex), its range (30) - and the weapon's
       state (stateBlock) with rounds left (checkOutOfAmmo: 5 a weapon, `ammunition`).
       Null when the page would make no such order (why: limpetWhy()); else shot()'s array, priced with the call (price(): 'damage' 0 - the
       engine's on a hit - and 'calledSystem'). The weapon is left in its mode. Remembered for the view. */
    public function limpetShot(BaseShip $unit, Weapon $weapon, BaseShip $target, ShipSystem $system): ?array
    {
        $key = 'limpet:' . $unit->id . ':' . $weapon->id . ':' . $target->id . ':' . $system->id;
        if (!array_key_exists($key, $this->shots)) {
            $this->refusal = null;
            $shot = null;
            if (($block = $this->limpetBlock($unit, $weapon)) !== null) $this->refuse($block);
            else if (!self::limpetCallable($target, $system)) $this->refuse('call');
            else $shot = $this->work($unit, $weapon, $target, (int)$weapon->firingMode, false, null, (int)$system->id);
            $this->shots[$key] = $shot;
            $this->why[$key] = $this->refusal;
        }
        return $this->shots[$key];
    }

    //Why a Limpet Bore launcher cannot launch at all this turn ('mode' outside Initial Orders, stateBlock's reasons, 'out of ammunition'), or null.
    public function limpetBlock(BaseShip $unit, Weapon $weapon): ?string
    {
        if (!$this->ballistics || !($weapon instanceof LimpetBoreTorpedo)) return 'mode';
        $state = $this->stateBlock($unit, $weapon);
        if ($state !== null) return $state;
        $ammunition = $this->flag($weapon, 'ammunition');
        return ($ammunition !== null && (int)$ammunition <= 0) ? 'out of ammunition' : null;
    }

    //Why limpetShot() answered null: limpetBlock's reasons, 'call' (the page takes no call at that system), or work()'s.

    /* M1/M14 (plans/M1_M14_BOARDING_IMPL.md Task 3) - a BOARDING click. A player selects a boarder (a pod's Marines, a Grappling Claw) in its
       mode and clicks a ship in its hex: Capture (mode 1) the ship itself, Sabotage (mode 2) a SYSTEM in its window - the page takes the
       system when weaponManager.canCalledshot lets it (BoardingRules::callable) and a weapon whose mode may call one (canWeaponCall: a
       Standard / Pulse damage type - mode 2's) - and targetShip makes ONE 'normal' order: calledid the system, the mode, the weapon's shots,
       its damage class, at calculateBoardingAction's chance (BoardingRules::chance - none below 1). Its other tests, as a gun's: the unit
       one the bot gives orders (unitBlock), the weapon's state (stateBlock) with marines left (checkOutOfAmmo), an enemy, the page's
       attachment rules (riderBlock), fire control for the size (a pod has none for fighters), a clear line, the same hex (range 0.1) and the
       weapon's arc (a claw's 300..60). Never Rescue (mode 3), never Sabotage without a system (Wreak Havoc - the Desperate rule's). Null when
       the page makes no order (why: boardWhy() - 'phase', 'unit: ...', stateBlock's reasons, 'out of ammunition', 'target', riderBlock's,
       'mode', 'call', 'fc', 'los', 'hex', 'arc', 'refused'); else array('mode', 'chance', 'orders' => 1, 'shots', 'damageclass',
       'calledSystem' => the system's id or null, 'section' => the page's section or null, 'damage' => 0). Remembered for the view. */
    public function boardShot(BaseShip $unit, Weapon $weapon, BaseShip $target, int $mode, ?ShipSystem $system = null): array
    {
        $key = 'board:' . $unit->id . ':' . $weapon->id . ':' . $target->id . ':' . (int)$mode . ':' . ($system === null ? '-' : $system->id);
        if (!array_key_exists($key, $this->shots)) {
            $this->refusal = null;
            $this->shots[$key] = $this->boardWork($unit, $weapon, $target, (int)$mode, $system);
            $this->why[$key] = $this->refusal;
        }
        return $this->shots[$key];
    }

    //Why boardShot() answered null for this click (see boardShot), or null.

    private function boardWork(BaseShip $unit, Weapon $weapon, BaseShip $target, int $mode, ?ShipSystem $system): ?array
    {
        if ((int)$this->gamedata->phase !== 3 || $this->ballistics || !BoardingRules::isBoarder($weapon)) return $this->refuse('phase');
        if (($block = $this->unitBlock($unit)) !== null) return $this->refuse('unit: ' . $block);
        $fighter = ($unit instanceof FighterFlight) ? $unit->getFighterBySystem($weapon->id) : null;
        if (($state = $this->stateBlock($unit, $weapon, $fighter)) !== null) return $this->refuse($state);
        $ammunition = $this->flag($weapon, 'ammunition');
        if ($ammunition !== null && (int)$ammunition <= 0) return $this->refuse('out of ammunition');
        if ($target->id === $unit->id || $target->team == $unit->team) return $this->refuse('target');
        if (($rider = $this->riderBlock($unit, $weapon, $target)) !== null) return $this->refuse($rider);
        if (!isset($weapon->firingModes[$mode]) || $mode === 3 || ($mode === 2 && $system === null)) return $this->refuse('mode');
        if ((int)$weapon->firingMode !== $mode) $weapon->changeFiringMode($mode); //the player picks the mode before the click
        if ($system !== null) {
            //weaponManager.canWeaponCall, in the clicked mode (the override flag is protected: the page has it from stripForJson)
            $damageType = isset($weapon->damageTypeArray[$mode]) ? $weapon->damageTypeArray[$mode] : $weapon->damageType;
            $calls = !$weapon->hextarget && ($this->flag($weapon, 'overrideCallingRestrictions')
                || (!$weapon->ballistic && ($damageType === 'Standard' || $damageType === 'Pulse')));
            if (!$calls) return $this->refuse('call');
        }

        $fc = $weapon->fireControl;
        if ($target instanceof FighterFlight) {
            if (!isset($fc[0])) return $this->refuse('fc');
        } else if ($target->shipSizeClass < 2) {
            if (!isset($fc[1])) return $this->refuse('fc');
        } else if (!isset($fc[2])) {
            return $this->refuse('fc');
        }
        $from = $unit->getHexPos();
        $to = $target->getHexPos();
        if (!$weapon->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $to, $this->blocked)) return $this->refuse('los');
        if ($from->distanceTo($to) > 0) return $this->refuse('hex');
        if (!$this->onArc($unit, $weapon, $target)) return $this->refuse('arc');
        if ($system !== null && !BoardingRules::callable($target, $system, $unit)) return $this->refuse('call');

        $chance = BoardingRules::chance($unit, $target, $weapon, $this->gamedata);
        if ($chance < 1) return $this->refuse('refused');
        $type = isset($weapon->data['Weapon type']) ? (string)$weapon->data['Weapon type'] : (string)$weapon->weaponClass;
        $attach = BoardingRules::pageAttach($target, $unit, $this->gamedata);
        return array('mode' => $mode, 'chance' => $chance, 'orders' => max(1, (int)$weapon->guns), 'shots' => (int)$weapon->defaultShots,
            'damageclass' => strtolower($type), 'calledSystem' => ($system === null) ? null : (int)$system->id, 'section' => $attach['section'], 'damage' => 0);
    }

    /* weaponManager.canCalledshot for a weapon that may call any outer system (canTargetAllExtSections - the Limpet Bore's flag): the system
       targetable at all (isTargetable), on an OUTER section or a primary-targetable one, whatever side of the ship faces the shooter; and
       what the click needs - a system still standing (SystemIcon), on a ship. A subsystem (a dual / duo weapon's - parentId) the page
       would call through its parent: the bot never names one. */
    public static function limpetCallable(BaseShip $target, ShipSystem $system): bool
    {
        if ($target instanceof FighterFlight || !($system instanceof ShipSystem) || $system->isDestroyed()) return false;
        if (isset($system->parentId) && (int)$system->parentId > 0) return false;
        if ($system->isTargetable != true) return false; //(the page's loose test)
        return (int)$system->location !== 0 || (bool)$system->isPrimaryTargetable;
    }

    /* Stage T9, M6 - the GRAVITY NET (Pre-Firing). A player fires one in TWO clicks, both ported here and judged by fireOracle.js
       (replayNets):
         1. the unit (weaponManager.targetShip -> GravityNet.doMultipleFireOrders): one 'prefiring' order at it, damage class
            'gravitic', the note 'Split' - netShot();
         2. the hex to move it to (weaponManager.targetHex -> GravityNet.doMultipleHexFireOrders): a second 'prefiring' order at no
            unit, the hex in x / y, damage class 'gravNetMoveHex' - netHex().
       netShot: the page's tests for the first click - Pre-Firing, the net whole, switched on, loaded and without an order this turn,
       the unit able to fire (unitBlock - stricter than the page, as everywhere), the target an ENEMY - or, with $allies (Hard's skill
       'netAllies' - the user, 2026-11-24), a FRIENDLY unit too, as the page lets a player net one (a canTargetAll weapon: a click on a
       friendly unit targets it - PhaseStrategy / gamedata.canTargetAlly), never the net's own ship - not a mine nor Enormous
       (doMultipleFireOrders), the fire control for its size, a clear line, the arc, the range, and a chance of at least 1. Null when the
       page would make no order; else array('chance' => percent, 'distance' => hexes). The chance is the engine's own (GravityNet::
       calculateHitBase: -15 at a gravitic or Ancient unit, a friend too; at a friend the bot holds no lock on, the no-lock penalty). Why
       it is null: why() is not kept for it - $this->refusal holds the last reason (netWhy()). */
    public function netShot(BaseShip $unit, Weapon $net, BaseShip $target, bool $allies = false): ?array
    {
        $this->refusal = null;
        if ((int)$this->gamedata->phase !== 5 || !($net instanceof GravityNet) || $net->ballistic) return $this->refuse('mode');
        if ($this->unitBlock($unit) !== null) return $this->refuse('unit');
        if ($net->isDestroyed() || $net->isOfflineOnTurn($this->turn) || $net->stowed || !$this->loaded($net)) return $this->refuse('unloaded');
        if ($net->firedOnTurn($this->turn) || count($this->ordersThisTurn($net)) > 0) return $this->refuse('ordered');

        if ($target->id === $unit->id || ($target->team == $unit->team && !$allies)) return $this->refuse('target');
        if (($rider = $this->riderBlock($unit, $net, $target)) !== null) return $this->refuse($rider); //M1/M14: a targetShip click
        if (!empty($target->mine) || (!($target instanceof FighterFlight) && (int)$target->shipSizeClass > 3)) return $this->refuse('target');

        $fc = $net->fireControl;
        if ($target instanceof FighterFlight) {
            if (!isset($fc[0])) return $this->refuse('fc');
        } else if ($target->shipSizeClass < 2) {
            if (!isset($fc[1])) return $this->refuse('fc');
        } else if (!isset($fc[2])) {
            return $this->refuse('fc');
        }

        $from = $unit->getHexPos();
        $to = $target->getHexPos();
        if (!$net->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $to, $this->blocked)) return $this->refuse('los');
        if (!$this->onArc($unit, $net, $target)) return $this->refuse('arc');
        $distance = $from->distanceTo($to);
        if (!$this->inRange($unit, $net, $target, $distance)) return $this->refuse('range');

        $order = new FireOrder(-1, 'prefiring', $unit->id, $target->id, $net->id, -1, $this->turn, $net->firingMode, 0, 0, 1, 0, 0, null, null, 'gravitic');
        $answers = $this->hitBase($net, $unit, $target, $order);
        if (count($answers) == 0) return $this->refuse('edge');
        $chance = 0;
        foreach ($answers as $answer) $chance += $answer['weight'] * $answer['needed'];
        $chance = (int)round($chance);
        if ($chance < 1) return $this->refuse('chance');
        return array('chance' => $chance, 'distance' => $distance);
    }

    //Why the last netShot() answered null: 'mode', 'unit', 'unloaded', 'ordered', 'target', 'fc', 'los', 'arc', 'range', 'edge' or 'chance'.

    /* The second click: may the net, its first order at $target, move it to $hex? weaponManager.targetHex's tests - the hex inside the
       net's arc from the shooter (isPosOnWeaponArc), the line from the shooter to it clear (a blocked one ENDS the page's click: no
       order), within the net's range (0 = any) - then GravityNet.validateTargetMoveHex: no further from the target than the net's Move
       Distance (netReach), the line from the target to it clear, and not itself a blocked hex. The page asks nothing of the map's edge
       or of other units there; the decider keeps to the map itself. */
    public function netHex(BaseShip $unit, Weapon $net, $target, OffsetCoordinate $hex): bool
    {
        if (!$this->onArcHex($unit, $net, $hex)) return false;
        $from = $unit->getHexPos();
        if (!$net->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $hex, $this->blocked)) return false;
        if ($net->range != 0 && $from->distanceTo($hex) > $net->range) return false;

        $at = $target->getHexPos();
        if ($at->distanceTo($hex) > $this->netReach($net)) return false;
        foreach ($this->blocked as $blocked) {
            if ((int)$blocked->q === (int)$hex->q && (int)$blocked->r === (int)$hex->r) return false;
        }
        if (count($this->blocked) > 0 && Mathlib::isLoSBlocked($at, $hex, $this->blocked)) return false;
        return true;
    }

    /* How far this turn's roll lets the net move a unit: its Move Distance (the d6 the server rolls for each net in the Movement phase -
       GravityNet::generateIndividualNotes - and shows from Pre-Firing on: onIndividualNotesLoaded). 0 when there is none this turn. */
    public function netReach(Weapon $net): int
    {
        return is_numeric($net->moveDistance) ? max(0, (int)$net->moveDistance) : 0;
    }

    /* W10 - the GRAVITIC SHIFTER (Brakiri; Pre-Firing - TACTICAL_AI_PLAN.md 10.10, "W10 as built"). A player fires one in ONE click,
       the page's plain one (weaponManager.targetShip: an order a gun - it has one - 'prefiring', at the unit, in the mode set first -
       1 clockwise, 2 anti-clockwise, as GraviticShifter::onDamagedSystem turns facing and heading - the weapon's shots, damage class
       'gravitic', no called shot) - judged by fireOracle.js replayShifts. The page's tests: Pre-Firing, the shifter whole, switched on,
       not stowed, loaded and without an order this turn, the unit able to fire (unitBlock - stricter than the page, as everywhere), the
       fire control for the target's size, a clear line, the arc, the range (0 = any), a chance of at least 1 at the engine's formula
       (GraviticShifter::calculateHitBase: -15 at a gravitic or Ancient unit). The target an ENEMY - or, with $allies (Hard's skill
       'shiftAllies'), a FRIENDLY unit too, as the page lets a player click one (a canTargetAll weapon - netShot), never the shifter's
       own ship - and one it can turn: not a mine nor Enormous (onDamagedSystem leaves those as they are; the page would make the order).
       Null when there is no order to make; else array('chance' => percent, 'distance' => hexes) - the mode does not change the chance.
       Why it is null: netWhy() (the same refusal: 'mode', 'unit', 'unloaded', 'ordered', 'target', 'fc', 'los', 'arc', 'range', 'edge',
       'chance'). */
    public function shiftShot($unit, Weapon $shifter, $target, bool $allies = false)
    {
        $this->refusal = null;
        if ((int)$this->gamedata->phase !== 5 || !($shifter instanceof GraviticShifter) || $shifter->ballistic) return $this->refuse('mode');
        if ($this->unitBlock($unit) !== null) return $this->refuse('unit');
        if ($shifter->isDestroyed() || $shifter->isOfflineOnTurn($this->turn) || $shifter->stowed || !$this->loaded($shifter)) return $this->refuse('unloaded');
        if ($shifter->firedOnTurn($this->turn) || count($this->ordersThisTurn($shifter)) > 0) return $this->refuse('ordered');

        if ($target->id === $unit->id || ($target->team == $unit->team && !$allies)) return $this->refuse('target');
        if (($rider = $this->riderBlock($unit, $shifter, $target)) !== null) return $this->refuse($rider); //M1/M14: a targetShip click
        if (!empty($target->mine) || !empty($target->Enormous)) return $this->refuse('target');

        $fc = $shifter->fireControl;
        if ($target instanceof FighterFlight) {
            if (!isset($fc[0])) return $this->refuse('fc');
        } else if ($target->shipSizeClass < 2) {
            if (!isset($fc[1])) return $this->refuse('fc');
        } else if (!isset($fc[2])) {
            return $this->refuse('fc');
        }

        $from = $unit->getHexPos();
        $to = $target->getHexPos();
        if (!$shifter->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $to, $this->blocked)) return $this->refuse('los');
        if (!$this->onArc($unit, $shifter, $target)) return $this->refuse('arc');
        $distance = $from->distanceTo($to);
        if (!$this->inRange($unit, $shifter, $target, $distance)) return $this->refuse('range');

        $order = new FireOrder(-1, 'prefiring', $unit->id, $target->id, $shifter->id, -1, $this->turn, $shifter->firingMode, 0, 0, $shifter->defaultShots, 0, 0, null, null, 'gravitic');
        $answers = $this->hitBase($shifter, $unit, $target, $order);
        if (count($answers) == 0) return $this->refuse('edge');
        $chance = 0;
        foreach ($answers as $answer) $chance += $answer['weight'] * $answer['needed'];
        $chance = (int)round($chance);
        if ($chance < 1) return $this->refuse('chance');
        return array('chance' => $chance, 'distance' => $distance);
    }

    /* Stage T9, M7 - the PULSAR MINE (the Narn G'Karith; the JaStat base): the damage ONE of its attacks should do to a craft of
       $flight. It fires by itself (autoFireOnly - nobody aims it): after Movement, at every enemy craft that was within its 2 hexes and
       its arc at any moment of the craft's own move - judged from where the mine's ship stood then, as the units move in initiative order
       (PulsarMine::checkForValidTargets) - one order a craft, called at it, up to 18 a mine (createFireOrders). Priced here as the engine
       will price that order; its range penalty is 0 and it ignores jinking, so where either unit stands does not change it. Range, arc
       and the 18 are the caller's (ShipDecider). 0 when the flight has no craft left or the shot cannot be priced. */
    public function pulsarAttack(BaseShip $ship, Weapon $mine, $flight)
    {
        if (!($flight instanceof FighterFlight) || !isset($mine->fireControl[0])) return 0;
        $craft = null;
        foreach ($flight->systems as $fighter) {
            if ($fighter instanceof Fighter && !$fighter->isDestroyed()) {
                $craft = $fighter;
                break;
            }
        }
        if ($craft === null) return 0;

        $order = new FireOrder(-1, 'prefiring', $ship->id, $flight->id, $mine->id, $craft->id, $this->turn, 1, 0, 0, 1, 0, 0, 0, 0, $mine->weaponClass, -1);
        try {
            $answers = $this->hitBase($mine, $ship, $flight, $order);
        } catch (Throwable $e) {
            return 0;
        }
        $total = 0;
        foreach ($answers as $answer) {
            $chance = max(0, min(100, $answer['needed']));
            if ($chance > 0) $total += $answer['weight'] * $chance / 100 * $this->damagePerHit($mine, $ship, $flight, $answer['loc'], 0, $answer['needed']);
        }
        return $total;
    }

    /* The weapons whose page split splitShot() is a port of - by EXACT class, as the page picks a system's prototype by its class:
       the Twin Array, the Heavy Array, the Quad Array (mode 5) and the Quad Particle Beam share one doMultipleFireOrders shape (one
       order a click, one shot, 'Sweeping', until every gun has one). Not the Unreliable Twin Array: its page prototype is a plain
       Particle's, so a click in its Split mode makes no order at all. */
    const SPLIT_FAMILIES = array('TwinArray', 'HeavyArray', 'QuadArray', 'QuadParticleBeam');

    //$pulses: price() it at that many pulses at most on one roll (stage T9, M8 - a torpedo volley); null for the weapon's own figure
    //$called (W9): the system a called shot names (price()), -1 for none - only limpetShot calls
    private function work(BaseShip $unit, Weapon $weapon, ?BaseShip $target, int $mode, bool $split = false, ?int $pulses = null, int $called = -1): ?array
    {
        if (!isset($weapon->firingModes[$mode])) return $this->refuse('mode');
        if ((int)$weapon->firingMode !== $mode) $weapon->changeFiringMode($mode);

        //what a mode may turn the weapon into (a splitting mode only for splitShot)
        if ($weapon->hextarget || $weapon->autoFireOnly || (bool)$weapon->canSplitShots !== $split || (bool)$weapon->ballistic !== $this->ballistics) return $this->refuse('mode');
        if (!$this->loaded($weapon)) return $this->refuse('unloaded');
        if ($weapon->guns < 1) return $this->refuse('mode');

        if ($target->id === $unit->id || $target->team == $unit->team) return $this->refuse('target');
        if (($rider = $this->riderBlock($unit, $weapon, $target)) !== null) return $this->refuse($rider); //M1/M14
        if (!empty($target->mine) && !empty($unit->mine)) return $this->refuse('target');
        if (!empty($target->skinDancing)) return $this->refuse('target'); //only a unit dancing on the same hull may shoot at it

        //fire control: a null entry is "cannot fire at this size of unit"
        $flightTarget = ($target instanceof FighterFlight);
        $fc = $weapon->fireControl;
        if ($flightTarget) {
            if (!isset($fc[0])) return $this->refuse('fc');
        } else if ($target->shipSizeClass < 2) {
            if (!isset($fc[1])) return $this->refuse('fc');
        } else if (!isset($fc[2])) {
            return $this->refuse('fc');
        }

        $from = $unit->getHexPos();
        $to = $target->getHexPos();
        if (!$weapon->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $to, $this->blocked)) return $this->refuse('los');

        $distance = $from->distanceTo($to);
        //a ballistic may be launched at a unit in the same hex whatever the arc (weaponManager.isOnWeaponArc)
        if (!($this->ballistics && $distance == 0) && !$this->onArc($unit, $weapon, $target)) return $this->refuse('arc');

        if (!$this->inRange($unit, $weapon, $target, $distance)) return $this->refuse('range');
        //checkIsInRange: a young race's ballistic cannot be launched at a stealth flight more than 5 hexes off (here: nobody's)
        if ($this->ballistics && $flightTarget && $distance > 5 && $target->getSystemByName('Stealth')) return $this->refuse('range');
        //W2: a sustained weapon in the middle of its sequence - the page prices any other unit, and any mode but its first, at 0
        if ($this->sustainRefuses($weapon, $target, $mode)) return $this->refuse('chance');

        $shot = $this->price($unit, $weapon, $target, $mode, $distance, $this->ballistics, $pulses, $called);
        if ($shot === null) return $this->refuse('edge'); //a launch the engine would price on a die (hitBase)
        //the page makes no order for a direct shot that cannot hit; it would launch such a ballistic, the bot never does
        if ($shot['chance'] < 1) return $this->refuse('chance');
        return $shot;
    }

    /* The real formula, on an order that exists only here - the shot shot() describes, legality
       aside. Null when it cannot be priced without a die (hitBase). 'perHit' is what one hit of the
       likeliest section does, for re-pricing the shot at a lower chance (damageAfter).
       $called (W9 - a Limpet Bore's call): the order names that system, as the page's does - the formula then takes the called
       system's own modifiers (a called-shot bonus; the Limpet's call costs nothing - calledShotMod 0). ⚠️ With officers in the game the
       order stays uncalled (the header: pricing a called shot may SPEND an Expert Gunner's bonus) - only the call's officer bonuses
       are missed. 'calledSystem' on the shot then gives InterceptModel's throwaway order the call too (getBestInterception's x1.1). */
    private function price(BaseShip $unit, Weapon $weapon, ?BaseShip $target, int $mode, int|float $distance, bool $ballistic, ?int $pulses = null, int $called = -1): ?array
    {
        $calledId = TacGamedata::$officersPresent ? -1 : (int)$called;
        $order = new FireOrder(-1, $ballistic ? 'ballistic' : 'normal', $unit->id, $target->id, $weapon->id, $calledId, $this->turn, $mode, 0, 0, $weapon->defaultShots, 0, 0, null, null, null);
        $answers = $this->hitBase($weapon, $unit, $target, $order);
        if (count($answers) == 0) return null;
        $chain = self::chainShots($weapon, $unit, $target, $this->turn); //W11: a Repeater's boosted shots
        $chance = 0;
        $expected = 0;
        $hitLoc = null;
        $perHit = 0;
        $needed = 0;
        $likeliest = -1;
        foreach ($answers as $answer) {
            $hit = $this->damagePerHit($weapon, $unit, $target, $answer['loc'], $distance, $answer['needed']);
            $chance += $answer['weight'] * $answer['needed'];
            $expected += $answer['weight'] * $this->atChance($weapon, $hit, $answer['needed'], $pulses, null, $chain);
            if ($answer['weight'] > $likeliest) {
                $likeliest = $answer['weight'];
                $hitLoc = $answer['loc'];
                $perHit = $hit;
                $needed = $answer['needed'];
            }
        }

        $shot = array(
            'mode' => $mode,
            'chance' => (int)round($chance),
            'orders' => (int)$weapon->guns,
            'shots' => (int)$weapon->defaultShots,
            'damageclass' => strtolower((string)$weapon->weaponClass),
            'damage' => $expected,
            'perHit' => $perHit,
            'needed' => $needed, //stage T9 (M3-M5): the likeliest entry's need, perHit's - a rollScaled weapon's hit is worth less at a lower one (damageAfter)
            'hitLoc' => $hitLoc,
            'distance' => $distance,
            'edge' => $this->onEdge($unit, $target)
        );
        /* W9: a Limpet Bore does no damage when it hits (LimpetBoreTorpedo::getDamage is 0 - it attaches, and its blast comes in a later
           Critical phase: LimpetBoreDecider values it), so a volley it is in gains nothing by it and an interceptor that stops it saves
           nothing (damageAfter). Its min / max damage are for the server's interception estimate alone. */
        if ($weapon instanceof LimpetBoreTorpedo) {
            $shot['damage'] = 0;
            $shot['perHit'] = 0;
        }
        if ((int)$called !== -1) $shot['calledSystem'] = (int)$called;
        if ($pulses !== null) $shot['pulses'] = (int)$pulses;
        if ($chain !== null) $shot['chain'] = $chain; //W11: re-priced as a chain after interception too (damageAfter)
        //W2: a sustained sequence's second shot ('sustaining' - FireDecider::holdSlow), or a first shot and the follow-up it should bring
        if (count($this->sustainedTargets($weapon)) > 0) $shot['sustaining'] = true;
        else if ($this->startsSequence($weapon, $mode)) $shot['followUp'] = $this->followUp($weapon, $unit, $target, $shot, $distance);
        return $shot;
    }

    /* A missile of the bot's own already on its way this turn (a ballistic order of Initial Orders,
       read in the Fire phase): what it should do where its target now stands, priced as shot()
       prices a launch - from its launch hex. Null when it cannot be priced without a die. $called (W9): the system the order calls
       (a Limpet Bore's), -1 for none. */
    public function launched(BaseShip $unit, Weapon $weapon, ?BaseShip $target, int $mode, int $count = 1, int $called = -1): ?array
    {
        if ((int)$weapon->firingMode !== (int)$mode) $weapon->changeFiringMode((int)$mode);
        $distance = $unit->getHexPos()->distanceTo($target->getHexPos());
        if (!self::isTorpedo($weapon)) return $this->price($unit, $weapon, $target, (int)$mode, $distance, true, null, $called);
        //stage T9 (M8): $count torpedoes of one launcher at $target - one volley at a ship, a roll each at a flight (isTorpedo)
        $flight = ($target instanceof FighterFlight);
        $shot = $this->price($unit, $weapon, $target, (int)$mode, $distance, true, $flight ? 1 : max(1, (int)$count));
        return ($shot !== null) ? self::asVolley($shot, $target, max(1, (int)$count)) : null;
    }

    /* What ONE gun of a planned shot should do once interception has taken $intercept points of
       chance off it (InterceptModel). The weapon is put in the shot's mode.
       Stage T9: a rollScaled weapon's hit is worth less at the lower need (rollDamage: perHit moved by the drop in its mean - armour as
       it was, a Raking one's rakes as they were); a shot with 'pulses' (a torpedo volley, one order to the server when 'merged') lands
       that many at most. */
    public function damageAfter(array $shot, Weapon $weapon, int|float $intercept): int|float
    {
        if ((int)$weapon->firingMode !== (int)$shot['mode']) $weapon->changeFiringMode((int)$shot['mode']);
        $chance = $shot['chance'] - $intercept;
        if ($chance <= 0) return 0;
        $perHit = $shot['perHit'];
        if ($intercept > 0 && self::rollScaled($weapon) && isset($shot['needed'])) {
            $perHit = max(0.5, $perHit + $this->rollDamage($weapon, $shot['needed'] - $intercept) - $this->rollDamage($weapon, $shot['needed']));
        }
        return $this->atChance($weapon, $perHit, $chance, isset($shot['pulses']) ? $shot['pulses'] : null, null, isset($shot['chain']) ? $shot['chain'] : null) / max(1, (int)$weapon->guns);
    }

    /* (2026-12-06 - the Aegis Sensor Pod, TargetingArrayDecider::pods) A PLANNED pairing priced again NOW: shot()'s formula (price -
       Weapon::calculateHitBase) without its cache and without its legality tests, for a decider that has put a throwaway order on the
       board (a pod's - the shooter's getOEW reads it) and must see what that order changes. Null when it cannot be priced without a
       die. The weapon is left in $mode, as shot() leaves it. */
    public function reprice(BaseShip $unit, Weapon $weapon, BaseShip $target, $mode): ?array
    {
        if ((int)$weapon->firingMode !== (int)$mode) $weapon->changeFiringMode((int)$mode);
        return $this->price($unit, $weapon, $target, (int)$mode, $unit->getHexPos()->distanceTo($target->getHexPos()), $this->ballistics);
    }

    /* Does the shooter sit exactly on a line between two of the target's sections or profiles
       (every 30 degrees round it)? There the server ROLLS which of the sections is hit, weighted
       by profile (BaseShip::doGetHitSectionBearing), and takes that section's profile, while the
       page prices the shot on the forward / aft profile. The two can differ by the gap between a
       hull's profiles (10-15 points of hit chance), in either direction. The bot prices such a
       shot at the roll's expectation (hitBase); a decider only has to keep a wider margin on it. */
    public function onEdge(BaseShip $unit, ?BaseShip $target): bool
    {
        return fmod((float)$target->getBearingOnUnit($unit), 30) == 0;
    }

    // ------------------------------------------------------------------ the engine's formula, without its dice

    /* Weapon::calculateHitBase, asked so that it leaves nothing behind and rolls no die.

       Two things in that method are not pure, and both matter to a bot that asks it hundreds of
       times a decision about shots it will mostly never fire:
         - THE SECTION. A shot from exactly between two of the target's sections hits one of them
           at RANDOM, weighted by profile (BaseShip::doGetHitSectionBearing, since 2026-01-12, on
           Dice::d - random_int, which cannot be seeded). The section's profile is the shot's
           defence, so the answer was itself a die roll: the same decision differed run to run.
         - BOOKKEEPING. The section found for a shooter is cached on the target for the rest of
           the request (activeHitLocations), and every shot adds to the target's expected damage
           (setExpectedDamage), which later picks read. So each answer depended on the questions
           asked before it - and a look-ahead to next turn's positions (FireDecider::holdSlow,
           AIView::ahead) would have been priced on THIS turn's section.
       So where the engine would roll, each ENTRY of the target's section table it would roll
       between is asked in turn, forced, and the answers are weighted as the engine weights its
       roll (profile over the sum of the profiles). An entry, not a section: a heavy combat
       vessel's table holds its front section twice, at the bow profile and at the side profile,
       and on the line between them the roll decides only the profile.
         - Direct fire: the entry is put in the very cache the engine reads first (getHitSection,
           getHitSectionProfile), which carries its profile with it - exact, for any table.
         - A ballistic is priced from its launch hex, which no cache serves. Its entry is forced
           by making every other section look destroyed by the damage expected this turn, and its
           profile by setting the hull's two profile figures to it for the call - if the table
           then shows that profile on every entry the bearing holds (forwardDefense / sideDefense
           are what every EA and raider table reads); otherwise no answer, and the bot does not
           launch from that line (a missile is priced on where the target stands NOW and meets it
           wherever it has gone, so the exact line was never worth much).
       Around every call the target's cache entry for this shooter, its expected damage and its
       profiles are put back as they were. The formula is the engine's own throughout; only its
       choice of entry is replaced by that choice's expectation.
       Returns a list of array('weight', 'needed', 'loc'): one entry when the section is certain,
       none when it cannot be priced without a die. */
    private function hitBase(Weapon $weapon, BaseShip $shooter, ?BaseShip $target, FireOrder $order): ?array
    {
        /* W2: the second shot of a sustained sequence whose first HIT hits by itself - the class's own calculateHitBase, asked once here
           for what it leaves on the weapon (uninterceptable: InterceptModel and the server's interception then leave the shot alone).
           It picks no section (chosenLocation stays null; the engine's damage step takes getHitSection's), so the entries below are
           asked of the routine it overrides, at a need of 100 (engineHitBase). */
        $auto = $this->sustainedHit($weapon, $target);
        if ($auto) $weapon->calculateHitBase($this->gamedata, clone $order);

        $saved = self::bookkeeping($target, $shooter->id);
        $clean = array(false, null, $saved[2]);
        $profiles = array($target->forwardDefense, $target->sideDefense);
        try {
            self::bookkeeping($target, $shooter->id, $clean);
            $candidates = $this->rolledSections($weapon, $shooter, $target, $order, $saved[2]);
            if (count($candidates) < 2) {
                $this->engineHitBase($weapon, $order, $auto);
                return array(array('weight' => 1.0, 'needed' => (int)$order->needed, 'loc' => $order->chosenLocation));
            }

            $total = 0;
            foreach ($candidates as $candidate) $total += max(0, (float)$candidate['profile']);
            $answers = array();
            foreach ($candidates as $candidate) {
                self::bookkeeping($target, $shooter->id, $clean);
                if ($weapon->ballistic) {
                    if (!$this->forceLaunchEntry($target, $candidates, $candidate, $weapon, $order)) return array();
                } else {
                    self::bookkeeping($target, $shooter->id, array(true, $candidate, $saved[2]));
                }
                $try = clone $order;
                $this->engineHitBase($weapon, $try, $auto);
                $target->forwardDefense = $profiles[0];
                $target->sideDefense = $profiles[1];
                $weight = ($total > 0) ? max(0, (float)$candidate['profile']) / $total : 1 / count($candidates);
                $answers[] = array('weight' => $weight, 'needed' => (int)$try->needed, 'loc' => $try->chosenLocation);
            }
            return $answers;
        } finally {
            $target->forwardDefense = $profiles[0];
            $target->sideDefense = $profiles[1];
            self::bookkeeping($target, $shooter->id, $saved);
        }
    return null; }

    /* Weapon::calculateHitBase for hitBase. $auto (W2 - a sustained follow-up that hits by itself): the routine the weapon's class
       overrides (its parent's - for the Particle Cutter and the Gravitic Lance, Weapon's own), for the section and its profile exactly
       as any shot of the weapon finds them, then the need the class gives it: 100. */
    private function engineHitBase(Weapon $weapon, FireOrder $order, bool $auto): void
    {
        /* W8: AntimatterShredder::calculateHitBase, for an attack of its hex mode at a unit, sets the weapon's range to 11 and its
           hextarget to false and leaves them so (the engine needs it for interception - the attack must not look hex-targeted to
           automateIntercept). On the bot's view that would turn the hex mode into a gun aimed at units (work() would then build an order
           the page refuses). So they are put back exactly as they were: the engine's formula, nothing left behind. */
        if ($weapon instanceof AntimatterShredder && !$auto) {
            $kept = array($weapon->range, $weapon->rangeArray, $weapon->hextarget, $weapon->hextargetArray);
            try {
                $weapon->calculateHitBase($this->gamedata, $order);
            } finally {
                list($weapon->range, $weapon->rangeArray, $weapon->hextarget, $weapon->hextargetArray) = $kept;
            }
            return;
        }
        /* W10: GraviticShifter::calculateHitBase MARKS the unit it is asked about (its static $alreadyShifted: only the first Shifter
           tried at a unit in a turn may turn it - any later one is a sure miss), and the server resolves Pre-Firing in the same request
           right after the bot submits (AIDriver::advance). A price left marked would make the real shot at that unit - the bot's own, or
           another player's - miss by itself; and a second price (another shifter, another section entry) would read 0. So the registry
           is emptied for the call and put back exactly as it was: the engine's formula, and nothing left behind. */
        if ($weapon instanceof GraviticShifter) {
            $registry = new ReflectionProperty('GraviticShifter', 'alreadyShifted');
            $saved = $registry->getValue();
            $registry->setValue(null, array());
            try {
                $weapon->calculateHitBase($this->gamedata, $order);
            } finally {
                $registry->setValue(null, $saved);
            }
            return;
        }
        /* W3: a COMBINING weapon's class calculateHitBase IS the combining - it looks for the other orders of the group, marks them
           technical and drops a lone order to mode 1 (and leaves alreadyConsidered set on the weapon). A shot of one mount is priced as the
           page prices it - the routine the class overrides, a plain shot of its mode; a combined shot by the engine's own pass over its
           members' orders (groupShot -> simulateGroup). */
        if (self::combines($weapon) !== null) {
            if ($this->group !== null && $this->inGroup($weapon)) $this->simulateGroup($weapon, $order);
            else $this->overriddenHitBase($weapon, $order);
            return;
        }
        if (!$auto) {
            $weapon->calculateHitBase($this->gamedata, $order);
            return;
        }
        $this->overriddenHitBase($weapon, $order);
        $order->needed = 100;
    }

    //The calculateHitBase $weapon's class overrides - its parent's (W2: the sustained weapons' auto-hit; W3: a combining weapon's plain shot).
    private static $overridden = array(); //class => that routine (W3: asked for every estimate of a combining weapon - found once)
    private function overriddenHitBase(Weapon $weapon, FireOrder $order): void
    {
        $class = get_class($weapon);
        if (!isset(self::$overridden[$class])) {
            $declaring = (new ReflectionMethod($weapon, 'calculateHitBase'))->getDeclaringClass()->getName();
            self::$overridden[$class] = new ReflectionMethod(get_parent_class($declaring), 'calculateHitBase');
        }
        self::$overridden[$class]->invoke($weapon, $this->gamedata, $order);
    }

    /* The entries of the target's section table the engine would ROLL between for this shot: those
       whose arc holds the bearing (from the shooter, or from a ballistic's launch hex) and whose
       section still stands after the damage already expected this turn - doGetHitSectionBearing's
       own test, on the same filled entries. Fewer than two: no roll. A flight has no sections of
       its own and is never rolled for. */
    private function rolledSections(Weapon $weapon, BaseShip $shooter, ?BaseShip $target, FireOrder $order, array $expectedDamage): array
    {
        if ($target instanceof FighterFlight) return array();

        $valid = array();
        $bearing = $this->launchBearing($weapon, $shooter, $target, $order);
        /* Stage T8: a whole-degree bearing that only one entry of the table holds is never rolled for - known without filling the
           table (asked for every hit chance the bot prices; the arcs of a unit's table do not change in a decision). */
        //(the bearing as it is - 360 included, which the engine gives for dead ahead and which isInArc need not read as 0)
        if ((float)$bearing == floor((float)$bearing) && $bearing >= 0 && $bearing <= 360 && !$this->overlapAt($target, (int)$bearing)) return array();
        foreach ($target->getLocations() as $loc) {
            if (Mathlib::isInArc($bearing, $loc['min'], $loc['max'])) $valid[] = $loc;
        }
        $filled = $target->fillLocations($valid);
        if (!is_array($filled)) return array();

        $live = array();
        foreach ($filled as $loc) {
            $structure = $target->getStructureSystem($loc['loc']);
            if (!$structure) continue;
            $expected = isset($expectedDamage[$loc['loc']]) ? $expectedDamage[$loc['loc']] : 0;
            if ($structure->getRemainingHealth() - $expected > 0) $live[] = $loc;
        }
        return $live;
    }

    /* Do two or more entries of $target's hit table hold this whole bearing (Mathlib::isInArc, the test rolledSections makes)? Only
       around a line between two sections. Remembered per unit and bearing for the view (the arcs of a table do not change in it). */
    private function overlapAt(?BaseShip $target, int $bearing): bool
    {
        $id = (int)$target->id;
        if (!isset($this->overlaps[$id][$bearing])) {
            if (!isset($this->overlaps[$id])) $this->overlaps[$id] = array('locations' => $target->getLocations());
            $holding = 0;
            foreach ($this->overlaps[$id]['locations'] as $loc) {
                if (Mathlib::isInArc($bearing, $loc['min'], $loc['max'])) $holding++;
            }
            $this->overlaps[$id][$bearing] = ($holding >= 2);
        }
        return $this->overlaps[$id][$bearing];
    }

    //The bearing the engine picks a section by: the shooter's, or a ballistic's launch hex's.
    private function launchBearing(Weapon $weapon, ?BaseShip $shooter, ?BaseShip $target, FireOrder $order): int|float
    {
        return $weapon->ballistic
            ? $target->getBearingOnPos(Mathlib::hexCoToPixel($weapon->getFiringHex($this->gamedata, $order)))
            : $target->getBearingOnUnit($shooter);
    }

    /* A ballistic's entry, forced for one call (see hitBase). False when the table does not take
       the profile from the hull's two figures, so the entry cannot be forced; the caller has put
       everything back by then or will. */
    private function forceLaunchEntry(?BaseShip $target, array $candidates, array $entry, Weapon $weapon, FireOrder $order): bool
    {
        $target->forwardDefense = $entry['profile'];
        $target->sideDefense = $entry['profile'];
        $bearing = $this->launchBearing($weapon, null, $target, $order);
        foreach ($target->getLocations() as $loc) {
            if (Mathlib::isInArc($bearing, $loc['min'], $loc['max']) && $loc['profile'] != $entry['profile']) return false;
        }
        self::force($target, $candidates, $entry['loc']);
        return true;
    }

    /* Read ($restore null) or put back a target's section bookkeeping for one shooter:
       array(had a cached section, that section, the expected-damage table). Both live on BaseShip,
       one protected and one private, hence the bound closure. */
    private static function bookkeeping(?BaseShip $target, ?int $shooterId, ?array $restore = null): array
    {
        $access = function ($shooterId, $restore) {
            if ($restore === null) {
                return array(array_key_exists($shooterId, $this->activeHitLocations),
                    isset($this->activeHitLocations[$shooterId]) ? $this->activeHitLocations[$shooterId] : null, $this->expectedDamage);
            }
            if ($restore[0]) $this->activeHitLocations[$shooterId] = $restore[1];
            else unset($this->activeHitLocations[$shooterId]);
            $this->expectedDamage = $restore[2];
            return $restore;
        };
        return Closure::bind($access, $target, BaseShip::class)($shooterId, $restore);
    }

    /* For one call: every candidate but $loc looks destroyed by the damage expected this turn, so
       the engine has nothing to roll between, and $loc is beyond reproach in the toughness
       comparison that then decides (pickLocationForHit). Undone by bookkeeping(). */
    private static function force(?BaseShip $target, array $candidates, int $loc): void
    {
        $access = function ($candidates, $loc) {
            foreach ($candidates as $candidate) $this->expectedDamage[$candidate['loc']] = ($candidate['loc'] == $loc) ? -1000000 : 1000000;
        };
        Closure::bind($access, $target, BaseShip::class)($candidates, $loc);
    }

    /* weaponManager.isOnWeaponArc: the compass heading of the target from the shooter, against
       the weapon's arc turned by the shooter's facing (and mirrored on a rolled ship). Written
       out rather than asked of BaseShip::getBearingOnUnit, which answers 360 for a unit dead
       ahead and then fails an arc that starts at 0. */
    public function onArc(BaseShip $unit, Weapon $weapon, ?BaseShip $target): bool
    {
        return $this->inArcAt($unit, $weapon, round(Mathlib::getCompassHeadingOfShip($unit, $target)));
    }

    /* onArc without a view - ORDER_VALIDATION_PLAN.md Stage 6 (Firing::fireArcRangeNotes) asks the same oracle-proven geometry
       of a player's order. inArcAt / wedgeHolds read no state of the view, hence static. */
    public static function bearsOn(BaseShip $unit, Weapon $weapon, BaseShip $target): bool
    {
        return self::inArcAt($unit, $weapon, round(Mathlib::getCompassHeadingOfShip($unit, $target)));
    }

    /* Stage T9 (area-effect weapons): weaponManager.isPosOnWeaponArc - the same arc, at the compass heading of a HEX's centre from
       the unit (mathlib.getCompassHeadingOfPoint; the page rounds it in isInArc as onArc does). */
    public function onArcHex(BaseShip $unit, Weapon $weapon, OffsetCoordinate $hex): bool
    {
        return $this->inArcAt($unit, $weapon, round(Mathlib::getCompassHeadingOfPoint(Mathlib::hexCoToPixel($unit->getHexPos()), Mathlib::hexCoToPixel($hex))));
    }

    /* Is the (rounded) compass $heading inside $weapon's arc, turned by $unit's facing - shipManager.systems.getArcs + mathlib.isInArc.
       Stage T9, M10: a SPLIT-ARC mount (the Centauri Primus's forward Twin Arrays, 240-300 and 60-120 at once) bears in EVERY one of its
       arcs - weaponManager.isOnWeaponArcMultiple / isPosOnWeaponArc over shipManager.systems.getMultipleArcs (each arc mirrored on its own
       by a roll); the live startArc/endArc is only the first of them. */
    private static function inArcAt(BaseShip $unit, Weapon $weapon, int|float|null $heading): bool
    {
        foreach (self::arcsOf($weapon) as $arc) {
            if (self::wedgeHolds($unit, $arc[0], $arc[1], $heading)) return true;
        }
        return false;
    }

    //The arcs a mount holds at once: its split list (Weapon::$startArcArray keyed from 0 when $splitArcs), else its one live arc.
    public static function arcsOf(Weapon $weapon): array
    {
        if ($weapon->splitArcs && !empty($weapon->startArcArray) && !empty($weapon->endArcArray)) {
            $arcs = array();
            foreach ($weapon->startArcArray as $i => $start) {
                if (!isset($weapon->endArcArray[$i])) continue; //getMultipleArcs skips an unmatched pair
                $arcs[] = array($start, $weapon->endArcArray[$i]);
            }
            if (count($arcs) > 0) return $arcs;
        }
        return array(array($weapon->startArc, $weapon->endArc));
    }

    //A key for "guns alike in arc" (the deciders count alike guns once): the live arc, and a split mount's every arc.
    public static function arcKey(Weapon $weapon): string
    {
        $key = $weapon->startArc . '|' . $weapon->endArc;
        if (!$weapon->splitArcs) return $key;
        foreach (self::arcsOf($weapon) as $arc) $key .= '|' . $arc[0] . '-' . $arc[1];
        return $key;
    }

    //One wedge, $start..$end of the unit's own frame, at compass $heading - getArcs (a roll mirrors it) + isInArc.
    private static function wedgeHolds(BaseShip $unit, int $start, int $end, int|float|null $heading): bool
    {
        $length = ($start > $end) ? 360 - $start + $end : $end - $start;
        $fullCircle = ($start === $end || $start == $end || $length >= 360);
        if (!$fullCircle && Movement::isRolled($unit)) {
            $mirroredStart = self::addToDirection($end, $end * -2);
            $end = self::addToDirection($start, $start * -2);
            $start = $mirroredStart;
        }

        $facing = $unit->getFacingAngle();
        $start = self::addToDirection($start, $facing);
        $end = self::addToDirection($end, $facing);

        if ($start == $end) return true;
        if ($heading == 0 && ($start == 360 || $end == 360)) return true;
        if ($start > $end) return ($heading >= $start || $heading <= $end);
        return ($heading >= $start && $heading <= $end);
    }

    //mathlib.addToDirection, as the page has it.
    private static function addToDirection(int|float $current, int|float $add): int|float
    {
        $add = fmod($add, 360);
        if ($current + $add > 360) return $add - (360 - $current);
        if ($current + $add < 0) return 360 + ($current + $add);
        return $current + $add;
    }

    /* weaponManager.checkIsInRange. A range of 0 is unlimited. A jammer or a stealth hull
       shortens the range; where the page looks closely (was the jammer on last turn, how far
       off is the stealth hull) this simply takes the worse case, which can only cost the bot a
       shot, never give it one the page would refuse. */
    public function inRange(BaseShip $unit, Weapon $weapon, ?BaseShip $target, int|float $distance): bool
    {
        $range = $weapon->range;
        if ($range == 0) return true;

        $jam = 0;
        foreach (array('Jammer', 'Stealth') as $name) {
            $system = $target->getSystemByName($name);
            if ($system) $jam = max($jam, (float)$system->getOutputWhenOffline());
        }
        if ($jam > 0) {
            $advanced = $unit->hasSpecialAbility('AdvancedSensors') || $unit->getSystemByName('Fighteradvsensors');
            if ($advanced) $jam = 0;
            $range = $range / (1 + $jam); //Improved Sensors would halve $jam: not claimed
        }

        return $distance <= $range;
    }

    /* What a volley at $chance percent should do: every gun, every shot (or pulse) of it, after armour and range. $needed: the need
       before it was clipped to 0..100, for a rollScaled weapon's hit (stage T9) and a pulse weapon's count (G1: a need over 100 still
       adds pulses); $pulses: atChance's. */
    private function expected(Weapon $weapon, BaseShip $unit, ?BaseShip $target, int $chance, ?int $hitLoc, int|float $distance, ?int $needed = null, ?int $pulses = null): int|float
    {
        return $this->atChance($weapon, $this->damagePerHit($weapon, $unit, $target, $hitLoc, $distance, $needed), $chance, $pulses, $needed, self::chainShots($weapon, $unit, $target, $this->turn));
    }

    /* The same, given what one hit does: every gun, every shot (or pulse) at $chance percent. The weapon's mode is the shot's.
       $pulses: the most pulses one roll lands, when that is not the weapon's own maxpulses (stage T9, M8 - a torpedo volley).
       $needed: the need unclipped (expected()), else $chance is taken as the need.
       $chain (W11 - chainShots): a Repeater's shots as the engine fires them - each at its own penalty (getPrevShotHitChanceMod, the
       stateless half of the weapon's getShotHitChanceMod - the stateful half must never be asked here: it carries its last answer over
       and would read the next estimate as a broken chain). ⚠️ The rule's "a miss ends the chain" is NOT in the engine for an unsplit
       Repeater (nothing marks a miss - fire() resets the marker and the loop only ever finds the sequence intact), so each shot rolls on
       its own; only the Particle Repeater's split shots (Gunsights) break on a miss. Priced as the engine fires, not as the rule reads. */
    private function atChance(Weapon $weapon, int|float $perShot, int|float $chance, ?int $pulses = null, ?int $needed = null, $chain = null): int|float
    {
        $expected = 0;
        if ($weapon->damageType === 'Pulse') {
            //one roll; the engine's count of pulses for it (expectedPulses)
            $expected = $perShot * $this->expectedPulses($weapon, ($needed !== null && $chance > 0) ? max($chance, $needed) : $chance, $pulses);
        } else if ($chain !== null) {
            for ($i = 0; $i < $chain; $i++) {
                $expected += $perShot * max(0, min(100, $chance - $weapon->getPrevShotHitChanceMod($i))) / 100;
            }
        } else {
            $shots = max(1, (int)$weapon->defaultShots);
            for ($i = 0; $i < $shots; $i++) {
                $expected += $perShot * max(0, min(100, $chance - $weapon->getShotHitChanceMod($i))) / 100;
            }
        }
        return $expected * max(1, (int)$weapon->guns) * self::rolledShots($weapon);
    }

    /* N7 (plan 10.10 NEXUS, 2026-12-21): the attacks one offensive order of $weapon makes - its die's mean for a weapon whose
       beforeFiringOrderResolution copies the order as fire resolves (InterceptModel::MULTIPLIED: a CIDS d3+1, an ACIDS d4+2, a Scattergun
       d6, a Light Scattergun d3), else 1. Until N7 the bot priced such an order as one shot (fireRulesHarness AF4). ⚠️ InterceptModel still
       meets it as ONE order (every copy at the chance one interceptor leaves) - a little more cut than the engine's copies, each engaged
       on its own. */
    private static function rolledShots(Weapon $weapon)
    {
        $faces = InterceptModel::multiplied($weapon);
        return $faces === null ? 1 : array_sum($faces) / count($faces);
    }

    /* What one hit is worth: the mode's average damage, less what the range takes off it (a
       plasma weapon's rangeDamagePenalty - Weapon::getDamageMod), less the armour it meets (after the weapon's class rules -
       armourAgainst). An
       estimate for ranking, in the spirit of BaseShip::setExpectedDamage - not a simulation. */
    /* $follow (W2 - followUp): price the hit of a sustained sequence's SECOND shot, a turn ahead, at a target the first hit: no
       shield takes anything off it (shieldInteractionDamage - 0 at the sequence's target) and the structure's armour is gone (the
       first shot's damage there, at least its armour, left one note a point; hardened advanced armour keeps half - as the engine's
       assignDamageReturnOverkill). A shot of THIS turn meets what the notes it carries say (piercedBefore). */
    private function damagePerHit(Weapon $weapon, BaseShip $unit, ?BaseShip $target, ?int $hitLoc, int|float $distance = 0, ?int $needed = null, bool $follow = false): int|float
    {
        $average = ($weapon->minDamage + $weapon->maxDamage) / 2;
        $dropout = ($target instanceof FighterFlight) ? self::dropout($weapon, $target) : null; //N7: a hit that forces the craft out
        if ($weapon->maxDamage <= 0 && $dropout === null) return 1; //no damage of its own: an effect weapon, counted as a token
        //stage T9 (M3-M5): a weapon whose damage grows with the roll, at the need it is fired at (rollDamage), not its range's mid-point
        if ($needed !== null && self::rollScaled($weapon)) $average = $this->rollDamage($weapon, $needed);

        /* $shift (N7 follow-up, 2026-12-21): what the weapon's own rule, the range and the target's shields do to EVERY roll - the pricing
           roll by roll (chartHit, critBonus, craftCrit) moves the weapon's own roll (rollShape) by it. $average keeps the mean as before
           (never under 0) for the other paths. */
        $shift = 0;
        $own = self::ownDamageRule($weapon) ? $this->ownDamageShift($weapon, $unit, $target, $distance) : null;
        if ($own !== null) {
            $average = max(0, $average + $own);
            $shift += $own;
        } else if ($weapon->rangeDamagePenalty > 0 && $distance > 0) {
            $factor = (TacGamedata::$nebulaPresent && $weapon->weaponClass === 'Plasma') ? 2 : 1; //NEBULA_PLAN.md #11
            $cut = round($distance * $weapon->rangeDamagePenalty * $factor);
            $average = max(0, $average - $cut);
            $shift -= $cut;
        }

        /* Stage T9 (the user, 2026-11-23: an EM Shield "reduces potential hit chances and damage so possibly needs considered for gauging
           incoming damage from enemies"): the hit chance has always counted a target's shields - it is the server's own formula - and now
           the damage they take off each hit does too, as Weapon's damage step takes it (getDamageMod: the strongest defence of each type,
           on arc from where the shooter stands). Asked only of a target carrying a Shield-type defence, so a decision pays nothing for the
           rest (an EA ship's Interceptors are defences too, of another type, and take nothing off). */
        if (!$follow && $this->shielded($target)) {
            try {
                $cut = $target->getDamageMod($unit, null, $this->turn, $weapon);
                $average = max(0, $average - $cut);
                $shift -= $cut;
            } catch (Throwable $e) {
                //as before stage T9: no reduction
            }
        }

        $armour = 0;
        try {
            if ($target instanceof FighterFlight) {
                $sample = $target->getSampleFighter();
                if ($sample) $armour = self::armourAgainst($weapon, $sample, $target, $unit, $this->turn, $this->gamedata);
            } else {
                $structure = $target->getStructureSystem((int)$hitLoc);
                if ($structure) {
                    $armour = self::armourAgainst($weapon, $structure, $target, $unit, $this->turn, $this->gamedata);
                    $pierced = $follow ? $armour : $this->piercedBefore($weapon, $structure);
                    if ($pierced > 0) $armour = $structure->hardAdvancedArmor ? max(floor($structure->armour / 2), $armour - $pierced) : max(0, $armour - $pierced);
                }
            }
        } catch (Throwable $e) {
            $armour = 0;
        }

        $rule = $follow ? null : self::critRule($weapon); //N7 follow-up: a crit rule of the weapon's own (critBonus, craftCrit)
        if ($target instanceof FighterFlight) {
            if ($dropout !== null) return self::craftOut($weapon, $target, $average, $armour, $dropout);
            $hit = self::chartPriced($weapon) ? $this->craftRolled($weapon, $target, $armour, $shift) : null; //N7 follow-up: roll by roll
            if ($hit === null) $hit = self::craftCapped($weapon, $target, $average, $armour);
            return ($rule === null) ? $hit : $hit + $this->craftCrit($weapon, $target, $armour, $shift, $rule);
        }

        //N7: a Rad Cannon marks boxes by the system it hits, whatever its damage - and its crit rules (radHit)
        if ($weapon instanceof RadCannon || $weapon instanceof NexusLightRadCannon) {
            $hit = $this->radHit($weapon, $unit, $target, (int)$hitLoc);
            if ($hit !== null) return max(0.5, $hit);
        }

        /* N7 follow-up (plan 10.10 NEXUS, 2026-12-21 - the user: close N7's loose ends): a Standard hit, or one pulse of a Pulse weapon, whose
           damage goes by Weapon's own loop (stockDamage) is priced on the section's hit chart, roll by roll (chartHit): the system it lands on
           loses what passes its armour, never under 0 a roll and never more than it has left; what passes a destroyed one goes on into its
           Structure, paying that armour too - or is lost, for a hit that cannot overkill (N7's noOverkill hit: every Matter gun, the Masers,
           the rail guns' shells). Until then an ordinary gun took the mean less the section Structure's armour, so hits near the armour priced
           low - Scatterguns at an Omega 2.0 / 1.0 a hit, the engine's 3.34 / 2.58 (fireRulesHarness AG1). The Masers' and Charge Cannons'
           crit rules go on top (critBonus). */
        if (!$follow && self::chartPriced($weapon)) {
            $hit = $this->chartHit($weapon, $unit, $target, (int)$hitLoc, $shift, !($weapon->noOverkill && !$weapon->doOverkill));
            if ($hit !== null) {
                if ($rule !== null) $hit += $this->critBonus($weapon, $unit, $target, (int)$hitLoc, $shift, $rule);
                return max(0.5, $hit);
            }
        }

        $strut = $this->strutShare($weapon, $unit, $target, (int)$hitLoc); //N7: array(the chance a hit lands on a Connection Strut, its armour, what its Structures have left), or null

        if ($weapon->damageType === 'Raking') {
            //each system's armour once a shot, on the section's hit chart (rakeArmour; the structure's alone, once, if the chart can't be read)
            $hit = $average - $this->rakeArmour($weapon, $unit, $target, (int)$hitLoc, $average, $follow, $armour);
            if ($strut !== null) {
                /* what the rakes put past a strut's armour (each rake at the strut's chance, its armour once a shot) the chart counted once, as
                   boxes the strut never loses: it is marked twice on its Structures, no more than they have left (N7 follow-up) */
                $rakes = max(1, (int)ceil($average / max(1, (int)$weapon->getRakeSize())));
                $past = max(0, $strut[0] * $average - $strut[1] * (1 - pow(1 - $strut[0], $rakes)));
                $hit += min(2 * $past, $strut[2]) - $past;
            }
            return max(0.5, $hit);
        }

        $hit = $average - $armour;
        //the mean less the Structure's armour for every hit: one on a strut is what passed ITS armour, twice - no more than its Structures have left
        if ($strut !== null) $hit += $strut[0] * (min(2 * max(0, $average - $strut[1]), $strut[2]) - max(0, $average - $armour));
        return max(0.5, $hit);
    }

    /* N7 (plan 10.10 NEXUS, 2026-12-21): THE CONNECTION STRUT - a weak point on the hit chart (the Grome, the Craytan, the old Makar): it
       takes a hit on 999 boxes it never loses, and in the Critical phase marks what passed its armour TWICE on its section's Structure
       (ConnectionStrut::testCritical; the rest on the primary one). array(the chance a Standard hit at $target's section $hitLoc lands on a
       strut - the hit chart's lines, a live system of the line alike (rakeChart) - that strut's armour against $weapon, and what its
       Structures have left to take the doubled damage: its own section's, then the primary's - strutCap), or null: no strut on the unit, or
       none on the line. damagePerHit adds the second helping to a raking or a plain estimate (fireRulesHarness AF7); a hit priced on the
       chart (chartHit) takes the strut's line there. N7 follow-up (2026-12-21): the doubled damage no more than the Structures have left
       (testCritical: min of it and the section's health, the rest on the primary, min of its health) - until then never capped (AG4). */
    private function strutShare(Weapon $weapon, $unit, $target, $hitLoc)
    {
        $key = (int)$target->id;
        if (!isset($this->struts[$key])) {
            $this->struts[$key] = false;
            foreach ($target->systems as $system) if ($system instanceof ConnectionStrut) { $this->struts[$key] = true; break; }
        }
        if (!$this->struts[$key]) return null;
        try {
            $read = $this->rakeChart($target, $hitLoc, $unit, !empty($weapon->noPrimaryHits));
            if ($read === null) return null;
            list($chart, $groups) = $read;
            $p = 0;
            $armour = 0;
            $cap = 0;
            foreach ($groups as $group) {
                foreach ($group['ids'] as $id) {
                    $system = $chart[$id]['system'];
                    if (!($system instanceof ConnectionStrut)) continue;
                    $share = $group['p'] / count($group['ids']);
                    $p += $share;
                    $armour += $share * self::armourAgainst($weapon, $system, $target, $unit, $this->turn, $this->gamedata);
                    $cap += $share * self::strutCap($chart, $id);
                }
            }
        } catch (Throwable $e) {
            return null;
        }
        return $p > 0 ? array($p, $armour / $p, $cap / $p) : null;
    }

    /* N7 follow-up: what the Structures behind the strut $id of a rakeChart have left - the most its doubled damage can mark
       (ConnectionStrut::testCritical: its own section's Structure, then the primary; the chart's sinks, a destroyed section read as the primary). */
    private static function strutCap(array $chart, $id)
    {
        $cap = 0;
        for ($sink = $chart[$id]['sink']; $sink !== null; $sink = $chart[$sink]['sink']) $cap += $chart[$sink]['health'];
        return $cap;
    }
    private $struts = array(); //unit id => does it carry a Connection Strut

    /* The armour one raking hit of $average at $target's section $hitLoc pays, in the engine's way (the user, 2026-12-15 - until then the bot
       took the section Structure's armour off EVERY rake: a Heavy Laser at an Omega's front priced 12 a hit, the engine's 27). Weapon::damage
       splits the hit into rakes (getRakeSize, the last the remainder); each rake rolls the section's hit chart (rakeChart - getHitSystemByTable);
       doDamage pays a system's armour ONCE a shot ($fireOrder->armorIgnored, by system id) - hardened Advanced Armor half its armour again on
       every repeat rake (intended - the user: "more effective against all Raking"); a rake under a system's armour pierces only what it pays;
       a rake that destroys a system goes on into its Structure (getOverkillSystem - a section Structure into the primary one), and a later
       rake at a name with nothing left alive meets the section's Structure. Expected, rake by rake, each system's state as chances -
       destroyed, or alive with so much health left and armour pierced - so two, three, more rakes into one system, and a Structure that
       dies part-way spilling into the primary, go as the engine's do. Its armour is armourAgainst's (class rules, Armor Reduced) less what
       a sustained sequence pierced (piercedBefore - any system now, the notes name it), the section Structure's all of it for $follow.
       Not modelled: in-arc / thruster-side / reloading preferences among systems of one name; damage lost past a destroyed primary
       Structure (FireDecider caps a shot at the target's health left); a rake size getDamage sets (customPhaseDisruptor, PentagonArray:
       getRakeSize reads their least); a weapon's own armour rule or damage loop (molecular, Hypergraviton - armourAgainst's limits).
       $fallback (the section Structure's armour, once) when there is no hit chart to read. Remembered for the view's life (rakePaid).
       fireRulesHarness AA (and M3): within 10% of the engine's own shots, AA7 within 4%. */
    private function rakeArmour(Weapon $weapon, $unit, $target, $hitLoc, $average, $follow, $fallback)
    {
        try {
            $read = $this->rakeChart($target, $hitLoc, $unit, !empty($weapon->noPrimaryHits));
            if ($read === null) return $fallback;
            list($chart, $groups, $chartKey) = $read;
            //the same answer for the view's life: a ship's armour does not ask where the shooter stands (the chart's key holds the bearing a TAG line does)
            $memo = $chartKey . '|' . spl_object_id($weapon) . ':' . (int)$weapon->firingMode . ':' . round($average, 6) . ':' . ($follow ? 1 : 0)
                . ':' . ($weapon->isOverloadingOnTurn($this->turn) ? 1 : 0);
            if (array_key_exists($memo, $this->rakePaid)) return $this->rakePaid[$memo];
            $section = $target->getStructureSystem($hitLoc);
            $armour = array();
            $again = array();
            foreach ($chart as $id => $entry) {
                $system = $entry['system'];
                $a = self::armourAgainst($weapon, $system, $target, $unit, $this->turn, $this->gamedata);
                $pierced = ($follow && $system === $section) ? $a : $this->piercedBefore($weapon, $system);
                if ($pierced > 0) $a = $system->hardAdvancedArmor ? max(floor($system->armour / 2), $a - $pierced) : max(0, $a - $pierced);
                $armour[$id] = $a;
                $again[$id] = $system->hardAdvancedArmor ? floor($system->armour / 2) : 0;
            }
            $rake = max(1, (int)$weapon->getRakeSize());
            /* Each system's state, as chances: destroyed, or alive with so much health left and so much armour pierced (doDamage's armorIgnored -
               what it paid; untouched: the whole of it to pay, the first time). A rake rolls a chart line - a group, the systems of one name - and
               lands on one of its LIVE systems alike, each one's chance of being alive weighed separately; on the line's Structure ('none') when
               every one is destroyed. What reaches a live system pays what armour is left of it (hardened Advanced Armor: half its armour again,
               every time after the first); a destroyed system sends the rest on into its Structure, a destroyed Structure what reaches it, whole
               - systems first, then section Structures, then the primary one, the same rake. */
            $dead = array();
            $live = array(); //system id => key => array(health left, armour pierced, hit before, chance)
            $order = array();
            foreach ($chart as $id => $entry) {
                $dead[$id] = 0.0;
                $live[$id] = array('new' => array($entry['health'], 0, false, 1.0));
                $order[$id] = ($entry['system'] instanceof Structure) ? ($entry['sink'] === null ? 2 : 1) : 0;
            }
            asort($order);
            $paid = 0;
            for ($left = $average; $left > 1e-9; $left -= $rake) {
                $r = min($rake, $left);
                $arrive = array(); //system id => list of array(amount, chance a state of it is reached by, the destroyed state too)
                foreach ($groups as $group) {
                    $allDead = 1.0;
                    $alive = 0.0;
                    foreach ($group['ids'] as $id) {
                        $allDead *= $dead[$id];
                        $alive += 1 - $dead[$id];
                    }
                    if ($alive > 1e-12) foreach ($group['ids'] as $id) $arrive[$id][] = array($r, $group['p'] * (1 - $allDead) / $alive, false);
                    if ($group['none'] !== null && $allDead > 0) $arrive[$group['none']][] = array($r, $group['p'] * $allDead, true);
                }
                foreach ($order as $id => $depth) {
                    if (!isset($arrive[$id])) continue;
                    $sink = $chart[$id]['sink'];
                    $hardened = !empty($chart[$id]['system']->hardAdvancedArmor);
                    $was = $live[$id]; //as the rake starts: its arrivals are one rake's different ways, each from the same state
                    $now = $was;
                    $killed = 0;
                    foreach ($arrive[$id] as $one) {
                        list($m, $c, $whole) = $one;
                        foreach ($was as $key => $s) {
                            list($health, $pierced, $hit, $q) = $s;
                            $x = $c * $q;
                            if ($x <= 0) continue;
                            $pay = ($hit && $hardened) ? min($m, $again[$id]) : min($m, max(0, $armour[$id] - $pierced));
                            $paid += $x * $pay;
                            $now[$key][3] -= $x;
                            if ($m - $pay >= $health) {
                                $killed += $x;
                                if ($sink !== null && $m - $pay - $health > 0) $arrive[$sink][] = array($m - $pay - $health, $x, true);
                                continue;
                            }
                            $to = round($health - $m + $pay, 3) . '|' . round($pierced + $pay, 3);
                            if (!isset($now[$to])) $now[$to] = array($health - $m + $pay, $pierced + $pay, true, 0.0);
                            $now[$to][3] += $x;
                        }
                        if ($whole && $sink !== null && $dead[$id] > 0) $arrive[$sink][] = array($m, $c * $dead[$id], true); //destroyed: on whole
                    }
                    foreach ($now as $key => $s) if ($s[3] < 1e-9) unset($now[$key]);
                    $live[$id] = $now;
                    $dead[$id] += $killed;
                }
            }
            return $this->rakePaid[$memo] = $paid;
        } catch (Throwable $e) {
            return $fallback;
        }
    }

    /* What one Standard hit (one pulse of a Pulse weapon) of $weapon takes off $target's section $hitLoc - the engine's Weapon::damage /
       doDamage, roll by roll: the hit chart's line (rakeChart - every d20 roll at once), a live system of it alike; the roll (rollShape,
       moved by $shift - the range, the weapon's own rule, shields) less that system's armour (armourAgainst - class rules, the weapon's own
       rule, Armor Reduced; less what a sustained shot pierced - piercedBefore), never under 0 and never more than the system has left
       (assignDamageReturnOverkill). $overkill: what passes a destroyed system goes on into its Structure, paying THAT armour too, and a
       section Structure's on into the primary (getOverkillSystem; doDamage pays each system's armour again - only a raking shot's is
       remembered); otherwise the rest is lost (noOverkill). A Connection Strut on the line: what passes its armour, twice, on the Structures
       behind it, no more than they have left (strutCap - ConnectionStrut::testCritical). null when the unit has no hit chart to read.
       N7 (2026-12-21) priced the noOverkill hit this way, a flat spread; the N7 follow-up (2026-12-21) every Standard hit, on the roll's own
       shape (fireRulesHarness AF2, AG1). Remembered for the view's life. */
    private function chartHit(Weapon $weapon, $unit, $target, $hitLoc, $shift, $overkill)
    {
        try {
            $read = $this->rakeChart($target, $hitLoc, $unit, !empty($weapon->noPrimaryHits));
            if ($read === null) return null;
            list($chart, $groups, $chartKey) = $read;
            $memo = $chartKey . '|' . spl_object_id($weapon) . ':' . (int)$weapon->firingMode . ':' . $weapon->minDamage . '-' . $weapon->maxDamage . ':'
                . round($shift, 4) . ':' . ($overkill ? 1 : 0) . ':' . (int)$unit->id . ':' . ($weapon->isOverloadingOnTurn($this->turn) ? 1 : 0);
            if (array_key_exists($memo, $this->chartHits)) return $this->chartHits[$memo];
            $shape = $this->rollShape($weapon);
            $armour = $this->chartArmour($weapon, $unit, $target, $chart);
            $value = 0;
            foreach ($groups as $group) {
                $sum = 0;
                foreach ($group['ids'] as $id) {
                    if ($chart[$id]['system'] instanceof ConnectionStrut) {
                        $cap = self::strutCap($chart, $id);
                        foreach ($shape as $roll) $sum += $roll[1] * min(2 * max(0, $roll[0] + $shift - $armour[$id]), $cap);
                        continue;
                    }
                    foreach ($shape as $roll) $sum += $roll[1] * self::landed($chart, $armour, $id, $roll[0] + $shift, $overkill);
                }
                $value += $group['p'] * $sum / count($group['ids']);
            }
            return $this->chartHits[$memo] = $value;
        } catch (Throwable $e) {
            return null;
        }
    }
    private $chartHits = array(); //chartHit's answers

    //chartHit: the boxes $damage takes off the chart's system $id (on into its sinks for $overkill), each paying its own armour
    private static function landed(array $chart, array $armour, $id, $damage, $overkill)
    {
        $boxes = 0;
        for ($at = $id; $at !== null; $at = $chart[$at]['sink']) {
            $pass = $damage - $armour[$at];
            $health = $chart[$at]['health'];
            if ($pass < $health) return $boxes + max(0, $pass);
            $boxes += $health; //destroyed: the rest, if any, overkills
            $damage = $pass - $health;
            if (!$overkill || $damage <= 0) break;
        }
        return $boxes;
    }

    //Every system of a rakeChart: its armour against $weapon (armourAgainst), less what a sustained shot of it pierced this turn (piercedBefore).
    private function chartArmour(Weapon $weapon, $unit, $target, array $chart)
    {
        $armour = array();
        foreach ($chart as $id => $entry) {
            $system = $entry['system'];
            $a = self::armourAgainst($weapon, $system, $target, $unit, $this->turn, $this->gamedata);
            $pierced = $this->piercedBefore($weapon, $system);
            if ($pierced > 0) $a = $system->hardAdvancedArmor ? max(floor($system->armour / 2), $a - $pierced) : max(0, $a - $pierced);
            $armour[$id] = $a;
        }
        return $armour;
    }

    /* N7 follow-up (2026-12-21): the damage one roll of $weapon's current mode does, as the engine rolls it - a list of array(value, chance),
       least first. Read off the weapon's own getDamage with its dice forced (forcedFaces - every die at its top face, then one lower at a
       time): k dice of s faces and a constant read as s faces k apart, so their sum is convolved - a 2d6 a bell, a d10 flat. It only stands
       in for minDamage..maxDamage, so a roll that does not read that way (dice of two sizes, a roll not on Dice, one that throws) or whose
       least and most are not the weapon's own: every whole value between them alike. Remembered per weapon, mode and damage range. */
    private function rollShape(Weapon $weapon)
    {
        $lo = (float)$weapon->minDamage;
        $hi = max($lo, (float)$weapon->maxDamage);
        $key = spl_object_id($weapon) . ':' . (int)$weapon->firingMode . ':' . $lo . ':' . $hi;
        if (isset($this->rollShapes[$key])) return $this->rollShapes[$key];
        $shape = null;
        try {
            $order = new FireOrder(-1, 'normal', 0, 0, $weapon->id, -1, $this->turn, (int)$weapon->firingMode, 0, 0, 1, 0, 0, null, null, null);
            $roll = function () use ($weapon, $order) { return (float)@$weapon->getDamage($order); };
            $faces = self::forcedFaces($roll);
            if ($faces !== null && self::forcedFaces($roll) === $faces) {
                $s = count($faces);
                $k = ($s > 1) ? $faces[0] - $faces[1] : 0;
                $c = $faces[$s - 1] - $k; //the constant: every die at 1 is c + k
                $fits = ($s === 1) || ($k >= 1 && $k <= 20 && abs($k - round($k)) < 1e-9);
                for ($p = 1; $fits && $p < $s; $p++) $fits = abs($faces[$p] - ($faces[0] - $k * $p)) < 1e-9;
                if ($fits && abs($c + $k - $lo) < 1e-9 && abs($c + $k * $s - $hi) < 1e-9) {
                    $sums = array(0 => 1.0);
                    for ($i = 0; $i < (int)round($k); $i++) {
                        $next = array();
                        foreach ($sums as $total => $p) for ($f = 1; $f <= $s; $f++) $next[$total + $f] = ($next[$total + $f] ?? 0) + $p / $s;
                        $sums = $next;
                    }
                    $shape = array();
                    foreach ($sums as $total => $p) $shape[] = array($c + $total, $p);
                }
            }
        } catch (Throwable $e) {
            $shape = null;
        }
        if ($shape === null) {
            $n = max(1, (int)round($hi - $lo) + 1);
            $shape = array();
            for ($i = 0; $i < $n; $i++) $shape[] = array($n === 1 ? ($lo + $hi) / 2 : $lo + $i * ($hi - $lo) / ($n - 1), 1 / $n);
        }
        return $this->rollShapes[$key] = $shape;
    }
    private $rollShapes = array();

    /* Does $weapon's damage go by Weapon's own loop - damage, damageOneSheet, doDamage, getOverkillSystem all Weapon's (chartHit prices that
       loop)? STOCK_DAMAGE: classes whose override leaves a ship's hit as Weapon's (the Repeaters only pin a flight's hit on one craft). Not:
       the Mass Driver (always the Structure), the Solar weapons, the molecular and plasma-stream loops, the Ramming Attack... Per class. */
    const STOCK_DAMAGE = array('ParticleRepeater', 'RepeaterGun');

    //N7 follow-up: is a hit of $weapon priced on the hit chart, roll by roll (chartHit)? A Standard hit or a pulse, by Weapon's own damage loop.
    public static function chartPriced(Weapon $weapon)
    {
        return !self::rollScaled($weapon) && ($weapon->damageType === 'Standard' || $weapon->damageType === 'Pulse') && self::stockDamage($weapon);
    }

    private static function stockDamage(Weapon $weapon)
    {
        $class = get_class($weapon);
        if (!isset(self::$stockDamage[$class])) {
            $stock = true;
            foreach (array('damage', 'damageOneSheet', 'doDamage', 'getOverkillSystem') as $method) {
                $owner = (new ReflectionMethod($weapon, $method))->getDeclaringClass()->getName();
                if ($owner !== 'Weapon' && !in_array($owner, self::STOCK_DAMAGE, true)) $stock = false;
            }
            self::$stockDamage[$class] = $stock;
        }
        return self::$stockDamage[$class];
    }
    private static $stockDamage = array();

    /* N7 follow-up (plan 10.10 NEXUS, 2026-12-21 - the user's rulings: "Only these weapons' bonus", a critical "half the system's boxes"):
       the weapons whose hit adds to the critical roll of the system it hits (their onDamagedSystem; none at Advanced Armor -
       WeaponEM::isTargetEMResistant): 'maser' - the Masers force the roll even through no armour and add what they did to it again (critRollMod
       += boxes, forceCriticalRoll); a number - the Charge Cannons add that much to the roll of a system they damaged. The Rad Cannons' rules
       are radHit's. The same mods reach a fighter's dropout roll (craftCrit). */
    const CRIT_RULES = array('Maser' => 'maser', 'NexusHeavyMaser' => 'maser', 'NexusLightMaser' => 'maser', 'NexusChargeCannon' => 3, 'NexusLightChargeCannon' => 2);
    private static function critRule(Weapon $weapon)
    {
        foreach (self::CRIT_RULES as $class => $rule) if ($weapon instanceof $class) return $rule;
        return null;
    }

    /* The criticals a d20 + $mod roll is expected to put on $system (ShipSystem::testCritical: the last step of its table the roll reaches - one
       class, or several - every one a critical; the table is the protected possibleCriticals, read in ShipSystem's scope). $mod: the damage
       it has taken, its critRollMod and its unit's, anything added. Remembered per system and mod. */
    private function critsExpected($system, $mod)
    {
        $key = spl_object_id($system) . ':' . round($mod, 4);
        if (isset($this->critsMemo[$key])) return $this->critsMemo[$key];
        if (self::$critTable === null) self::$critTable = Closure::bind(static function ($system) { return $system->possibleCriticals; }, null, ShipSystem::class);
        $table = (self::$critTable)($system);
        $sum = 0;
        if (is_array($table) && count($table) > 0) {
            for ($die = 1; $die <= 20; $die++) {
                $found = null;
                foreach ($table as $step => $crits) if ($die + $mod >= $step) $found = $crits;
                if ($found !== null) $sum += is_array($found) ? count($found) : 1;
            }
        }
        return $this->critsMemo[$key] = $sum / 20;
    }
    private $critsMemo = array();
    private static $critTable = null; //critsExpected's way in to the protected possibleCriticals

    //The -2 an EM hardened unit takes off the critical roll of a system an Electromagnetic shot affected (WeaponEM::hardenedCriticalRoll), or 0.
    private static function hardening(Weapon $weapon, $target)
    {
        if ($weapon->weaponClass !== 'Electromagnetic' || !WeaponEM::isHardened($target)) return 0;
        return WeaponEM::HARDENED_CRIT_MOD + Officers::surgeHardening($target);
    }

    /* N7 follow-up (2026-12-21): what a hit of a CRIT_RULES weapon at $target's section $hitLoc adds in criticals over an ordinary hit, in
       boxes - each expected critical worth half what its system has left (the user's ruling). Roll by roll on the chart (rollShape, $shift), a
       live system of the line alike, as chartHit: one the hit destroys rolls nothing; one it leaves rolls d20 + its damage + its mods
       (critsExpected - a Structure's table is empty, a strut rolls none) - a Maser's at the boxes again and forced even through no armour, a
       Charge Cannon's at its number more when it did damage - against what an ordinary hit's roll would give (none without damage). An EM
       hardened unit's -2 in both. Not counted: the overkill's systems (Structures - no table). fireRulesHarness AG2 (the engine's own
       testCritical, both ways). Remembered for the view's life. */
    private function critBonus(Weapon $weapon, $unit, $target, $hitLoc, $shift, $rule)
    {
        try {
            $read = $this->rakeChart($target, $hitLoc, $unit, !empty($weapon->noPrimaryHits));
            if ($read === null) return 0;
            list($chart, $groups, $chartKey) = $read;
            $memo = $chartKey . '|' . spl_object_id($weapon) . ':' . (int)$weapon->firingMode . ':' . $weapon->minDamage . '-' . $weapon->maxDamage . ':'
                . round($shift, 4) . ':' . (int)$unit->id;
            if (array_key_exists($memo, $this->critBonuses)) return $this->critBonuses[$memo];
            $shape = $this->rollShape($weapon);
            $armour = $this->chartArmour($weapon, $unit, $target, $chart);
            $less = self::hardening($weapon, $target);
            $value = 0;
            foreach ($groups as $group) {
                $sum = 0;
                foreach ($group['ids'] as $id) {
                    $system = $chart[$id]['system'];
                    if ($system instanceof Structure || $system instanceof ConnectionStrut || WeaponEM::isTargetEMResistant($target, $system)) continue;
                    $health = $chart[$id]['health'];
                    $base = $system->getTotalDamage() + $system->critRollMod + $target->critRollMod - $less;
                    foreach ($shape as $roll) {
                        $pass = $roll[0] + $shift - $armour[$id];
                        if ($pass >= $health) continue; //destroyed: no roll
                        $x = max(0, $pass);
                        if ($rule === 'maser') $more = $this->critsExpected($system, $base + 2 * $x) - ($x > 0 ? $this->critsExpected($system, $base + $x) : 0);
                        else if ($x > 0) $more = $this->critsExpected($system, $base + $x + $rule) - $this->critsExpected($system, $base + $x);
                        else continue;
                        $sum += $roll[1] * $more * ($health - $x) / 2;
                    }
                }
                $value += $group['p'] * $sum / count($group['ids']);
            }
            return $this->critBonuses[$memo] = $value;
        } catch (Throwable $e) {
            return 0;
        }
    }
    private $critBonuses = array();

    /* N7 follow-up (2026-12-21): the same at a flight - the hit lands on the healthiest craft (craftCapped); left alive, its dropout roll
       (Fighter::testCritical: a d10 + the flight's dropout bonus + its mods beats the structure it has left - dropChance) is a Maser's forced,
       at the boxes more, a Charge Cannon's at its number more when it did damage, against an ordinary hit's (none without damage). A craft put
       out is priced as lost, all it has left - as N7's dropout weapons (craftOut). EM hardening's -2 in both; nothing under Advanced Armor. */
    private function craftCrit(Weapon $weapon, FighterFlight $flight, $armour, $shift, $rule)
    {
        $craft = null;
        $health = 0;
        foreach ($flight->systems as $fighter) {
            if ($fighter instanceof Fighter && !$fighter->isDestroyed() && $fighter->getRemainingHealth() > $health) { $craft = $fighter; $health = $fighter->getRemainingHealth(); }
        }
        if ($craft === null || WeaponEM::isTargetEMResistant($flight, $craft)) return 0;
        try {
            $bonus = $flight->getSpecialDropout() ? $flight->getDropOutBonusSpecial($this->gamedata) : $flight->getDropOutBonus();
        } catch (Throwable $e) {
            return 0;
        }
        $base = $bonus + $craft->critRollMod + $flight->critRollMod - self::hardening($weapon, $flight);
        $value = 0;
        foreach ($this->rollShape($weapon) as $roll) {
            $pass = $roll[0] + $shift - $armour;
            if ($pass >= $health) continue; //destroyed
            $x = max(0, $pass);
            $left = $health - $x;
            if ($rule === 'maser') $more = self::dropChance($left, $base + $x) - ($x > 0 ? self::dropChance($left, $base) : 0);
            else if ($x > 0) $more = self::dropChance($left, $base + $rule) - self::dropChance($left, $base);
            else continue;
            $value += $roll[1] * $more * $left;
        }
        return $value;
    }

    //Fighter::testCritical: the chance a d10 + $mod beats $left (the craft's structure left)
    private static function dropChance($left, $mod)
    {
        return max(0, min(10, 10 - floor($left - $mod))) / 10;
    }

    /* N7 (plan 10.10 NEXUS, 2026-12-21): what one hit of a Rad Cannon (the Cascor's; the Nexus Light one) takes off $target's section
       $hitLoc, in boxes - its own beforeDamage / onDamagedSystem: nothing at a ship of an Ancient race (factionAge over 2); an interposed
       Shield (in arc of the shooter, powered, whole) takes the shot whatever the chart says - one of them alike, destroyed; otherwise the
       hit chart's line (rakeChart, a live system alike): a Structure loses the weapon's mark (minDamage - 10, the Light's 6; 12 for a Rad
       Cannon whose ship carries an Expert Ion Technician), a weapon, thruster, jump engine or shield all it has left. null when the unit has
       no hit chart to read. Until N7 a flat 10 that could not overkill, whatever it met (fireRulesHarness AF6).
       N7 follow-up (2026-12-21 - the user's rulings: these weapons' crit rules, each critical worth half what its system has left): a C&C hit
       forces its critical roll at +2 (the Light's +1; an Expert Ion Technician's +4 - Officers::RAD_CNC_CRIT_MOD) - critsExpected; a Scanner
       hit is one critical (Output Reduced 1), an Engine's one (2; the Light's 1); with an Expert Ion Technician the Scanner, Engine, reactor
       and Sub Reactor roll too (forced, nothing added); a Gravitic Shield hit costs a Shield Generator a point of output - one critical on it. */
    private function radHit(Weapon $weapon, $unit, $target, $hitLoc)
    {
        if ((int)$target->factionAge > 2) return 0;
        $mark = (int)$weapon->minDamage;
        $ion = $weapon instanceof RadCannon && TacGamedata::$officersPresent && Officers::improvesRadCannon($unit);
        if ($ion) $mark = Officers::RAD_STRUCTURE_BOXES;
        $cnc = ($weapon instanceof RadCannon) ? ($ion ? Officers::RAD_CNC_CRIT_MOD : 2) : 1;
        $generator = 0; //the critical a Gravitic Shield hit puts on the first live Shield Generator: half what it has left
        foreach ($target->systems as $system) {
            if ($system instanceof ShieldGenerator && !$system->isDestroyed()) { $generator = $system->getRemainingHealth() / 2; break; }
        }
        try {
            $bearing = $target->getBearingOnUnit($unit);
            $shields = array();
            foreach ($target->systems as $shield) {
                if ($shield instanceof Shield && !$shield->isDestroyed() && !$shield->isOfflineOnTurn($this->turn) && mathlib::isInArc($bearing, $shield->startArc, $shield->endArc)) {
                    $shields[] = $shield->getRemainingHealth() + ($shield instanceof GraviticShield ? $generator : 0);
                }
            }
            if (count($shields) > 0) return array_sum($shields) / count($shields);
            $read = $this->rakeChart($target, $hitLoc, $unit, !empty($weapon->noPrimaryHits));
        } catch (Throwable $e) {
            return null;
        }
        if ($read === null) return null;
        list($chart, $groups) = $read;
        $value = 0;
        foreach ($groups as $group) {
            $sum = 0;
            foreach ($group['ids'] as $id) {
                $system = $chart[$id]['system'];
                $left = $chart[$id]['health'];
                $roll = $system->getTotalDamage() + $system->critRollMod + $target->critRollMod; //where its critical roll starts
                //onDamagedSystem's order
                if ($system instanceof Structure) $sum += min($mark, $left);
                else if ($system instanceof Shield) $sum += $left + ($system instanceof GraviticShield ? $generator : 0);
                else if ($system instanceof Weapon || $system instanceof Thruster || $system instanceof JumpEngine) $sum += $left;
                else if ($system instanceof CnC) $sum += $this->critsExpected($system, $roll + $cnc) * $left / 2;
                else if ($system instanceof Scanner || $system instanceof Engine) $sum += (1 + ($ion ? $this->critsExpected($system, $roll) : 0)) * $left / 2;
                else if ($ion && ($system instanceof Reactor || $system instanceof SubReactorUniversal)) $sum += $this->critsExpected($system, $roll) * $left / 2;
            }
            $value += $group['p'] * $sum / count($group['ids']);
        }
        return $value;
    }

    /* Where a rake at $target's section $loc lands - the engine's getHitSystemByTable, every roll of the d20 at once: system id =>
       array('system', 'p' (its share of a rake), 'sink' (the Structure its overkill goes on into - null for a Structure), 'health'
       (left)). 'Primary' sends that share to the primary chart (to the section Structure for a noPrimaryHits
       weapon); a name with nothing alive, or a roll past the chart's last, to the section Structure; a destroyed Structure to the primary
       one; a name's live systems share alike. null when the unit has no hit chart (getHitSystemByDice) - rakeArmour falls back. Remembered
       per unit and section for the view (with the shooter's bearing only for a chart naming a TAG). */
    private function rakeChart($target, $loc, $unit, $noPrimary)
    {
        if (!isset($target->hitChart[0]) || !isset($target->hitChart[$loc])) return null;
        $tagged = false;
        foreach (array($loc, 0) as $l) foreach ($target->hitChart[$l] as $name) if (strpos((string)$name, ':') !== false) $tagged = true;
        $bearing = $tagged ? $target->getBearingOnUnit($unit) : 0;
        $key = (int)$target->id . ':' . (int)$loc . ':' . ($noPrimary ? 1 : 0) . ($tagged ? ':' . round($bearing) : '');
        if (!array_key_exists($key, $this->rakeCharts)) {
            $chart = array();
            $groups = array();
            $this->chartInto($target, (int)$loc, 1.0, $bearing, $noPrimary, $chart, $groups);
            $this->rakeCharts[$key] = array($chart, array_values($groups), $key);
        }
        return $this->rakeCharts[$key];
    }
    private $rakeCharts = array();
    private $rakePaid = array(); //rakeArmour's answers

    private function chartInto($target, $loc, $share, $bearing, $noPrimary, array &$chart, array &$groups)
    {
        $rolls = $target->hitChart[$loc];
        ksort($rolls);
        $from = 0;
        $structure = $target->getStructureSystem($loc);
        foreach ($rolls as $roll => $name) {
            $p = $share * ((int)$roll - $from) / 20;
            $from = (int)$roll;
            if ($p <= 0) continue;
            if ($name == 'Primary') { //the engine's own test (getHitSystemByTable)
                if ($noPrimary || (int)$loc === 0) self::chartLine($target, array($structure), null, $p, $chart, $groups);
                else $this->chartInto($target, 0, $p, $bearing, $noPrimary, $chart, $groups);
                continue;
            }
            $found = $target->getSystemsByNameLoc($name, $loc, $bearing, false);
            if (count($found) === 0) self::chartLine($target, array($structure), null, $p, $chart, $groups);
            else self::chartLine($target, $found, $structure, $p, $chart, $groups);
        }
        if ($from < 20) self::chartLine($target, array($structure), null, $share * (20 - $from) / 20, $chart, $groups);
    }

    /* One chart line: its live $systems, alike, and where it goes once they are all destroyed - $none, the section's Structure (getHitSystemByTable
       finds no live system of the name), or a Structure's own overkill on (null). Lines with the same systems add up. */
    private static function chartLine($target, array $systems, $none, $p, array &$chart, array &$groups)
    {
        $ids = array();
        foreach ($systems as $system) {
            $id = self::chartAdd($target, $system, $chart);
            if ($id !== null) $ids[] = $id;
        }
        if (count($ids) === 0) return;
        $noneId = ($none === null) ? $chart[$ids[0]]['sink'] : self::chartAdd($target, $none, $chart);
        if (count($ids) === 1 && $noneId === $ids[0]) $noneId = $chart[$ids[0]]['sink']; //a dead section Structure read as the primary
        sort($ids);
        $key = implode(',', $ids) . '>' . $noneId;
        if (!isset($groups[$key])) $groups[$key] = array('ids' => $ids, 'none' => $noneId, 'p' => 0);
        $groups[$key]['p'] += $p;
    }

    /* $system into the chart (a destroyed Structure read as the primary one, getOverkillSystem), with the Structure its overkill goes on into
       ('sink' - a section Structure's the primary one, the primary's none) - its id, null for none. */
    private static function chartAdd($target, $system, array &$chart)
    {
        if ($system === null) return null;
        if ($system instanceof Structure) {
            $primary = $target->getStructureSystem(0);
            if ($system->isDestroyed() || $system->getRemainingHealth() <= 0) $system = $primary; //overkill to the primary
            if ($system === null) return null;
            //a section Structure destroyed in the shot overkills to the primary one (getOverkillSystem)
            $sink = ($primary !== null && $primary !== $system && !$primary->isDestroyed() && $primary->getRemainingHealth() > 0) ? $primary : null;
        } else {
            $sink = $target->getStructureSystem($system->getStructureLocation());
            if ($sink === null || $sink->isDestroyed() || $sink->getRemainingHealth() <= 0) $sink = $target->getStructureSystem(0);
        }
        $sinkId = ($sink === null) ? null : self::chartAdd($target, $sink, $chart);
        $id = (int)$system->id;
        if (!isset($chart[$id])) $chart[$id] = array('system' => $system, 'sink' => $sinkId, 'health' => $system->getRemainingHealth());
        return $id;
    }

    /* What one hit takes off a flight (the user, 2026-12-10: "capping fighter damage at the craft's remaining structure ... except for weapons
       like Pulse weapons whose shots can be distributed across multiple fighters in a flight"). The hit lands on ONE craft - the healthiest
       when every craft can die (FighterFlight::getHitSystem) - and what it does past that craft's structure is lost (Weapon::getOverkillSystem:
       no overkill on a flight); a raking hit there is a Standard one (Weapon::damage), armour once. So: the damage past armour, no more than the
       healthiest craft has left, the weapon's damage taken as spread evenly from its least to its most (the dice's own shape is not asked).
       A linked weapon's shots all land on one craft (Weapon::damage's linkedHit), so each shot gets its share of that craft. Each pulse of a
       Pulse weapon (each shot of a multi-shot one) is its own hit, and the hits go craft to craft: one is capped, the volley is not - the
       user's exception. Was: the sample craft's armour and no cap - a Heavy Laser priced at 27 a hit on 15-point Thunderbolts. Since the N7
       follow-up a Standard hit or pulse by Weapon's own loop asks the dice instead (craftRolled); the rest (a rake, a weapon of its own loop,
       one whose damage grows with the roll) stays here. */
    private static function craftCapped(Weapon $weapon, FighterFlight $flight, int|float $average, int|float $armour): int|float
    {
        $perHit = $average - $armour;
        if ($perHit <= 0) return 0.5;
        $structure = 0;
        foreach ($flight->systems as $craft) {
            if ($craft instanceof Fighter && !$craft->isDestroyed()) $structure = max($structure, $craft->getRemainingHealth());
        }
        if ($structure <= 0) return max(0.5, $perHit);
        if ($weapon->isLinked) $structure = $structure / max(1, (int)$weapon->shots);
        //what the hit does past the craft's structure, its damage spread evenly over [lo, hi] past it
        $half = max(0, ($weapon->maxDamage - $weapon->minDamage) / 2);
        $lo = $perHit - $half - $structure;
        $hi = $perHit + $half - $structure;
        if ($hi <= 0) $excess = 0;
        else if ($lo >= 0) $excess = ($lo + $hi) / 2;
        else $excess = $hi * $hi / (2 * ($hi - $lo));
        return max(0.5, $perHit - $excess);
    }

    /* N7 follow-up (2026-12-21): craftCapped for a hit priced roll by roll (chartPriced - a Standard hit or a pulse, by Weapon's own loop):
       each roll of the weapon's own shape (rollShape, moved by $shift) less the craft's armour, never under 0 and never more than the
       healthiest craft has left (a linked weapon's shot its share of it) - the dice's shape asked, so a bell near the cap (a Heavy Maser's
       4d10+4 at Starfuries) and a roll near the armour price as the engine's do (fireRulesHarness AG2, Y). At least 0.5, as every hit; null
       for a flight with no live craft (craftCapped's answer). */
    private function craftRolled(Weapon $weapon, FighterFlight $flight, $armour, $shift)
    {
        $structure = 0;
        foreach ($flight->systems as $craft) {
            if ($craft instanceof Fighter && !$craft->isDestroyed()) $structure = max($structure, $craft->getRemainingHealth());
        }
        if ($structure <= 0) return null;
        if ($weapon->isLinked) $structure = $structure / max(1, (int)$weapon->shots);
        $value = 0;
        foreach ($this->rollShape($weapon) as $roll) $value += $roll[1] * min(max(0, $roll[0] + $shift - $armour), $structure);
        return max(0.5, $value);
    }

    /* N7 (plan 10.10 NEXUS, 2026-12-21): the weapons whose hit puts a fighter OUT (a DisengagedFighter from their onDamagedSystem) - class
       => array(the chance at a superheavy craft, the damage the hit adds at a fighter before its armour: beforeDamagedSystem, its mean). The
       rest of the rule is one for all of them (dropout()): no effect under Advanced Armor (WeaponEM::isTargetEMResistant), an EM-hardened
       flight saves on a d6 of 1-2 (WeaponEM::resistsDropout). A subclass before its parent (the first instanceof answers). The Streib
       Medium Burst Beam adds 3d6 or 1d6 alike and drops a superheavy on a d6 of 1, the Heavy 5d6 and a d3 of 1; the Colonial Heavy
       Guided Missile drops a superheavy too (its roll is commented out); the Neutron Burst only tests a superheavy's criticals - none
       counted. */
    const DROPOUT = array(
        'MediumBurstBeam' => array(1 / 6, 7), 'HeavyBurstBeam' => array(1 / 3, 17.5), 'BurstBeam' => array(0, 0), 'BurstPulseCannon' => array(0, 0),
        'NexusLightBurstBeam' => array(0, 0), 'AncientBurstBeam' => array(0, 0), 'ShockCannon' => array(0, 0), 'AncientShockCannon' => array(0, 0),
        'CWIonCannon' => array(0, 0), 'CWHeavyIonCannon' => array(0, 0), 'StunBeam' => array(0, 0), 'EMWaveDisruptor' => array(0, 0),
        'ElectroPulseGun' => array(0, 0), 'NeutronBurst' => array(0, 0), 'EMMissile' => array(0, 0), 'LtGuidedMissileS' => array(0, 0),
        'MedGuidedMissileS' => array(0, 0), 'HvyGuidedMissileS' => array(1, 0),
    );

    //N7: array(the chance a hit of $weapon puts a craft of $flight out, the damage it adds at a fighter) - null for a weapon of no such rule
    private static function dropout(Weapon $weapon, FighterFlight $flight)
    {
        $rule = null;
        foreach (self::DROPOUT as $class => $entry) {
            if ($weapon instanceof $class) { $rule = $entry; break; }
        }
        if ($rule === null) return null;
        list($superheavy, $adds) = $rule;
        $chance = WeaponEM::isTargetEMResistant($flight) ? 0 : ($flight->superheavy ? $superheavy : 1);
        if ($chance > 0 && WeaponEM::isHardened($flight)) $chance *= 1 - WeaponEM::HARDENED_DROPOUT_SAVE / 6;
        if ($chance > 0 && $weapon instanceof ElectroPulseGun) {
            //its own d6, less 2 a Reduced Damage critical on it, must come up over 0
            $cut = 0;
            foreach ($weapon->criticals as $crit) if ($crit instanceof ReducedDamage) $cut += 2;
            $chance *= max(0, 6 - $cut) / 6;
        }
        return array($chance, $adds);
    }

    /* N7: what one hit of a dropout weapon takes off a flight - its damage as craftCapped prices it (with what beforeDamagedSystem adds, the
       armour paid once on the two), no more than the craft it lands on has left; and at the dropout chance, the rest of that craft - the
       craft lost, as its destruction would be. The craft hit: the healthiest (FighterFlight::getHitSystem, as craftCapped). At least 0.5,
       as every hit (fireRulesHarness AF5). */
    private static function craftOut(Weapon $weapon, FighterFlight $flight, $average, $armour, array $dropout)
    {
        list($chance, $adds) = $dropout;
        $craft = 0;
        foreach ($flight->systems as $fighter) {
            if ($fighter instanceof Fighter && !$fighter->isDestroyed()) $craft = max($craft, $fighter->getRemainingHealth());
        }
        if ($adds > 0) $hit = max(0, $average + $adds - $armour); //what it adds comes before the armour (the Burst Beams' half of it under Advanced Armor)
        else $hit = ($average > $armour) ? self::craftCapped($weapon, $flight, $average, $armour) : 0; //(craftCapped's 0.5 is a floor, not a hit)
        if ($craft > 0) $hit = min($craft, $hit);
        return max(0.5, $hit + $chance * max(0, $craft - $hit));
    }

    /* The armour $system puts up against $weapon, in the engine's order (Weapon::getSystemArmourComplete): the system's own armour, then the
       weapon's CLASS rules - asked of the weapon itself (Weapon::applyAdvancedArmor): Plasma ignores half of it (rounded in its favour) and
       Matter all of it, unless the system has Advanced Armor, whose own rules replace them (Matter treats it as 2 less, ballistics as 2 more,
       Flash doubles a hardened one...) - then the adaptive part, which no class rule touches. Until 2026-11-29 the bot took the armour whole,
       so every plasma and matter gun was under-priced. The Armor Reduced critical (2026-12-15 - the user: it "was still not covered by damage
       prediction"): a point off the system's own armour for each one in force on $turn, never below 0, before the class rules - as
       Weapon::getSystemArmourBase takes it (fireRulesHarness Z). N7 (plan 10.10 NEXUS, 2026-12-21): a weapon whose class sets armour ITS OWN
       way (ownArmourRule - a getSystemArmourBase / Complete / Adaptive of its own: the Masers double it, the Light Charge Cannon takes a point
       off, the Shock Cannon, Burst Beams and Rad Cannons ignore it, the molecular weapons cut it...) is asked the engine's own figure -
       Weapon::getSystemArmourComplete on a throwaway order of its mode (fireRulesHarness AF1); the chain below otherwise, as before. */
    private static function armourAgainst(Weapon $weapon, ShipSystem $system, ?BaseShip $target, BaseShip $shooter, ?int $turn, ?TacGamedata $gamedata = null): int|float
    {
        if ($gamedata !== null && self::ownArmourRule($weapon)) {
            $order = new FireOrder(-1, $weapon->ballistic ? 'ballistic' : 'normal', $shooter->id, $target->id, $weapon->id, -1, $turn, (int)$weapon->firingMode, 0, 0, 1, 0, 0,
                null, null, strtolower((string)$weapon->weaponClass));
            try {
                $armour = @$weapon->getSystemArmourComplete($target, $system, $gamedata, $order); //(@: the Charge Cannons read an unset variable against Advanced Armor - null, as the engine has it)
                return is_numeric($armour) ? max(0, $armour) : 0;
            } catch (Throwable $e) {
                //the chain below
            }
        }
        if (self::$classRules === null) {
            self::$classRules = Closure::bind(static function (Weapon $weapon, $system, $armour) { return $weapon->applyAdvancedArmor($system, $armour); }, null, Weapon::class);
        }
        $base = $system->getArmourBase($target, $shooter, $weapon->weaponClass) - $system->hasCritical('ArmorReduced', $turn);
        $armour = (self::$classRules)($weapon, $system, max(0, $base));
        return $armour + $system->getArmourAdaptive($target, $shooter, $weapon->weaponClass);
    }
    private static $classRules = null; //armourAgainst's way in to the protected Weapon::applyAdvancedArmor

    //N7: does $weapon's class set armour its own way (a getSystemArmourBase / Complete / Adaptive not Weapon's)? Remembered per class.
    private static function ownArmourRule(Weapon $weapon)
    {
        $class = get_class($weapon);
        if (!isset(self::$ownArmour[$class])) {
            self::$ownArmour[$class] = false;
            foreach (array('getSystemArmourBase', 'getSystemArmourComplete', 'getSystemArmourAdaptive') as $method) {
                if ((new ReflectionMethod($weapon, $method))->getDeclaringClass()->getName() !== 'Weapon') self::$ownArmour[$class] = true;
            }
        }
        return self::$ownArmour[$class];
    }
    private static $ownArmour = array(); //class => ownArmourRule

    //N7: does $weapon's class change a hit's damage its own way (a getDamageMod not Weapon's)? Remembered per class.
    private static function ownDamageRule(Weapon $weapon)
    {
        $class = get_class($weapon);
        if (!isset(self::$ownDamage[$class])) {
            self::$ownDamage[$class] = (new ReflectionMethod($weapon, 'getDamageMod'))->getDeclaringClass()->getName() !== 'Weapon';
        }
        return self::$ownDamage[$class];
    }
    private static $ownDamage = array(); //class => ownDamageRule

    /* N7 (plan 10.10 NEXUS, 2026-12-21): what a weapon's OWN damage rule (its class's getDamageMod - rangeDamagePenalty 0 on them) does to
       a hit $distance hexes off, on average: the Enhanced Plasmas' and Plasma Bolters' free hexes then so much a hex, the Charged Plasma
       Guns', the Heavy Plasma Charge's, an AoE's half against an Enormous unit. The rule itself is asked, once for every damage the mode can
       roll (alike), from a hex $distance from $target - so the nebula's doubling and an Expert Plasma Scientist's free hexes come with it.
       The mean of what it returns less the mean of what it was given; null when it cannot be asked (the old path then). Remembered for the
       view's life. Until N7 the bot priced the plasma rules as if every hex were free (fireRulesHarness AF3). */
    private function ownDamageShift(Weapon $weapon, $unit, $target, $distance)
    {
        $key = spl_object_id($weapon) . ':' . (int)$weapon->firingMode . ':' . (int)round($distance) . ':' . (int)$target->id . ':' . (int)$unit->id;
        if (array_key_exists($key, $this->ownShift)) return $this->ownShift[$key];
        $shift = null;
        try {
            $rule = new ReflectionMethod($weapon, 'getDamageMod');
            $rule->setAccessible(true);
            $at = $target->getHexPos();
            $from = new OffsetCoordinate($at->q + max(0, (int)round($distance)), $at->r); //along its row: that many hexes off
            $lo = (int)floor($weapon->minDamage);
            $hi = max($lo, (int)ceil($weapon->maxDamage));
            $step = max(1, (int)ceil(($hi - $lo) / 60));
            $given = 0;
            $got = 0;
            $n = 0;
            for ($d = $lo; $d <= $hi; $d += $step) {
                $given += $d;
                $got += (float)@$rule->invoke($weapon, $d, $unit, $target, $from, $this->gamedata);
                $n++;
            }
            if ($n > 0) $shift = ($got - $given) / $n;
        } catch (Throwable $e) {
            $shift = null;
        }
        return $this->ownShift[$key] = $shift;
    }
    private $ownShift = array(); //ownDamageShift's answers

    //Does $target carry a Shield-type defence (a Shield, an EM Shield, a fighter's shield...)? Remembered per unit for the view's life.
    private function shielded(?BaseShip $target): bool
    {
        $key = (int)$target->id;
        if (!isset($this->shieldedUnits[$key])) {
            $systems = $target->systems;
            if ($target instanceof FighterFlight) {
                $sample = $target->getSampleFighter();
                $systems = $sample ? $sample->systems : array();
            }
            $this->shieldedUnits[$key] = false;
            foreach ($systems as $system) {
                if ($system instanceof DefensiveSystem && $system->getDefensiveType() === 'Shield') {
                    $this->shieldedUnits[$key] = true;
                    break;
                }
            }
        }
        return $this->shieldedUnits[$key];
    }

    /* Pulses expected from one pulse shot that needs $chance percent (interception already off; over 100 it hits on any roll and still
       adds pulses) - the ENGINE's own count, averaged over every d100 roll that hits (Weapon::fire: rolled <= needed, then
       Pulse::rollPulses - a base die (getPulses: d5, or d3, d2, a fixed 1... by class and charge), plus one for each `grouping` the roll
       beats the need by (getExtraPulses), at most maxpulses). Plan 10.10 G1 (the user, 2026-11-27: "Fix everywhere"): until then this
       counted ONE base pulse and the extras - every pulse weapon priced at about half of what it does (a Heavy Pulse at 34%: 0.5 pulses
       against the engine's 1.16), and an accelerator's charge levels (the Molecular Pulsar's d3 then d5) much closer than they are.
       $pulses (stage T9, M8 - a Ballistic Torpedo volley): its own count, 1 a hit and one more a `grouping`, $pulses at most (the
       torpedo's getPulses is 1). Remembered per weapon state and need (pulseModel). */
    private function expectedPulses(Weapon $weapon, int|float|null $chance, ?int $pulses = null): int|float
    {
        if ($pulses !== null) return self::plainPulses($weapon, $chance, max(1, (int)$pulses));

        $need = max(0, (float)$chance);
        $hits = (int)min(100, floor($need));
        if ($hits < 1) return 0;
        $model = $this->pulseModel($weapon);
        if ($model === null) return self::plainPulses($weapon, min(100, $need), max(1, (int)$weapon->maxpulses)); //no count of its own to ask

        $key = $model['key'] . '|' . $need;
        if (!isset($this->pulseMeans[$key])) {
            $sum = 0;
            try {
                for ($rolled = 1; $rolled <= $hits; $rolled++) $sum += $model['count']($need, $rolled);
                $this->pulseMeans[$key] = $sum / 100;
            } catch (Throwable $e) {
                $this->pulseMeans[$key] = self::plainPulses($weapon, min(100, $need), max(1, (int)$weapon->maxpulses));
            }
        }
        return $this->pulseMeans[$key];
    }

    //1 pulse a hit, +1 for each `grouping` the roll beats the need by, $max at most - the count before G1, kept for a torpedo volley.
    private static function plainPulses(Weapon $weapon, int|float|null $chance, int $max): int|float
    {
        $chance = max(0, min(100, $chance));
        $grouping = (float)$weapon->grouping;
        if ($grouping <= 0) return $chance / 100 * max(1, min($max, (int)$weapon->defaultShots));

        $expected = 0;
        for ($n = 1; $n <= $max; $n++) {
            $needed = $chance - ($n - 1) * $grouping; //at least n pulses
            if ($needed <= 0) break;
            $expected += $needed / 100;
        }
        return $expected;
    }

    /* How $weapon counts its pulses in its present state (G1): array('key' => the state, 'count' => function (need, rolled) giving the
       mean count over its base die's faces), or null when it has no count to ask. The faces are the ENGINE's: getPulses asked with every
       die forced to its top face, then one lower at a time (Dice's $perDieBonus / $perDiePenalty - Weapon::getFinalDamage's Elite Crew and
       nebula, set and restored around one call, as here) until the die reads 0 - each equally likely; a sum of dice keeps its mean.
       A class that keeps the engine's composition (Pulse::rollPulses: base + getExtraPulses, at most maxpulses) is counted from its faces
       and its own getExtraPulses (the Molecular Pulsar's 1-turn shot adds none); one with a rollPulses of its own is asked it, die forced,
       face by face. A count drawn some other way (not on Dice) would not repeat: such a weapon keeps the plain count. */
    private function pulseModel(Weapon $weapon): ?array
    {
        $key = get_class($weapon) . ':' . spl_object_id($weapon) . ':' . (int)$weapon->firingMode . ':' . (int)$weapon->turnsloaded . ':'
            . (int)$weapon->maxpulses . ':' . $weapon->grouping . ':' . count($weapon->power);
        if (array_key_exists($key, $this->pulseModels)) return $this->pulseModels[$key];
        $this->pulseModels[$key] = null;
        if (!method_exists($weapon, 'rollPulses') || !method_exists($weapon, 'getPulses')) return null;

        $turn = $this->turn;
        $scope = get_class($weapon);
        $base = Closure::bind(function ($turn) { return $this->getPulses($turn); }, $weapon, $scope);
        $faces = self::forcedFaces(function () use ($base, $turn) { return $base($turn); });
        if ($faces === null || self::forcedFaces(function () use ($base, $turn) { return $base($turn); }) !== $faces) return null;

        $composed = (new ReflectionMethod($weapon, 'rollPulses'))->getDeclaringClass()->getName() === 'Pulse';
        if ($composed) {
            $extra = Closure::bind(function ($needed, $rolled) { return $this->getExtraPulses($needed, $rolled); }, $weapon, $scope);
            $max = (int)$weapon->maxpulses;
            $count = function ($needed, $rolled) use ($faces, $extra, $max) {
                $more = $extra($needed, $rolled);
                $sum = 0;
                foreach ($faces as $face) $sum += min($face + $more, $max);
                return $sum / count($faces);
            };
        } else {
            $count = function ($needed, $rolled) use ($weapon, $turn, $faces) {
                $sum = 0;
                for ($penalty = 0; $penalty < count($faces); $penalty++) {
                    $sum += self::withForcedDice($penalty, function () use ($weapon, $turn, $needed, $rolled) { return $weapon->rollPulses($turn, $needed, $rolled); });
                }
                return $sum / count($faces);
            };
        }
        return $this->pulseModels[$key] = array('key' => $key, 'count' => $count);
    }

    /* The values $roll gives with every die forced to its top face less 0, 1, 2... until a die reads 0 (the repeat after it): the faces
       of the die, top first (a roll with no die: its one value). Null when it throws or never settles. */
    private static function forcedFaces(callable $roll): ?array
    {
        $values = array();
        try {
            for ($penalty = 0; $penalty <= 40; $penalty++) {
                $value = self::withForcedDice($penalty, $roll);
                if ($penalty > 0 && $value == $values[$penalty - 1]) {
                    if (count($values) > 1) array_pop($values); //the value with the die at 0 is no face of it
                    return $values;
                }
                $values[] = $value;
            }
        } catch (Throwable $e) {
            return null;
        }
        return null;
    }

    //$roll() with every Dice::d die at its top face less $penalty (never under 0) - the statics restored, whatever happens.
    private static function withForcedDice(int $penalty, callable $roll): int|float|null
    {
        $kept = array(Dice::$perDieBonus, Dice::$perDiePenalty, Dice::$extraDie);
        Dice::$perDieBonus = 1000;
        Dice::$perDiePenalty = (int)$penalty;
        Dice::$extraDie = 0;
        try {
            return $roll();
        } finally {
            list(Dice::$perDieBonus, Dice::$perDiePenalty, Dice::$extraDie) = $kept;
        }
    return null; }

    //For the harnesses (G1): the pulses one shot of $weapon in its present state should land at $chance percent (expectedPulses).

    // ------------------------------------------------------------------ worth and danger

    /* What a unit is worth right now: its price, scaled by what is left of it. A flight's price is the lobby's (FleetPrice::unit,
       confirm.showShipBuy): floor(pointCost / 6) a craft it was bought with - its class pointCost is the price of SIX - unless a single
       superheavy (maxFlightSize 1), priced whole. Until 2026-12-12 every flight was worth its six-craft price: a 2-craft breaching pod flight
       240, not 80 - its danger 3x, so the boarding risk gate refused every boarding (game 7035) - and a 9-craft flight two thirds of its own. */
    public function value(?BaseShip $unit): int|float
    {
        $hull = (int)$unit->pointCost;
        if ($unit instanceof FighterFlight && (int)$unit->maxFlightSize !== 1) {
            $craft = 0;
            foreach ($unit->systems as $system) if ($system instanceof Fighter) $craft++;
            $hull = intdiv((int)round($unit->pointCost * 100), 600) * $craft;
        }
        $cost = max(1, $hull + (int)$unit->pointCostEnh);
        return $cost * max(0, min(100, (float)$unit->calculateCombatValue())) / 100;
    }

    /* The damage that would finish a unit. A flight: every surviving craft. A ship: what is left of its primary structure -
       the box whose loss destroys it - and, at a level with the skill 'sectionHealth' (stage T5f; the user's ruling on game
       4774), the structure of the section a hit goes through first. From $shooter's side when that is given (the sections
       its bearing hits, shared out by profile as the engine picks among them), else the mean of the outer sections. A
       destroyed section adds nothing: a hit there goes into the primary. Without the skill - Easy - the primary alone, which
       made a flight value its shots at a ship about twice too high and left guns unfired at a ship "dead on paper". */
    public function healthLeft(?BaseShip $unit, ?BaseShip $shooter = null): int|float
    {
        $left = 0;
        if ($unit instanceof FighterFlight) {
            foreach ($unit->systems as $fighter) {
                if ($fighter instanceof Fighter && !$fighter->isDestroyed()) $left += $fighter->getRemainingHealth();
            }
        } else {
            $primary = $unit->getStructureSystem(0);
            if ($primary) $left = $primary->getRemainingHealth();
            if ($this->skill('sectionHealth')) {
                $left += ($shooter === null) ? $this->outerStructure($unit) : $this->sectionStructureAt($unit, $unit->getBearingOnUnit($shooter));
            }
        }
        return max(1, $left);
    }

    //The mean of what is left of a ship's outer sections' structure, a destroyed one counting 0.
    private function outerStructure(?BaseShip $unit): int|float
    {
        $sum = 0;
        $count = 0;
        foreach ($unit->systems as $system) {
            if (!($system instanceof Structure) || (int)$system->location === 0) continue;
            $count++;
            if (!$system->isDestroyed()) $sum += $system->getRemainingHealth();
        }
        return ($count > 0) ? $sum / $count : 0;
    }

    /* The outer structure a hit from $bearing (degrees from the ship's facing) goes through: the entries of its hit table
       whose arc holds the bearing, shared out by profile (exposureAt's choice), each its section's structure left - 0 for a
       destroyed section, or for an entry the primary takes itself. */
    private function sectionStructureAt(?BaseShip $unit, int|float $bearing): int|float
    {
        $weights = 0;
        $total = 0;
        foreach ($unit->getLocations() as $loc) {
            if (!Mathlib::isInArc($bearing, $loc['min'], $loc['max'])) continue;
            $profile = max(1, (float)$loc['profile']);
            $weights += $profile;
            if ((int)$loc['loc'] === 0) continue;
            $structure = $unit->getStructureSystem($loc['loc']);
            if ($structure && !$structure->isDestroyed()) $total += $profile * $structure->getRemainingHealth();
        }
        return ($weights > 0) ? $total / $weights : $this->outerStructure($unit);
    }

    /* How dangerous an enemy is to this fleet where it stands: the most each of its plain guns
       could do to any one of the bot's units, by the same estimate - loaded or not, since this
       is about the coming turns. Only what the mask shows goes in. */
    public function threat(BaseShip $enemy): int|float
    {
        if (isset($this->threat[$enemy->id])) return $this->threat[$enemy->id];

        $mine = $this->myUnits();
        $total = 0;
        foreach ($this->mounts($enemy) as $mount) {
            $weapon = $mount['weapon'];
            if (!$this->plainGun($weapon, $mount['fighter'])) continue;

            $best = 0;
            foreach ($mine as $unit) {
                $best = max($best, $this->estimate($enemy, $weapon, $unit));
            }
            $total += $best;
        }

        return $this->threat[$enemy->id] = $total;
    }

    /* How much a hit from $shooter's side costs $unit, against an ordinary hit (stage T5 - the user's
       ruling of 2026-11-16: protect a damaged section moderately, a DESTROYED one far more). The
       section is picked as the engine picks it (doGetHitSectionBearing): the entries of the hit table
       whose arc holds the shooter's bearing, the live ones shared out by profile. A live section counts
       1 + MOVE_SECTION_DAMAGED x the share of its structure already lost. When every section facing
       the shooter is gone the hit goes into the primary structure (getHitSection answers 0), and counts
       MOVE_SECTION_DESTROYED. A hull with no section there (its primary takes such hits by design), and
       a flight, count 1. Positions and facings are the units' current ones. */
    public function exposure(BaseShip $unit, BaseShip $shooter): int|float
    {
        if ($unit instanceof FighterFlight) return 1.0;
        return $this->exposureAt($unit, $unit->getBearingOnUnit($shooter));
    }

    /* For an enemy that has yet to move this turn (user, 2026-11-19: an enemy moving after the ship is MORE dangerous - it
       can "line up better shots / hit a damaged section"). The section it meets leans from the one facing it now towards
       the ship's worst, by how much of the gap its speed can close: fully when it is within its own speed. */
    public function exposureUnmoved(BaseShip $unit, BaseShip $shooter): int|float
    {
        if ($unit instanceof FighterFlight) return 1.0;
        $now = $this->exposure($unit, $shooter);
        $last = $shooter->getLastMovement();
        $speed = $last ? max(0, (int)$last->speed) : 0;
        $distance = $unit->getHexPos()->distanceTo($shooter->getHexPos());
        $reach = ($distance <= 0) ? 1.0 : min(1.0, $speed / $distance);
        return $now + $reach * max(0, $this->worstExposure($unit) - $now);
    }

    //The worst exposure any bearing gives the unit (sampled every 15 degrees - each section, each line between two). Its damage, not its facing, decides it.
    public function worstExposure(BaseShip $unit): int|float
    {
        if ($unit instanceof FighterFlight) return 1.0;
        $key = (int)$unit->id;
        if (!isset($this->worst[$key])) {
            $worst = 1.0;
            for ($bearing = 0; $bearing < 360; $bearing += 15) $worst = max($worst, $this->exposureAt($unit, $bearing));
            $this->worst[$key] = $worst;
        }
        return $this->worst[$key];
    }

    //exposure(), for a hit from $bearing - degrees relative to the unit's facing (a drifting field's, say: Hazards).
    public function exposureAt(BaseShip $unit, int|float $bearing): int|float
    {
        if ($unit instanceof FighterFlight) return 1.0;

        $weights = 0;
        $total = 0;
        $dead = false;
        foreach ($unit->getLocations() as $loc) {
            if (!Mathlib::isInArc($bearing, $loc['min'], $loc['max'])) continue;
            $structure = $unit->getStructureSystem($loc['loc']);
            if (!$structure) continue;
            $left = $structure->getRemainingHealth();
            if ($left <= 0) {
                $dead = true;
                continue;
            }
            $profile = max(1, (float)$loc['profile']);
            $lost = 1 - $left / max(1, (int)$structure->maxhealth);
            $weights += $profile;
            $total += $profile * (1 + AIConfig::MOVE_SECTION_DAMAGED * max(0, $lost));
        }

        if ($weights > 0) return $total / $weights;
        return $dead ? AIConfig::MOVE_SECTION_DESTROYED : 1.0;
    }

    //Is the line between two units clear of terrain and Enormous units (the page's test in shot())?
    public function clearLine(BaseShip $from, BaseShip $to): bool
    {
        if (count($this->blocked) == 0) return true;
        return !Mathlib::isLoSBlocked($from->getHexPos(), $to->getHexPos(), $this->blocked);
    }

    /* Will this ballistic weapon of $unit be one the bot launches NEXT turn (stage T5)? The P4 tests
       BallisticDecider's view applies (weaponBlock in ballistic mode), with "loaded" asked of next
       turn: a launcher still loading counts once a turn more completes it, and one that has launched
       this turn only if it reloads in a turn. */
    public function launcherNextTurn(BaseShip $unit, Weapon $weapon): bool
    {
        if (!$weapon->ballistic) return false;
        $was = $this->ballistics;
        $this->ballistics = true;
        try {
            $why = $this->weaponBlock($unit, $weapon, null);
        } finally {
            $this->ballistics = $was;
        }
        if ($why === null) return true;
        if ($why === 'not loaded') return (int)$weapon->getLoadingTime() <= (int)$weapon->turnsloaded + 1;
        if ($why === 'already has an order this turn') return (int)$weapon->getLoadingTime() <= 1;
        return false;
    }

    /* What a ballistic weapon of $shooter should do to $target if launched NEXT turn from where
       $shooter now stands (stage T5: "launchers to bear for next turn's launch", the user's note on
       game 4701). A launch is made in Initial Orders from the hex the last Movement phase ended in,
       so the tentative order is dated next turn - Weapon::getFiringHex then takes this turn's last
       row as the launch hex. Arc and launch range are the page's tests as shot() makes them (a unit
       in the same hex whatever the arc, a stealth flight not beyond 5 hexes); the hit formula is the
       engine's, with this turn's EW standing in for next turn's. The weapon is asked in its current
       mode. 0 when it could not be launched at $target from there. */
    public function launchEstimate(BaseShip $shooter, Weapon $weapon, BaseShip $target): int|float
    {
        if (!$weapon->ballistic) return 0;
        //stage T9 (M8): a torpedo launcher holds one more next turn if it does not launch now, up to its normal load
        $held = self::isTorpedo($weapon) ? min((int)$weapon->getNormalLoad(), $this->torpedoes($weapon) + 1) : 0;
        return $this->launchValue($shooter, $weapon, $target, $this->turn + 1, $held, false);
    }

    /* launchEstimate()'s and torpedoEstimate()'s pricing: a launch of $weapon at $target dated $turn (Weapon::getFiringHex then takes the
       last row of the turn before it as the launch hex), the arc as the shooter stands, the hit formula with the EW on the board. A torpedo
       launcher holding $held is priced as the volley the bot would send (torpedoCap). $los: ask the page's line-of-sight test too (the
       launch-now estimate does; the next-turn one never did). */
    private function launchValue(BaseShip $shooter, Weapon $weapon, BaseShip $target, ?int $turn, int $held, bool $los): int|float
    {
        if (TacGamedata::$officersPresent && $weapon->damageType === 'Piercing') return 0;

        $count = self::isTorpedo($weapon) ? $this->torpedoCap($target, $held) : 1;
        if ($count < 1) return 0;
        $pulses = self::isTorpedo($weapon) ? (($target instanceof FighterFlight) ? 1 : $count) : null;

        $fc = $weapon->fireControl;
        $index = ($target instanceof FighterFlight) ? 0 : (($target->shipSizeClass < 2) ? 1 : 2);
        if (!isset($fc[$index])) return 0;

        /* A launch NOW is from where the ship began the turn (getFiringHex: the last row of the turn before) - EWDecider prices its split
           with the bot's ships stood a turn straight on, which a launch in Initial Orders never sees. Next turn's is from where it stands. */
        $from = $shooter->getHexPos();
        $heading = null;
        if ((int)$turn === $this->turn) {
            $row = $shooter->getLastTurnMovement($turn);
            if ($row && $row->position) $from = new OffsetCoordinate($row->position);
            $heading = round(Mathlib::getCompassHeadingOfPoint(Mathlib::hexCoToPixel($from), Mathlib::hexCoToPixel($target->getHexPos())));
        }
        $distance = $from->distanceTo($target->getHexPos());
        if ($distance > 0 && !($heading !== null ? $this->inArcAt($shooter, $weapon, $heading) : $this->onArc($shooter, $weapon, $target))) return 0;
        if (!$this->inRange($shooter, $weapon, $target, $distance)) return 0;
        if ($target instanceof FighterFlight && $distance > 5 && $target->getSystemByName('Stealth')) return 0;
        if ($los && !$weapon->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $target->getHexPos(), $this->blocked)) return 0;

        $order = new FireOrder(-1, 'ballistic', $shooter->id, $target->id, $weapon->id, -1, $turn, $weapon->firingMode, 0, 0, $weapon->defaultShots, 0, 0, null, null, null);
        try {
            $answers = $this->hitBase($weapon, $shooter, $target, $order);
        } catch (Throwable $e) {
            return 0;
        }

        $total = 0;
        foreach ($answers as $answer) {
            $chance = max(0, min(100, $answer['needed']));
            if ($chance > 0) $total += $answer['weight'] * $this->expected($weapon, $shooter, $target, $chance, $answer['loc'], $distance, $answer['needed'], $pulses);
        }
        //a torpedo volley at a flight: an order and a roll each (isTorpedo)
        if ($pulses === 1) $total *= $count;
        return $total;
    }

    //A direct-fire gun that does damage of its own and still exists - anybody's, loaded or not.
    public function plainGun(Weapon $weapon, ?ShipSystem $fighter = null): bool
    {
        if ($weapon->isDestroyed() || ($fighter !== null && $fighter->isDestroyed())) return false;
        //(W8: an Antimatter Shredder is one in its hex mode too - estimate() prices the attacks it makes on a unit within its reach)
        if ($weapon->ballistic || ($weapon->hextarget && !($weapon instanceof AntimatterShredder)) || $weapon->isRammingAttack || $weapon instanceof JumpEngine) return false;
        if ($weapon->maxDamage <= 0 || $weapon->weaponClass === 'Support') return false;
        return true;
    }

    /* A cheap two-way estimate with no order behind it: range, the real hit formula in the weapon's
       current mode, and - unless $needArc is false - the weapon's arc as the units stand. Without
       the arc it answers "what could this gun do to that unit once both have moved", which is the
       question Initial Orders asks (EWDecider): a facing changes in Movement, a distance much less.
       W3: a COMBINING weapon (COMBINING - the skill 'combine' not 'none') answers per mount-turn over its modes instead (combineRate). */
    public function estimate(BaseShip $shooter, Weapon $weapon, ?BaseShip $target, bool $needArc = true): int|float
    {
        if (self::combines($weapon) !== null && $this->skill('combine') !== 'none') return $this->combineRate($shooter, $weapon, $target, $needArc);
        return $this->plainEstimate($shooter, $weapon, $target, $needArc);
    }

    //estimate() in the weapon's current mode, whatever the weapon.
    private function plainEstimate(BaseShip $shooter, Weapon $weapon, ?BaseShip $target, bool $needArc): int|float
    {
        $found = $this->hitAnswers($shooter, $weapon, $target, $needArc);
        return ($found === null) ? 0 : $this->answersValue($shooter, $weapon, $target, $found);
    }

    //What hitAnswers' answers (array(answers, distance)) say the weapon's shot should do: each entry of the hit table by its weight.
    private function answersValue(BaseShip $shooter, Weapon $weapon, ?BaseShip $target, array $found): int|float
    {
        list($answers, $distance) = $found;

        $total = 0;
        foreach ($answers as $answer) {
            $chance = max(0, min(100, $answer['needed']));
            if ($chance > 0) $total += $answer['weight'] * $this->expected($weapon, $shooter, $target, $chance, $answer['loc'], $distance, $answer['needed']);
        }
        //W8: a Shredder's hex mode makes several attacks on the unit, each priced as above (shredderAttacks)
        return self::shredding($weapon) ? $total * self::shredderAttacks($target) : $total;
    }

    /* The chance to hit $target with $weapon from where $shooter stands now - the hit table's entries weighed as estimate() weighs
       them; 0 where estimate() finds no shot at all. Stage T6g: a flight that must fire this turn (FlightDecider) needs a place
       where a gun of it reaches FireDecider's floor, which an expected damage above 0 does not say. (shot() cannot answer this:
       it is cached by unit, gun and target, not by where the unit stands.) */
    public function chanceOf(BaseShip $shooter, Weapon $weapon, BaseShip $target, bool $needArc = true): int|float
    {
        $found = $this->hitAnswers($shooter, $weapon, $target, $needArc);
        if ($found === null) return 0;
        $chance = 0;
        $weights = 0;
        foreach ($found[0] as $answer) {
            $chance += $answer['weight'] * max(0, min(100, $answer['needed']));
            $weights += $answer['weight'];
        }
        return ($weights > 0) ? $chance / $weights : 0;
    }

    /* estimate(), shared out over the sections of $target its hits should land on (the hit table's entries, weighted as estimate()
       weighs them): section location => expected damage. Empty where estimate() finds no shot. G1: what a doomed section has coming
       (FireDecider::lastShots). */
    public function sectionEstimate(BaseShip $shooter, Weapon $weapon, BaseShip $target, bool $needArc = true): array
    {
        $found = $this->hitAnswers($shooter, $weapon, $target, $needArc);
        if ($found === null) return array();
        list($answers, $distance) = $found;

        $byLocation = array();
        $attacks = self::shredding($weapon) ? self::shredderAttacks($target) : 1; //W8: a Shredder's attacks on the unit
        foreach ($answers as $answer) {
            $chance = max(0, min(100, $answer['needed']));
            if ($chance <= 0) continue;
            $loc = (int)$answer['loc'];
            $byLocation[$loc] = (isset($byLocation[$loc]) ? $byLocation[$loc] : 0)
                + $attacks * $answer['weight'] * $this->expected($weapon, $shooter, $target, $chance, $answer['loc'], $distance, $answer['needed']);
        }
        return $byLocation;
    }

    // ------------------------------------------------------------------ G1: accelerators

    /* Plan 10.10 G1 (the user's general item, 2026-11-26; built 2026-11-27) - an ACCELERATOR: a direct-fire weapon that goes on
       CHARGING after it can first fire - its normal load (getNormalLoad: the most turnsloaded climbs to, Weapon::calculateLoading)
       above the least loading time of its modes - and whose shot grows with the charge: the Plasma, Particle, Pulse and Laser
       Accelerators, the Molecular Pulsar, the Light Particle Accelerator (a charged MODE), the EA custom phased beams. One whose shot
       does not grow (the Matter Bolt's normal load is a defensive-fire switch) is found by its flat charge ladder (chargeValue) and
       fires as before. */
    public static function accelerator(Weapon $weapon): bool
    {
        if ($weapon->ballistic) return false;
        return (int)$weapon->getNormalLoad() > self::leastLoad($weapon);
    }

    //The fewest turns any of $weapon's modes needs to fire (its loading time; a mode's own in loadingtimeArray), at least 1.
    public static function leastLoad(Weapon $weapon): int
    {
        $least = (int)$weapon->getLoadingTime();
        foreach ($weapon->loadingtimeArray as $mode => $time) {
            if (isset($weapon->firingModes[$mode])) $least = min($least, (int)$time);
        }
        return max(1, $least);
    }

    /* $weapon as it would stand at $charge (turnsloaded) - on a COPY: the charge put in as the loader puts a saved loading in
       (setSystemData: setLoading, then whatever the class reads from it - the Molecular Pulsar's and the Pulse Accelerator's
       maxpulses), then setSystemDataWindow, as prepareForPlayer's beforeTurn sweep runs it (the damage arrays by charge, a
       Reduced Damage critical's cut, a pulse weapon's defaultShots), and the live weapon's mode. The live weapon is never touched
       (PowerDecider::boostedState's lesson: setSystemDataWindow rebuilds the damage arrays and resets the mode). Remembered for the
       view's life. A class that reads its charge in setSystemData starts from its own defaults for what it sets there (maxpulses, rof),
       as the loader's fresh object does: the Pulse Accelerator's sets nothing at charge 2 (`maxpulses == 3`, a comparison), so the
       engine fires it with the class's 4 - not with whatever a copy of a weapon at another charge held. */
    public function charged(Weapon $weapon, int $charge): ShipSystem
    {
        $key = spl_object_id($weapon) . ':' . (int)$charge;
        if (!isset($this->charged[$key])) {
            $copy = clone $weapon;
            if ((new ReflectionMethod($copy, 'setSystemData'))->getDeclaringClass()->getName() !== 'Weapon') {
                $defaults = (new ReflectionClass($copy))->getDefaultProperties();
                foreach (array('maxpulses', 'rof') as $name) {
                    if (isset($defaults[$name])) $copy->$name = $defaults[$name];
                }
            }
            $loading = new WeaponLoading((int)$charge, (int)$weapon->overloadshots, 0, (int)$weapon->overloadturns, (int)$weapon->loadingtime, (int)$weapon->firingMode);
            $copy->setSystemData('{' . $loading->toJSON() . '}', null);
            $copy->setSystemDataWindow($this->turn);
            if ((int)$copy->firingMode !== (int)$weapon->firingMode) $copy->changeFiringMode((int)$weapon->firingMode);
            $this->charged[$key] = $copy;
        }
        return $this->charged[$key];
    }

    /* What $weapon of $unit should do to $target fired at $charge, where both stand now (estimate() - armour off every hit, a
       plasma's range damage, the engine's pulse count): the best of the modes the bot fires (modes()) that are loaded at that charge
       (the Light Particle Accelerator's Charged mode needs two turns). 0 when none has a shot. Inside ahead() / atFireTime() it
       prices that board. */
    public function chargeValue(BaseShip $unit, Weapon $weapon, BaseShip $target, int $charge, bool $needArc = false): int|float
    {
        $copy = $this->charged($weapon, $charge);
        $kept = (int)$copy->firingMode;
        $best = 0;
        try {
            foreach ($this->modes($weapon) as $mode) {
                if ((int)$copy->firingMode !== (int)$mode) $copy->changeFiringMode((int)$mode);
                if (!$this->loaded($copy)) continue;
                $best = max($best, $this->estimate($unit, $copy, $target, $needArc));
            }
        } finally {
            if ((int)$copy->firingMode !== $kept) $copy->changeFiringMode($kept);
        }
        return $best;
    }

    /* The shot $weapon of $unit would have at $target fired at $charge, where both stand now - shot()'s answer for the copy at that
       charge (charged()), in the mode of the bot's that does most (the page's tests, the real formula), or null. Not remembered with
       shot()'s: the copy carries the live weapon's id. The copy is left in the shot's mode. G1: what the target's interceptors would
       leave of each charge (FireDecider::holdCharge, InterceptModel - interception takes a pulse weapon's extra pulses first). */
    public function chargeShot(BaseShip $unit, Weapon $weapon, BaseShip $target, int $charge): ?array
    {
        $copy = $this->charged($weapon, $charge);
        $best = null;
        foreach ($this->modes($weapon) as $mode) {
            $shot = $this->work($unit, $copy, $target, (int)$mode);
            if ($shot !== null && ($best === null || $shot['damage'] > $best['damage'])) $best = $shot;
        }
        if ($best !== null && (int)$copy->firingMode !== (int)$best['mode']) $copy->changeFiringMode((int)$best['mode']);
        return $best;
    }

    // ------------------------------------------------------------------ W11: boosts

    /* W11 - the boost levels $system carries on $turn (shipManager.power.getBoost: its type-2 rows of the turn, summed). */
    public static function boostLevel(ShipSystem $system, int|float|null $turn): int
    {
        $levels = 0;
        foreach ($system->power as $power) {
            if ((int)$power->turn === (int)$turn && (int)$power->type === 2) $levels += (int)$power->amount;
        }
        return $levels;
    }

    /* W11 - how many shots a Repeater (Particle Repeater, Repeater Gun) fires at $target this turn, when boosted past one - as its own
       fire() sets them: 1 + its boost, and the Particle Repeater's extra shots only with an OEW lock of the shooter's on the target
       ("providing you have a OEW lock"). Null for every other weapon, and for a Repeater firing its one plain shot. */
    public static function chainShots(Weapon $weapon, BaseShip $unit, ?BaseShip $target, ?int $turn)
    {
        if (!($weapon instanceof ParticleRepeater) && !($weapon instanceof RepeaterGun)) return null;
        $shots = 1 + self::boostLevel($weapon, $turn);
        if ($shots > 1 && $weapon instanceof ParticleRepeater && $unit instanceof BaseShip && $unit->getOEW($target, $turn) < 1) $shots = 1;
        return ($shots > 1) ? $shots : null;
    }

    /* W11 - $weapon as it would stand BOOSTED $levels this turn, on a COPY (the live weapon is never touched - PowerDecider::boostedState's
       lesson): its type-2 rows of the turn replaced by one of $levels, then setSystemDataWindow, as prepareForPlayer's beforeTurn sweep
       runs it (the Gravitic Bolt's damage, the Graviton Pulsar's pulses, the Gravitic Cutter's dice and rake, the Fusion Agitator's dice,
       the EM-Wave Disruptor's guns, the Spark Field's radius and damage), and the live weapon's mode. Remembered for the view's life. A
       Repeater's extra shots are read from the copy's rows (chainShots). */
    public function boosted(Weapon $weapon, int $levels): ShipSystem
    {
        $key = spl_object_id($weapon) . ':boost:' . (int)$levels;
        if (!isset($this->charged[$key])) {
            $copy = clone $weapon;
            self::setBoostRow($copy, (int)$this->turn, (int)$levels);
            $copy->setSystemDataWindow($this->turn);
            if ((int)$copy->firingMode !== (int)$weapon->firingMode) $copy->changeFiringMode((int)$weapon->firingMode);
            $this->charged[$key] = $copy;
        }
        return $this->charged[$key];
    }

    /* W11 - $system's type-2 rows of $turn replaced by ONE of $levels (none at 0): the shape the page posts (power.setBoost keeps one
       row a system and counts its amount). Returns the new row, or null. */
    public static function setBoostRow(ShipSystem $system, int $turn, int $levels): ?PowerManagementEntry
    {
        $rows = array();
        foreach ($system->power as $power) {
            if (!((int)$power->turn === (int)$turn && (int)$power->type === 2)) $rows[] = $power;
        }
        $row = null;
        if ($levels > 0) {
            $unit = method_exists($system, 'getUnit') ? $system->getUnit() : null;
            $row = new PowerManagementEntry(-1, $unit ? $unit->id : 0, $system->id, 2, $turn, (int)$levels);
            $rows[] = $row;
        }
        $system->power = $rows;
        return $row;
    }

    // ------------------------------------------------------------------ W2: sustained fire

    /* Plan 10.10 W2 (2026-11-27) - SUSTAINED FIRE. A weapon that is always sustained (alwaysoverloading) fires a SEQUENCE: a first shot,
       then - the next turn, at the same unit and in its first mode - a second (overloadshots counts them down: 2, then 1). If the first
       hit, the second hits by itself (the class's calculateHitBase: a need of 100, and it cannot be intercepted) and goes through the
       armour the first pierced (one 'systeminfo' note a point - ShipSystem::assignDamageReturnOverkill) and the shields it met
       (shieldInteractionDamage). The weapon reloads after the sequence (Weapon::calculateLoadingFromLastTurn); a second shot not taken
       frees it a turn sooner. THE PAGE'S RULE (weaponManager.calculateHitChange): while a weapon that is overloading holds last turn's
       target (sustainedTarget - target id => 1 hit / 0 missed, from the note its first shot left), every other unit and every mode but 1
       is priced at 0, and no order is made (sustainRefuses). The bot fires the classes of SUSTAINED - the Drazi Particle Cutter, the
       Brakiri Gravitic Lance (its Lance mode; the Beams do not sustain); any other always-sustained weapon (custom factions) stays left
       alone (weaponBlock). The user's rulings (2026-11-27): a FIRST shot is valued with the follow-up it should bring ("Count follow-up"
       - startsSequence, followUp; FireDecider::modeRank) and a follow-up after a MISS is fired by the weapon's usual floor ("Usual floor"
       - FireDecider::holdSlow). */
    const SUSTAINED = array('ParticleCutter', 'GraviticLance');

    //Does the bot fire $weapon as a sustained weapon (SUSTAINED, by class)?
    public static function sustained(Weapon $weapon): bool
    {
        if (!$weapon->alwaysoverloading) return false;
        foreach (self::SUSTAINED as $class) {
            if ($weapon instanceof $class) return true;
        }
        return false;
    }

    /* The unit a weapon's sustained sequence holds it to this turn, as the page has it: target id => 1 (last turn's shot hit) or 0 (it
       missed); empty when the weapon is in no sequence. The page asks it of any weapon that is overloading (shipManager.power.isOverloading:
       always sustained, or a player's overload - and not switched off). Anybody's weapon: the page shows it ("Current Target").
       Remembered per weapon for the view. */
    public function sustainedTargets(Weapon $weapon): array
    {
        if (!$weapon->alwaysoverloading && !$weapon->overloadable) return array();
        $key = spl_object_id($weapon) . ':' . $weapon->id;
        if (!isset($this->sustains[$key])) {
            $kept = array();
            if (($weapon->alwaysoverloading || $weapon->isOverloadingOnTurn($this->turn)) && !$weapon->isOfflineOnTurn($this->turn)) {
                $sent = $this->flag($weapon, 'sustainedTarget'); //private on the classes: their payload carries it (stripForJson)
                if (is_array($sent) || is_object($sent)) {
                    foreach ((array)$sent as $id => $hit) $kept[(int)$id] = (int)$hit;
                }
            }
            $this->sustains[$key] = $kept;
        }
        return $this->sustains[$key];
    }

    //Does the page price $weapon at $target in $mode at 0 for its sustained sequence (sustainedTargets): another unit, or another mode?
    public function sustainRefuses(Weapon $weapon, ?BaseShip $target, int|string|null $mode): bool
    {
        $kept = $this->sustainedTargets($weapon);
        if (count($kept) == 0) return false;
        return (int)$mode !== 1 || !array_key_exists((int)$target->id, $kept);
    }

    /* Does $weapon's shot at $target hit by itself - the second shot of a sequence whose first hit it (the class's calculateHitBase)?
       Only a SUSTAINED class's: hitBase knows how that one picks its section. Public for FireDecider::interceptableIncoming - such a
       shot is no order for an interceptor to cover. */
    public function sustainedHit(Weapon $weapon, ?BaseShip $target): bool
    {
        if (!self::sustained($weapon)) return false;
        $kept = $this->sustainedTargets($weapon);
        return isset($kept[(int)$target->id]) && $kept[(int)$target->id] >= 1;
    }

    /* Would a shot of $weapon in $mode START a sequence - one with a follow-up next turn? A SUSTAINED class, in no sequence now, its first
       mode (only a mode-1 shot sustains: calculateLoadingFromLastTurn) and a second shot to come: overloadshots 2 or more (the first
       shot's note naming its target is written only then - generateIndividualNotes) with the weapon loaded by its overload (loadingtime
       <= overloadturns - the engine's own sustained test). */
    public function startsSequence(Weapon $weapon, int $mode): bool
    {
        if (!self::sustained($weapon) || (int)$mode !== 1 || count($this->sustainedTargets($weapon)) > 0) return false;
        return (int)$weapon->overloadshots >= 2 && $weapon->loadingtime <= $weapon->overloadturns;
    }

    /* What the follow-up of a FIRST sustained shot should do next turn (the user, 2026-11-27: "Count follow-up"). $shot: price()'s answer
       for the first, $distance where both stand now. AIConfig::FIRE_SUSTAIN_CONFIDENCE (the target still in arc and range, the weapon
       still whole) x, for each gun and shot: the first's chance p of a hit, then a second that hits by itself and meets no armour on the
       structure the first pierced and no shield (damagePerHit's $follow), plus 1 - p of a miss, then the same shot again (its chance,
       its hit). The first shot's interception is FireDecider's to take off (it scales this as it scales the shot). */
    private function followUp(Weapon $weapon, BaseShip $unit, ?BaseShip $target, array $shot, int|float $distance): int|float
    {
        $p = max(0, min(100, (int)$shot['chance'])) / 100;
        $auto = $this->damagePerHit($weapon, $unit, $target, $shot['hitLoc'], $distance, null, true);
        $count = max(1, (int)$weapon->guns) * max(1, (int)$weapon->defaultShots);
        return AIConfig::FIRE_SUSTAIN_CONFIDENCE * $count * ($p * $auto + (1 - $p) * $p * $shot['perHit']);
    }

    /* The points of $system's armour a sustained shot of $weapon goes through THIS turn: one 'systeminfo' note a point, from the weapon's
       shot last turn (getsustainedSystemsHit - system ids, the target's: a sustained shot goes only at that target), counted when the
       engine counts them - the weapon overloading and loaded by it (assignDamageReturnOverkill). */
    private function piercedBefore(Weapon $weapon, ShipSystem $system): int
    {
        if (!$weapon->alwaysoverloading && !$weapon->overloadable) return 0;
        if (!$weapon->isOverloadingOnTurn($this->turn) || $weapon->loadingtime > $weapon->overloadturns) return 0;
        $hit = $weapon->getsustainedSystemsHit();
        if (!is_array($hit)) return 0;
        $points = 0;
        foreach ($hit as $id) {
            if ((int)$id === (int)$system->id) $points++;
        }
        return $points;
    }

    // ------------------------------------------------------------------ W3: combining weapons

    /* PLAN 10.10 W3 - COMBINING WEAPONS (built 2026-11-28; the user's rulings that day - AIConfig skill 'combine'). Several mounts of one
       class fire as ONE shot whose mode is how many combine ("Single", "2combined", ...). A player gives every mount its own order, all
       at one unit in the same mode N; at resolution the first such order the server reaches (Firing::prepareFiring: units as the game
       lists them, a unit's orders system by system - getAllFireOrders) takes the next N-1 that match as TECHNICAL orders (no shot, no
       chance, never intercepted) and fires the combined shot; orders too few to fill a group are fired SINGLY (their mode set back to 1).
       The page prices each order as a plain shot of its mode - its classes are plain Weapons - and so does shot() now (engineHitBase: the
       class's override is the combining, asked only of groupShot); until W3 the bot priced every combined mode as the lone order the
       server would fire singly - the fire pair's 567 (Surge Cannon) + 61 (Particle Concentrator) differences. Per class (instanceof):
         'reach'     'ship' - the mounts of ONE unit (the Ipsha Surge Cannon); 'near' - mounts of units within 1 hex of each other that hit
                     the same side of the target too (the Gaim Particle Concentrator: the closest ship's order fires, the hit chances
                     averaged - ParticleConcentrator::calculateHitBase);
         'cooldown'  every mount of a combined shot of N goes offline for the N-1 turns after it (the Surge Cannon's ForcedOfflineForTurns).
       "Per cannon-turn" (the user's ruling): a combined shot is worth its damage over the mount-turns it ties up - combineCost(). */
    const COMBINING = array(
        'SurgeCannon' => array('reach' => 'ship', 'cooldown' => true),
        'ParticleConcentrator' => array('reach' => 'near', 'cooldown' => false)
    );

    //$weapon's COMBINING rule, or null (remembered by class: every estimate asks it).
    private static $rules = array();
    public static function combines(Weapon $weapon): ?array
    {
        $class = get_class($weapon);
        if (!array_key_exists($class, self::$rules)) {
            self::$rules[$class] = null;
            foreach (self::COMBINING as $combining => $rule) {
                if ($weapon instanceof $combining) { self::$rules[$class] = $rule; break; }
            }
        }
        return self::$rules[$class];
    }

    //How many mounts a shot of $weapon in $mode combines: its mode, for a combining weapon; 1 for any other.
    public static function combinedIn(Weapon $weapon, int $mode): int
    {
        return (self::combines($weapon) !== null) ? max(1, (int)$mode) : 1;
    }

    //The turns a shot of $n combined mounts of $weapon's class ties each of them up: its loading time - or, with a cooldown, this turn and the n - 1 after.
    public static function turnsTied(Weapon $weapon, ?int $n): int
    {
        $rule = self::combines($weapon);
        $load = max(1, (int)$weapon->getLoadingTime());
        return ($rule !== null && $rule['cooldown']) ? max($load, (int)$n) : $load;
    }

    /* "PER CANNON-TURN" (the user, 2026-11-28): what a shot of $n combined mounts costs, in single shots of one mount - its mount-turns
       ($n mounts for turnsTied) over a single shot's. A Surge Cannon's 3-combined shot ties 3 cannons for 3 turns: 9 single shots' worth;
       a Particle Concentrator's 3 for the 2 turns any of its shots takes: 3. The user's tabletop pattern - "4-5 Surge Cannons combined at
       long range, then 2-4 at medium, and 1-3 at short range" - is what this gives with the range penalties of the modes (2, 1, 0.5,
       0.33, 0.25 a hex). */
    public static function combineCost(Weapon $weapon, ?int $n): int|float
    {
        $n = max(1, (int)$n);
        return $n * self::turnsTied($weapon, $n) / self::turnsTied($weapon, 1);
    }

    //The most of $weapon's class $unit could combine: its mounts of the class not destroyed, as many as the weapon has modes; 1 at 'none'.
    public function combineMax(BaseShip $unit, Weapon $weapon): int
    {
        if (self::combines($weapon) === null || $this->skill('combine') === 'none') return 1;
        $key = (int)$unit->id . ':' . get_class($weapon);
        if (!isset($this->combineCounts[$key])) {
            $count = 0;
            foreach ($this->mounts($unit) as $mount) {
                if (get_class($mount['weapon']) === get_class($weapon) && !$mount['weapon']->isDestroyed()) $count++;
            }
            $this->combineCounts[$key] = $count;
        }
        return max(1, min(count($weapon->firingModes), $this->combineCounts[$key]));
    }

    /* estimate() for a combining weapon (W3 - "Teach movement too", the user, 2026-11-28): what one of its mounts can do to $target a turn,
       for every decider that weighs fire before it is ordered (movement, EW, the threat measure, power): the best of its modes up to what
       its unit can combine (combineMax), each mode's shot - priced as the page prices it, a combined shot from this mount - over its
       combineCost. So an enemy far off is worth what combined shots do, a close one what single shots do; one of the class's units across
       a hex (Hard, the Concentrator) is not counted here - it is the Fire phase's chance meeting. The weapon's mode is left as it was.
       DECISION TIME (measured 2026-11-28, an Ipsha mirror, 10 a side: every mode priced made Initial Orders 0.65 -> 9.7 s, Movement 5.5 ->
       12.9 s): the modes are asked best CEILING first (combineCeiling - what the mode could do at best over its cost) and stop once the
       best rate found reaches the next ceiling; and once a mode has been priced, a mode whose best hit THROUGH THE ARMOUR of the sections
       that shot found (the section a shot hits hangs on where the shooter stands, not on the mode - fireHarness holds this sweep to the
       full one on every board) cannot beat the best rate is not priced either. The same answer, fewer calls of the hit formula. */
    private function combineRate(BaseShip $shooter, Weapon $weapon, ?BaseShip $target, bool $needArc): int|float
    {
        $kept = (int)$weapon->firingMode;
        /* MOVEMENT (combineMemo - MoveDecider sets it on the one view of a Movement decision): the mode found best for this shooter's
           class at this unit at this distance is the only one priced again there - see $combineMemo. */
        $memoKey = null;
        if ($this->combineMemo) {
            //(the arc is no part of it: it holds or not whatever the mode - the best mode in arc is the same asked with the arc or without)
            $pair = (int)$shooter->id . ':' . self::combineKind($weapon) . ':' . (int)$target->id;
            $distance = $shooter->getHexPos()->distanceTo($target->getHexPos());
            $memoKey = $pair . ':' . $distance;
            $n = null;
            foreach (array(0, -1, 1, -2, 2) as $step) { //a full sweep's best mode at this distance, else within COMBINE_MEMO_REACH hexes of it
                if (abs($step) > AIConfig::COMBINE_MEMO_REACH) break;
                if (isset($this->bestModes[$pair . ':' . ($distance + $step)])) { $n = $this->bestModes[$pair . ':' . ($distance + $step)]; break; }
            }
            if ($n !== null) {
                try {
                    if ((int)$weapon->firingMode !== $n) $weapon->changeFiringMode($n);
                    return $this->plainEstimate($shooter, $weapon, $target, $needArc) / self::combineCost($weapon, $n);
                } finally {
                    if ((int)$weapon->firingMode !== $kept) $weapon->changeFiringMode($kept);
                }
            }
        }
        //the modes by ceiling, best first (stable: equal ceilings keep the fewer first) - remembered per mount and what its unit can combine
        $ceilingKey = spl_object_id($weapon) . ':' . count($weapon->criticals) . ':' . $this->combineMax($shooter, $weapon);
        if (!isset($this->ceilings[$ceilingKey])) {
            $ceilings = array();
            for ($n = 1; $n <= $this->combineMax($shooter, $weapon); $n++) {
                if (isset($weapon->firingModes[$n])) $ceilings[$n] = self::combineCeiling($weapon, $n);
            }
            arsort($ceilings);
            $this->ceilings[$ceilingKey] = $ceilings;
        }
        $ceilings = $this->ceilings[$ceilingKey];
        $best = 0;
        $bestMode = null;
        $nearest = null; //array(need, mode): the mode closest to a hit, for the memo when no mode has a chance (a jinking flight far off)
        $locs = null; //the sections the first mode priced found its hits on, and the distance
        try {
            foreach ($ceilings as $n => $ceiling) {
                if ($ceiling <= $best) break; //no later mode can do better than what is found
                if ((int)$weapon->firingMode !== $n) $weapon->changeFiringMode($n);
                $cost = self::combineCost($weapon, $n);
                if ($locs !== null) {
                    $hit = 0;
                    foreach ($locs[0] as $loc) $hit = max($hit, $this->damagePerHit($weapon, $shooter, $target, $loc, $locs[1]));
                    if ($hit * max(1, (int)$weapon->defaultShots) * max(1, (int)$weapon->guns) / $cost <= $best) continue;
                }
                $found = $this->hitAnswers($shooter, $weapon, $target, $needArc);
                if ($found === null) continue;
                if ($locs === null) $locs = array(array_values(array_unique(array_map(function ($answer) { return (int)$answer['loc']; }, $found[0]))), $found[1]);
                $rate = $this->answersValue($shooter, $weapon, $target, $found) / $cost;
                if ($rate > $best) {
                    $best = $rate;
                    $bestMode = $n;
                }
                if ($memoKey !== null) {
                    $need = max(array_map(function ($answer) { return $answer['needed']; }, $found[0]));
                    if ($nearest === null || $need > $nearest[0]) $nearest = array($need, $n);
                }
            }
        } finally {
            if ((int)$weapon->firingMode !== $kept) $weapon->changeFiringMode($kept);
        }
        //(nothing with a chance: the mode nearest a hit stands for the distance - in Movement a flight far off is asked hundreds of times)
        if ($memoKey !== null) {
            if ($best > 0) $this->bestModes[$memoKey] = $bestMode;
            else if ($nearest !== null) $this->bestModes[$memoKey] = $nearest[1];
        }
        return $best;
    }

    /* combineRate with every mode priced - no ceiling asked (fireHarness holds combineRate to it; nothing in a decision calls it). */

    /* The most a shot of $weapon in mode $n could be worth to combineRate: every shot of every gun hitting for the mode's average damage
       (minDamageArray / maxDamageArray - a damage critical's cut included), over combineCost. No hit is priced higher (damagePerHit: the
       average less armour, a shield, the range; at least 0.5), no chance over 100: plainEstimate never exceeds it. INF for a mode whose
       tables are missing (then it is always priced). */
    private static function combineCeiling(Weapon $weapon, ?int $n): int|float
    {
        if (!isset($weapon->minDamageArray[$n]) || !isset($weapon->maxDamageArray[$n])) return INF;
        $shots = isset($weapon->defaultShotsArray[$n]) ? $weapon->defaultShotsArray[$n] : $weapon->defaultShots;
        $guns = isset($weapon->gunsArray[$n]) ? $weapon->gunsArray[$n] : $weapon->guns;
        return max(0.5, ($weapon->minDamageArray[$n] + $weapon->maxDamageArray[$n]) / 2) * max(1, (int)$shots) * max(1, (int)$guns) * self::rolledShots($weapon) / self::combineCost($weapon, $n);
    }

    /* EWDecider prices each gun of a ship against each enemy for each split it tries, the arc left out: a key under which two mounts of a
       combining class answer alike - the class and its criticals (W3: 24 Surge Cannons on a Warsphere are one question, not 24). Null for
       any other weapon. */
    public static function combineKind(Weapon $weapon): ?string
    {
        if (self::combines($weapon) === null) return null;
        if (count($weapon->criticals) == 0) return get_class($weapon); //(asked for every estimate in Movement: the common case built at once)
        $crits = array();
        foreach ($weapon->criticals as $critical) $crits[] = $critical->phpclass . '@' . (int)$critical->turn . '-' . (int)$critical->turnend;
        sort($crits);
        return get_class($weapon) . '|' . implode(',', $crits);
    }

    //$members (array('unit', 'weapon') each) in the order the server asks their orders: units as the game lists them, then mounts().
    public function serverOrder(array $members): array
    {
        if ($this->listedAt === null) {
            $this->listedAt = array();
            foreach (array_values($this->gamedata->ships) as $index => $unit) $this->listedAt[(int)$unit->id] = $index;
        }
        usort($members, function ($a, $b) {
            $ua = isset($this->listedAt[(int)$a['unit']->id]) ? $this->listedAt[(int)$a['unit']->id] : PHP_INT_MAX;
            $ub = isset($this->listedAt[(int)$b['unit']->id]) ? $this->listedAt[(int)$b['unit']->id] : PHP_INT_MAX;
            if ($ua !== $ub) return $ua - $ub;
            return $this->mountIndex($a['unit'], $a['weapon']) - $this->mountIndex($b['unit'], $b['weapon']);
        });
        return $members;
    }

    /* W3: the COMBINED shot of $members (array('unit', 'weapon') each - one class, $mode of them) at $target, priced by the engine's own
       combining (simulateGroup: an order for every member, each asked of the class's calculateHitBase in the order the server asks them)
       and otherwise as shot() prices a shot - the section entries, the damage of the combined mode, 'perHit' for interception. Null when a
       member has no shot of its own in $mode (the page makes each member's order on its own - shot()), or the engine would not fire them
       as one shot in $mode (a member on another side of the target, too far from the rest). Besides shot()'s keys: 'combined' => $mode,
       'members' (in the server's order), 'primary' (the member whose order fires: the first, or - a Concentrator - the one closest to the
       target), 'load' (turnsTied) and 'cost' (combineCost); 'orders' 1 - ONE shot. Remembered for the view's life. */
    public function groupShot(array $members, BaseShip $target, int $mode): ?array
    {
        $mode = (int)$mode;
        if ($mode < 2 || count($members) !== $mode) return null;
        $sorted = $this->serverOrder($members);
        $key = 'group:' . $mode . ':' . $target->id . $this->jinkKey($target);
        foreach ($sorted as $member) $key .= ':' . $member['unit']->id . '.' . $member['weapon']->id;
        if (array_key_exists($key, $this->shots)) return $this->shots[$key];

        $shot = null;
        $class = get_class($sorted[0]['weapon']);
        $legal = (self::combines($sorted[0]['weapon']) !== null);
        foreach ($sorted as $member) {
            if (!$legal) break;
            $legal = (get_class($member['weapon']) === $class && $this->shot($member['unit'], $member['weapon'], $target, $mode) !== null);
        }
        if ($legal) {
            $first = $sorted[0];
            $this->group = array('members' => $sorted, 'mode' => $mode, 'primary' => null, 'failed' => false);
            try {
                $this->refusal = null;
                $shot = $this->work($first['unit'], $first['weapon'], $target, $mode);
                if ($shot !== null && ($this->group['failed'] || $this->group['primary'] === null)) $shot = null;
                if ($shot !== null) {
                    $shot['combined'] = $mode;
                    $shot['members'] = $sorted;
                    $shot['primary'] = $this->group['primary'];
                    $shot['orders'] = 1;
                    $shot['load'] = self::turnsTied($first['weapon'], $mode);
                    $shot['cost'] = self::combineCost($first['weapon'], $mode);
                }
            } finally {
                $this->group = null;
            }
        }
        return $this->shots[$key] = $shot;
    }

    //Is $weapon a member of the combined shot being priced?
    private function inGroup(Weapon $weapon): bool
    {
        foreach ($this->group['members'] as $member) {
            if ($member['weapon'] === $weapon) return true;
        }
        return false;
    }

    /* W3: the engine's own combining for the group being priced (groupShot), as Firing::prepareFiring would run it: an order for every
       member - $order, the one hitBase passed, for $weapon - put on its weapon, the class's flags cleared, then every member's
       calculateHitBase in the server's order. The member left uncombined fires; its need and section go into $order. The group fails
       (need 0) unless exactly one member fires, in $mode. Everything is put back as it was: each member's orders, flags and mode, and the
       target's section bookkeeping for every member's unit but the shooter's (hitBase keeps that one). */
    private function simulateGroup(Weapon $weapon, FireOrder $order): void
    {
        $members = $this->group['members'];
        $mode = (int)$this->group['mode'];
        $target = $this->gamedata->getShipById($order->targetid);
        $saved = array();
        foreach ($members as $index => $member) {
            $w = $member['weapon'];
            $saved[$index] = array($w->fireOrders, $w->isCombined, $w->alreadyConsidered, $w->doNotIntercept, (int)$w->firingMode,
                property_exists($w, 'presetSubordinates') ? $w->presetSubordinates : null, property_exists($w, 'testRun') ? $w->testRun : null);
        }
        $books = array();
        foreach ($members as $member) {
            $id = (int)$member['unit']->id;
            if ($id !== (int)$order->shooterid && !isset($books[$id])) $books[$id] = self::bookkeeping($target, $id);
        }

        try {
            $orders = array();
            foreach ($members as $index => $member) {
                $w = $member['weapon'];
                $orders[$index] = ($w === $weapon) ? $order
                    : new FireOrder(-1, 'normal', $member['unit']->id, $target->id, $w->id, -1, $this->turn, $mode, 0, 0, $w->defaultShots, 0, 0, null, null, null);
                $w->isCombined = false;
                $w->alreadyConsidered = false;
                if (property_exists($w, 'presetSubordinates')) $w->presetSubordinates = null;
                if (property_exists($w, 'testRun')) $w->testRun = false;
                $w->fireOrders[] = $orders[$index];
            }
            foreach ($members as $index => $member) $member['weapon']->calculateHitBase($this->gamedata, $orders[$index]);

            $firing = array();
            foreach ($members as $index => $member) {
                if (!$member['weapon']->isCombined) $firing[] = $index;
            }
            if (count($firing) === 1 && (int)$orders[$firing[0]]->firingMode === $mode) {
                $real = $orders[$firing[0]];
                if ($real !== $order) {
                    $order->needed = $real->needed;
                    $order->chosenLocation = $real->chosenLocation;
                }
                $order->firingMode = $mode;
                $this->group['primary'] = $members[$firing[0]];
            } else {
                $order->needed = 0;
                $this->group['failed'] = true;
            }
        } finally {
            foreach ($members as $index => $member) {
                $w = $member['weapon'];
                list($w->fireOrders, $w->isCombined, $w->alreadyConsidered, $w->doNotIntercept, $was, $preset, $testRun) = $saved[$index];
                if (property_exists($w, 'presetSubordinates')) $w->presetSubordinates = $preset;
                if (property_exists($w, 'testRun')) $w->testRun = $testRun;
                if ((int)$w->firingMode !== $was) $w->changeFiringMode($was);
            }
            foreach ($books as $id => $book) self::bookkeeping($target, $id, $book);
        }
    }

    //estimate()'s and chanceOf()'s tests and the server's hit table for the pairing: array(answers, distance), or null for no shot.
    private function hitAnswers(BaseShip $shooter, Weapon $weapon, ?BaseShip $target, bool $needArc): ?array
    {
        //⚠️ see the header: with officers aboard, pricing a Piercing shot may spend an Expert Gunner's bonus
        if (TacGamedata::$officersPresent && $weapon->damageType === 'Piercing') return null;

        $fc = $weapon->fireControl;
        $index = ($target instanceof FighterFlight) ? 0 : (($target->shipSizeClass < 2) ? 1 : 2);
        if (!isset($fc[$index])) return null;

        $distance = $shooter->getHexPos()->distanceTo($target->getHexPos());
        //(W8: a Shredder's hex mode reaches a unit within 1 hex of a hex within its range - shredderReach)
        $range = self::shredding($weapon) ? self::shredderReach($weapon) : $weapon->range;
        if ($range != 0 && $distance > $range) return null;
        if ($needArc && !$this->onArc($shooter, $weapon, $target)) return null;
        //W2: a sustained weapon held to last turn's target (anybody's - the page shows it) does nothing to any other unit, nor in another mode
        if ($this->sustainRefuses($weapon, $target, $weapon->firingMode)) return null;

        $order = new FireOrder(-1, 'normal', $shooter->id, $target->id, $weapon->id, -1, $this->turn, $weapon->firingMode, 0, 0, $weapon->defaultShots, 0, 0, null, null, null);
        try {
            return array($this->hitBase($weapon, $shooter, $target, $order), $distance);
        } catch (Throwable $e) {
            return null;
        }
    return null; }

    // ------------------------------------------------------------------ W8: the Antimatter Shredder and turret links

    /* W8 (TACTICAL_AI_PLAN.md 10.10, "W8 as built") - the ANTIMATTER SHREDDER (Vree). Mode 1, 'Shredder', is aimed at a HEX
       (weaponManager.targetHex - shredderHex) within its range (10); modes 2 and 3 are an Antimatter Cannon's, aimed at units as any
       gun's (shot()). The server turns the hex order into ATTACKS (AntimatterShredder::beforeFiringOrderResolution, in
       Firing::prepareFiring): on every unit within 1 hex of the hex - the firing ship excepted, the bot's own and its allies' NOT - with
       a clear line and inside the weapon's arc from the shooter (any bearing in its own hex), each unit once a turn whichever Shredder
       reaches it first (shredderEngages): an attack a live craft of a flight (called at that craft), d3 on a ship under capital size,
       d6+3 on an Enormous unit, d6 on any other (shredderDie). Each attack is an ordinary order at the unit, priced by the engine (fire
       control 0, no EW, no jinking, no range penalty up to 11 - its calculateHitBase; 2X+6 damage) and intercepted as any shot is (that
       calculateHitBase leaves the weapon un-hex-targeted for automateIntercept). Is $weapon in its hex mode now? */
    public static function shredding(Weapon $weapon): bool
    {
        return $weapon instanceof AntimatterShredder && !empty($weapon->hextargetArray[(int)$weapon->firingMode]);
    }

    //The farthest unit a Shredder's hex mode reaches: one hex beyond a hex at its range (the engine prices such an attack at range 11).
    public static function shredderReach(Weapon $weapon): int|float
    {
        $range = isset($weapon->rangeArray[1]) ? (int)$weapon->rangeArray[1] : (int)$weapon->range;
        return $range + 1;
    }

    /* How many attacks the engine makes on $unit (AntimatterShredder::prepareShredderOrders): count => probability. A flight: one for each
       live craft, certain; a ship under capital size (shipSizeClass < 3): d3; an Enormous unit: d6+3; any other: d6 - in the engine's order
       of tests. */
    public static function shredderDie(?BaseShip $unit): array
    {
        if ($unit instanceof FighterFlight) {
            $craft = 0;
            foreach ($unit->systems as $fighter) {
                if ($fighter instanceof Fighter && !$fighter->isDestroyed()) $craft++;
            }
            return array($craft => 1.0);
        }
        if ($unit->shipSizeClass < 3) $faces = range(1, 3);
        else if ($unit->Enormous) $faces = range(4, 9);
        else $faces = range(1, 6);
        $die = array();
        foreach ($faces as $count) $die[$count] = 1 / count($faces);
        return $die;
    }

    //The attacks on $unit on average (shredderDie).
    public static function shredderAttacks(?BaseShip $unit): int|float
    {
        $mean = 0;
        foreach (self::shredderDie($unit) as $count => $chance) $mean += $count * $chance;
        return $mean;
    }

    /* Can $weapon of $unit be fired at $hex in its hex mode now, as weaponManager.targetHex takes it? The page's tests: the Fire phase, the
       unit able to fire (unitBlock - stricter than the page, as everywhere), the weapon whole, switched on, loaded, no order on it this turn
       (weaponBlock), the hex inside its arc (isPosOnWeaponArc - onArcHex), a clear line from the ship (a blocked one ENDS the page's
       click), within the mode's range. The turret link (getLinkedFiringBlock) is FireDecider's (linkAllows), against what it has planned.
       Null when the page would make no order; else array('mode' => 1, 'orders', 'shots', 'damageclass') - the page's plain loop: an order
       a gun, 'normal', at no unit, the hex in x / y. The weapon is left in the mode it was in. */
    public function shredderHex(BaseShip $unit, Weapon $weapon, OffsetCoordinate $hex): ?array
    {
        if ($this->ballistics || !($weapon instanceof AntimatterShredder) || empty($weapon->hextargetArray[1])) return null;
        if ($this->unitBlock($unit) !== null || $this->weaponBlock($unit, $weapon, null) !== null) return null;
        $was = (int)$weapon->firingMode;
        if ($was !== 1) $weapon->changeFiringMode(1);
        try {
            if ($weapon->splitArcs || $this->flag($weapon, 'specialArcs')) return null; //the page asks such a weapon itself (isPosOnSpecialArc)
            if (!$this->onArcHex($unit, $weapon, $hex)) return null;
            $from = $unit->getHexPos();
            if (!$weapon->ignoresLoS && count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $hex, $this->blocked)) return null;
            if ($weapon->range != 0 && $from->distanceTo($hex) > $weapon->range) return null;
            $type = isset($weapon->data['Weapon type']) ? (string)$weapon->data['Weapon type'] : (string)$weapon->weaponClass;
            return array('mode' => 1, 'orders' => max(1, (int)$weapon->guns), 'shots' => (int)$weapon->defaultShots, 'damageclass' => strtolower($type));
        } finally {
            if ((int)$weapon->firingMode !== $was) $weapon->changeFiringMode($was);
        }
    return null; }

    /* The units the engine attacks for a hex order of $weapon of $unit at $hex (beforeFiringOrderResolution's own tests, the engine's own
       geometry): every unit the bot can see on the board within 1 hex of it but the shooter, with a clear line from the shooter (the
       game's blocked hexes - the engine does not ask ignoresLoS here) and inside the weapon's live arc from it (relative bearing,
       Mathlib::isInArc) unless it shares the shooter's hex. Friend and foe alike; terrain left out (nothing of value is lost on a rock).
       Which of them another Shredder reaches first is the caller's (FireDecider: each unit once). A list of units. */
    public function shredderEngages(BaseShip $unit, Weapon $weapon, OffsetCoordinate $hex): array
    {
        $out = array();
        $from = $unit->getHexPos();
        foreach ($this->gamedata->ships as $other) {
            if ($other === $unit || (int)$other->id === (int)$unit->id || !$this->onBoard($other)) continue;
            $at = $other->getHexPos();
            if ($at->distanceTo($hex) > 1) continue;
            if (count($this->blocked) > 0 && Mathlib::isLoSBlocked($from, $at, $this->blocked)) continue;
            if (Mathlib::getDistance($unit->getCoPos(), $other->getCoPos()) > 0 && !Mathlib::isInArc($unit->getBearingOnUnit($other), $weapon->startArc, $weapon->endArc)) continue;
            $out[] = $other;
        }
        return $out;
    }

    /* ONE attack of $weapon's hex mode on $target, as the engine prices it where both stand (price() in mode 1 - its calculateHitBase,
       put back as it was by engineHitBase): a shot() of one order and one shot, its 'damage' one attack's, 'perHit' / 'needed' for
       interception (InterceptModel, damageAfter). Uncalled at a flight (the engine calls each at a craft of its own - the Shredder's called
       shot costs nothing, calledShotMod 0, and an uncalled price spends no officer's bonus). Null for no chance. Remembered for the view's
       life (shot()'s cache - by unit, weapon and target, not by place: never ask it of a moved board - estimate() prices one there). The
       weapon is left in the mode it was in. */
    public function shredderShot(BaseShip $unit, Weapon $weapon, BaseShip $target): array
    {
        $key = 'shred:' . $unit->id . ':' . $weapon->id . ':' . $target->id . $this->jinkKey($target);
        if (!array_key_exists($key, $this->shots)) {
            $shot = null;
            $was = (int)$weapon->firingMode;
            if ($was !== 1) $weapon->changeFiringMode(1);
            try {
                if ($weapon instanceof AntimatterShredder && self::shredding($weapon)) {
                    $shot = $this->price($unit, $weapon, $target, 1, $unit->getHexPos()->distanceTo($target->getHexPos()), false);
                    if ($shot !== null && $shot['chance'] < 1) $shot = null;
                    if ($shot !== null) {
                        $shot['orders'] = 1;
                        $shot['shots'] = 1;
                    }
                }
            } catch (Throwable $e) {
                $shot = null;
            } finally {
                if ((int)$weapon->firingMode !== $was) $weapon->changeFiringMode($was);
            }
            $this->shots[$key] = $shot;
        }
        return $this->shots[$key];
    }

    /* W8 - TURRET LINKS. The Vree turrets carry two weapons in one LINK (linkedFiringGroup, linkedFiringSpread 60): once one of them has
       an order, the page lets the other aim only within the spread of it (weaponManager.getLinkedFiringBlock - measured from the firing
       unit, a hex order's aim counting as a unit's). The compass bearing an order aims at, from $unit: a unit's
       (mathlib.getCompassHeadingOfShip - Mathlib's is its mirror, the same-hex cases included), or a hex centre's
       (getCompassHeadingOfPoint from the unit's own hex). */
    public static function aimBearing(BaseShip $unit, ?BaseShip $target = null, ?OffsetCoordinate $hex = null): int|float
    {
        if ($hex !== null) return Mathlib::getCompassHeadingOfPoint(Mathlib::hexCoToPixel($unit->getHexPos()), Mathlib::hexCoToPixel($hex));
        return Mathlib::getCompassHeadingOfShip($unit, $target);
    }

    //weaponManager.getHeadingSeparation: the angle between two compass bearings, 0..180.
    public static function headingSeparation($a, $b): int|float
    {
        $diff = fmod(abs((float)$a - (float)$b), 360);
        return ($diff > 180) ? 360 - $diff : $diff;
    }

    /* May $weapon aim at $bearing - at unit $targetId, or at a hex ($targetId null) - with its link-mates' aims standing ($aims: a list of
       array('bearing', 'target' => unit id or null for a hex)), as weaponManager.getLinkedFiringBlock lets a player? A weapon of no
       angular-spread link always may. A unit a mate aims at is always allowed (a hex never is - the page compares its bearing); any other
       aim must lie within the spread of every mate's, LINK_SPREAD_MARGIN inside it. */
    public static function linkAllows(Weapon $weapon, $bearing, ?int $targetId, array $aims): bool
    {
        if ($weapon->linkedFiringGroup === null || $weapon->linkedFiringSpread === null) return true;
        $spread = (float)$weapon->linkedFiringSpread;
        foreach ($aims as $aim) {
            if ($targetId !== null && $aim['target'] !== null && (int)$aim['target'] === (int)$targetId) continue;
            if (self::headingSeparation($bearing, $aim['bearing']) > $spread - AIConfig::LINK_SPREAD_MARGIN) return false;
        }
        return true;
    }

    // ------------------------------------------------------------------ next turn

    /* Has $unit made its move this turn, as the bot moving now can tell (2026-11-26, local game 6197)? A unit that cannot move; one
       with a movement row of this turn; or - in the Movement phase - one AHEAD of the bot's active unit in the initiative order. That
       last test is the fix: a unit that keeps its speed and course (a parked Bin'Tak at speed 0) sends NO rows - its dummy 'end' row
       is only written when the phase ends (MovementGamePhase::advance) - so until then the row test calls it yet to move, and the
       bot weighed five parked dreadnoughts as five that could still turn their guns anywhere: it stood off all game. Units move
       lowest initiative first: one at a time in TacGamedata::sortShips order, or a bracket at a time (SimultaneousMovementRule -
       whenever the active units are a list); a unit active now, or in the active bracket, has not moved yet for all the bot can tell
       (it plots "simultaneously"). $mover: the bot's unit asking (default: its active unit, mover()). */
    public function hasMoved(?BaseShip $unit, ?BaseShip $mover = null): bool
    {
        if (!empty($unit->base) || !empty($unit->smallBase) || !empty($unit->osat) || !empty($unit->mine)) return true;
        if ($unit->getLastTurnMoved() >= $this->turn) return true;
        if ((int)$this->gamedata->phase !== 2) return false;
        if ($mover === null) $mover = $this->mover();
        if ($mover === null || (int)$unit->id === (int)$mover->id) return false;
        $active = $this->gamedata->activeship;
        if (is_array($active)) {
            if (in_array((int)$unit->id, array_map('intval', $active), true)) return false;
            return (int)$unit->iniative < (int)$mover->iniative;
        }
        if ((int)$unit->id === (int)$active) return false;
        return TacGamedata::sortShips($unit, $mover) < 0;
    }

    /* The row a decider stands a unit in BEFORE its plan's end row, or null (2026-11-26, live game 7857 turn 4: the Blue Aurora
       flight jumped the Red Aurora in its hex - judged to fire 41 - and then had no gun on arc). Two units in one hex take their
       bearing from where the one moving later came from: the hex before its last (BaseShip::getPreviousCoPos, from
       mathlib::getCompassHeadingOfShip). A decider's single stand-in row skipped the path, so that hex read as the turn's START and
       the arcs were judged from the wrong side. Only when an enemy of $units stands in the plan's end hex (elsewhere the previous hex
       changes nothing) and the plan entered it from a hex of its own path (one hex in: the start, as the rows already say). */
    public function enteredFrom(array $plan, array $units): ?MovementOrder
    {
        $path = isset($plan['path']) ? $plan['path'] : array();
        if (count($path) < 2) return null;
        $q = (int)$plan['position']->q;
        $r = (int)$plan['position']->r;
        foreach ($units as $unit) {
            $at = $unit->getHexPos();
            if ((int)$at->q !== $q || (int)$at->r !== $r) continue;
            return new MovementOrder(-1, 'move', $path[count($path) - 2], 0, 0, $plan['speed'], $plan['heading'], $plan['facing'], false, $this->turn, 0, 0);
        }
        return null;
    }

    //The bot's unit that holds the Movement phase's activation now (the first, when the activation is a bracket), or null.
    public function mover(): ?BaseShip
    {
        $active = $this->gamedata->activeship;
        $ids = is_array($active) ? array_map('intval', $active) : array((int)$active);
        foreach ($this->myUnits() as $unit) {
            if (in_array((int)$unit->id, $ids, true)) return $unit;
        }
        return null;
    }

    /* A unit one turn straight on from where it stands, as a movement row - or null for one that
       will not move. The guess a player makes about a board he cannot see yet, and what a bot's
       own ships do unless something is in the way (MoveDecider). */
    public static function straightOn(BaseShip $unit, ?int $turn): ?MovementOrder
    {
        $last = $unit->getLastMovement();
        if (!$last || (int)$last->speed <= 0) return null;
        if (!empty($unit->base) || !empty($unit->smallBase) || !empty($unit->osat) || !empty($unit->mine) || !empty($unit->attached)) return null;

        $position = new OffsetCoordinate($last->position);
        for ($step = 0; $step < (int)$last->speed; $step++) $position = $position->moveToDirection((int)$last->heading);

        return new MovementOrder(-1, 'move', $position, 0, 0, $last->speed, $last->heading, $last->facing, false, $turn, 0, 0);
    }

    /* Stage T5f-7: unit id => MovementOrder - where an enemy ship yet to move is FORECAST to end this turn (EnemyForecast, the
       level's skill 'forecast'), set by MoveDecider for its decision. atFireTime() stands it there instead of straight on. */
    public array $forecast = array();

    /* Run $work with the board as it should stand at THIS turn's Fire phase, as seen from the
       Movement phase: a unit that has moved this turn where it ended, any other (but $except) where
       flying straight on takes it - or, an enemy ship with a forecast, where it is forecast to end
       (stage T5f-7). Put back afterwards, whatever happens; only estimate() may be asked inside. */
    public function atFireTime(callable $work, array $except = array()): ?array
    {
        $moved = array();
        foreach (array_merge($this->myUnits(), $this->enemies()) as $unit) {
            if (in_array((int)$unit->id, $except, true) || $this->hasMoved($unit)) continue; //(2026-11-26: hasMoved, not the row test)
            $row = isset($this->forecast[(int)$unit->id]) ? $this->forecast[(int)$unit->id] : self::straightOn($unit, $this->turn);
            if ($row === null) continue;
            $unit->movement[] = $row;
            $moved[] = $unit;
        }

        try {
            return $work();
        } finally {
            foreach ($moved as $unit) array_pop($unit->movement);
        }
    return null; }

    /* Run $work with every unit on the board (the bot's and the enemy's) a turn straight on, and
       give back what it returns. The board is put back as it was, whatever happens. Nothing the
       view remembers (shot()) may be asked inside: only estimate(). $rows (G1 - Hard's escape forecast): unit id => the row to stand
       that unit on instead (EnemyForecast::nextTurn). */
    public function ahead(callable $work, array $rows = array()): ?array
    {
        $moved = array();
        foreach (array_merge($this->myUnits(), $this->enemies()) as $unit) {
            $row = isset($rows[(int)$unit->id]) ? $rows[(int)$unit->id] : self::straightOn($unit, $this->turn);
            if ($row === null) continue;
            $unit->movement[] = $row;
            $moved[] = $unit;
        }

        try {
            return $work();
        } finally {
            foreach ($moved as $unit) array_pop($unit->movement);
        }
    return null; }
}

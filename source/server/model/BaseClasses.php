<?php declare(strict_types=1);

class WeaponLoading
{
    public $loading;
    public ?int $extrashots = null;
    public ?int $loadedammo = null;
    public ?int $overloading = null;
    public int|float|null $loadingtime = null;
    public ?int $firingmode = null;
    
    public function __construct(int|float|string|null $loading, int|string|null $extrashots, int|string|null $loadedammo, int|float|string|null $overloading, int|float|string|null $loadingtime = 0, int|string|null $firingmode = 1)
    {
        $this->loading = (int)$loading;
        $this->extrashots = (int)$extrashots;
        $this->loadedammo = (int)$loadedammo;
        $this->overloading = (int)$overloading;
        $this->loadingtime = (int)$loadingtime;
        $this->firingmode = (int)$firingmode;
    }
    
    public function toJSON(): string
    {
        return '"loading":{"1":"'.$this->loading.'","2":"'.$this->extrashots.'","3":"'.$this->loadedammo.'","4":"'.$this->overloading.'","5":"'.$this->loadingtime.'","6":"'.$this->firingmode.'"}';
    }

    public function toString(): string {
        return "loading: $this->loading extrashots: $this->extrashots loadedammo: $this->loadedammo overloading: $this->overloading loadingtime: $this->loadingtime firingmode: $this->firingmode";
    }
}

/* Old version without 'waiting' variable - DK June 2025
class PlayerSlot{
    public $slot, $team, $lastturn, $lastphase, $name, $points, $depx, $depy, $deptype, $depwidth, $depheight, $depavailable, $playerid, $playername;
    
    function __construct($playerid, $slot, $team, $lastturn, $lastphase, $name, $points, $depx, $depy, $deptype, $depwidth, $depheight, $depavailable, $playername){
        $this->playerid = $playerid;
        $this->team = $team;
        $this->lastturn = $lastturn;
        $this->lastphase = $lastphase;
        $this->name = $name;
        $this->slot = $slot;
        
        $this->points = $points;
        $this->depx = $depx;
        $this->depy = $depy;
        $this->deptype = $deptype;
        $this->depwidth = $depwidth;
        $this->depheight = $depheight;
        $this->depavailable = $depavailable;
        $this->playername = $playername;
    }
    
}
*/

class PlayerSlot {
    public ?int $slot = null;
    public $team;
    public ?int $lastturn = null;
    public ?int $lastphase = null;
    public ?string $name = null;
    public ?int $points = null;
    public int|string|null $depx = null;
    public int|string|null $depy = null;
    public ?string $deptype = null;
    public ?int $depwidth = null;
    public ?int $depheight = null;
    public ?int $depavailable = null;
    public ?int $playerid = null;
    public ?string $playername = null;
    public int|bool|null $waiting = null;
    public int|float|null $surrendered = null; // ✅ include $waiting, surrendered

    /*Chameleon Sensor Suite - how much this slot's fleet value, as THIS viewer computes it from the
      rows they can see, overstates what the fleet actually cost. Non-zero only when a disguised ship
      is wearing a simulacrum dearer than itself; see TacGamedata::setChameleonFleetValueAdjust().

      Declared with a 0 default rather than passed to the constructor deliberately: the field then
      ships on EVERY slot of EVERY game, so its presence says nothing. A field that appeared only on
      the deceiving slot would be a louder tell than the arithmetic it exists to hide.*/
    public int|float $fleetValueAdjust = 0;

    /*REINFORCEMENTS_PLAN.md §3.6 - what this slot is still holding in hyperspace, as a COUNT and a
      POINT TOTAL and nothing else. Never classes, never names.

      Written per viewer by TacGamedata::hideHyperspaceReinforcements, which is the same sweep that
      deletes those units from $this->ships - so the OWNER and their team see the real rows and both
      of these stay 0, and everybody else sees these two numbers and no rows at all.

      Declared with a 0 default rather than passed to the constructor for exactly the reason
      $fleetValueAdjust above is: the fields then ship on EVERY slot of EVERY game, so their
      presence says nothing. A field that appeared only on a slot holding reinforcements would be a
      louder tell than the numbers it exists to blur.*/
    public int $reinforcementCount = 0;
    public int|float $reinforcementPoints = 0;

    /*The same COUNT and POINT TOTAL for a DELAYED DEPLOYMENT slot (depavailable > turn) whose units
      have not arrived yet (user request 2026-12-14: delayed slots were the old way of doing
      reinforcements, and now get the same summary). Kept apart from the two above so the fleet list
      can say "arrives on Turn N" rather than "in hyperspace" - a delayed slot's arrival turn is public
      (the fleet header has always shown it), a reinforcement's is not.
      Written by the same sweep (TacGamedata::hideHyperspaceReinforcements), with the same 0 default
      on every slot of every game, for the same reason.*/
    public int $delayedCount = 0;
    public int|float $delayedPoints = 0;

    /*The BLUE "Jump Point" hexes a delayed slot has committed for its arrival, as [{x, y}, ...] with
      each hex listed ONCE. Hexes only - never which unit, never how many share one.
      The marker is the turn of warning opponents get (it is public from the placement turn's Initial
      Orders onward), and the client used to draw it from the units' own committed 'deploy' rows. Those
      units are now deleted from an opponent's payload, so the hexes are lifted onto the slot, exactly
      as $formingExits below does for a hyperspace exit. Never filled in the Deployment phase itself:
      placement is simultaneous and secret until committed (deleteHiddenData strips those rows).*/
    public array $jumpPointHexes = array();

    /*REINFORCEMENTS_PLAN.md §2.3 - THE JUMP POINTS THIS SLOT IS OPENING, as [{x, y, facing}, ...].

      A list of HEXES AND FACINGS and nothing else - never which unit declared one, never how many
      ride it. The blue "Jump Point Forming" marker is public for the whole of the turn a jump point
      forms in (§2.3: "the only thing that exists during turn N is the ballistic marker at the
      declared hex"), and that is deliberately the warning an opponent gets in exchange for
      reinforcements arriving able to act.

      ⭐ IT HAS TO BE REPUBLISHED HERE because the sweep that fills it is the same one that DELETES
      the declaring ship from this viewer's payload - orders and all. The owner's own client draws
      the identical marker straight from its own fire order; this is the channel for everybody else.

      Populated only in a MASKED payload, and only from phase 2 onward: a declaration is secret
      while Initial Orders are open, which is the same rule hideSystemFireOrders enforces on the
      order itself.*/
    public array $formingExits = array();

    function __construct(
        ?int $playerid, ?int $slot, int $team, int $lastturn, int $lastphase, string $name, int $points,
        int|string $depx, int|string $depy, string $deptype, int $depwidth, int $depheight, int $depavailable,
        ?string $playername, int|bool $waiting, int|float|null $surrendered
    ) {
        $this->playerid = $playerid;
        $this->slot = $slot;
        $this->team = $team;
        $this->lastturn = $lastturn;
        $this->lastphase = $lastphase;
        $this->name = $name;
        $this->points = $points;
        $this->depx = $depx;
        $this->depy = $depy;
        $this->deptype = $deptype;
        $this->depwidth = $depwidth;
        $this->depheight = $depheight;
        $this->depavailable = $depavailable;
        $this->playername = $playername;
        $this->waiting = $waiting;
        $this->surrendered = $surrendered; // ✅ store new property        
    }
}

class PlayerSlotFromJSON extends PlayerSlot{
    
    public function __construct(array $json){
        //The create-game page (client/UI/createGame.js) keeps an edited field as the input's text,
        //so the numbers may come as strings ("3500"): cast them to the properties' types.
        $this->slot = (int)$json["id"];
        $this->team = $json["team"];
        $this->lastturn = 0;
        $this->lastphase = -3;
        $this->name = (string)$json["name"];
        
        $this->points = (int)$json["points"];
        $this->depx = $json["depx"];
        $this->depy = $json["depy"];
        $this->deptype = "box";
        $this->depwidth = (int)$json["depwidth"];
        $this->depheight = (int)$json["depheight"];
        $this->depavailable = (int)$json["depavailable"];
    }
    
}

class MovementOrder{

    public ?int $id = null;
    public ?string $type = null;
    public ?OffsetCoordinate $position = null;
    public ?int $xOffset = null;
    public ?int $yOffset = null;
    public ?int $facing = null;
    public ?int $heading = null;
    public ?int $speed = null;
    public $value;
    public int|float|string|null $at_initiative = null;
    public bool $animating = false;
    public bool $animated = true;
    public int $animationtics = 0;
    public int|bool|null $preturn = null;
    public int|array $requiredThrust = array(0, 0, 0, 0, 0); //0:any, 1:front, 2:rear, 3:left, 4:right;
    public array $assignedThrust = array();
    public bool $commit = true;
    public ?int $turn = null;
    public bool $forced = false;
    
    
    function __construct(?int $id, ?string $type, OffsetCoordinate $position, int $xOffset, int $yOffset, int|float|null $speed, int|float|null $heading, int|float|null $facing, int|bool $pre, int|float|null $turn, int|float|string|null $value, int|float|string|null $at_initiative){
        $this->id = (int)$id;
        $this->position = $position;
        $this->type = $type;
        $this->facing = (int)$facing;
        $this->heading = (int)$heading;
        $this->speed = (int)$speed;
        $this->preturn = $pre;
        $this->turn = (int)$turn;
        $this->xOffset = $xOffset;
        $this->yOffset = $yOffset;
        $this->value = $value;
        $this->at_initiative = $at_initiative;

    }
    
    public function getReqThrustJSON(): string|bool{
        return json_encode($this->requiredThrust);
        
    }
    
    public function getAssThrustJSON(): string|bool{
        return json_encode($this->assignedThrust);
        
    }
    
    public function setReqThrustJSON(string $json): void{
        $this->requiredThrust = json_decode($json, true);
    }
    
    public function setAssThrustJSON(string $json): void{
        $this->assignedThrust = json_decode($json, true);
    }
    
    public function getCoPos(): array{
        return mathlib::hexCoToPixel($this->position);
    }
    
    public function getFacingAngle(): int{
    
        $d = $this->facing;
        if ($d == 0){
            return 0;
        }
        if ($d == 1){
            return 60;
        }
        if ($d == 2){
            return 120;
        }
        if ($d == 3){
            return 180;
        }
        if ($d == 4){
            return 240;
        }
        if ($d == 5){
            return 300;
        }
        
        return 0;
    }

}


class DamageEntry{

    public ?int $id = null;
    public ?int $shipid = null;
    public ?int $gameid = null;
    public int|float|string|null $turn = null;
    public ?int $systemid = null;
    public int|float|array|null $damage = null;
    public int|float|null $armour = null;
    public int|float|null $shields = null;
    public ?int $fireorderid = null;
    public int|bool|null $destroyed = null;
    public string|array|null $pubnotes = "";
    public bool $updated = false;
    
    public $shooterid;
    public ?int $weaponid = null;//Marcin Sawicki: additional variables, usually useless, but needed to identify fire order whose ID is not known at the moment of dealing damage
	public int|bool|null $undestroyed = null;//for self-repair - add ability to restore sdestroyed system to function
    public ?string $damageclass = null;
    
    function __construct(int $id, ?int $shipid, ?int $gameid, int|float|string|null $turn, ?int $systemid, int|float|null $damage, int|float $armour, int|float|null $shields, ?int $fireorderid, int|bool $destroyed, int|bool $undestroyed, string $pubnotes, ?string $damageclass = null, ?int $shooterid = null, ?int $weaponid = null){
        $this->id = $id;
        $this->shipid = $shipid;
        $this->gameid = $gameid;
        $this->turn = $turn;
        $this->systemid = $systemid;
        $this->damage = $damage;
        $this->armour = $armour;
        $this->shields = $shields;
        $this->fireorderid = $fireorderid;
        $this->destroyed = $destroyed;
        $this->undestroyed = $undestroyed;
        $this->pubnotes = $pubnotes;
        $this->damageclass = $damageclass;        
        $this->shooterid = $shooterid;
        $this->weaponid = $weaponid;    

		/*do not allow negative effective values unless they're really healing!*/
		if (($damage>=0) && ($damage<$armour)) $armour=$damage; //otherwise interface will show that as negative effective damage!	
    }

}

class EWentry{
    
    public ?int $id = null;
    public ?int $shipid = null;
    public ?int $turn = null;
    public ?string $type = null;
    public $amount;
    public ?int $targetid = null;
    
    function __construct(int $id, ?int $shipid, ?int $turn, string $type, int|float $amount, ?int $targetid){
         $this->id = $id;
         $this->shipid = $shipid;
         $this->turn = $turn;
         $this->type = $type;
         $this->amount = $amount;
         $this->targetid = $targetid;
    }
}


class FireOrder{    
    public $id;
    public ?string $type = null;
    public ?int $shooterid = null;
    public $targetid;
    public $calledid;
    public $weaponid;
    public int|float|string|null $turn = null;
    public int|string|null $firingMode = null;
    public $needed;
    public int|float|null $rolled = null;
    public int|float|null $shots = null;
    public $shotshit;
    public int|float|null $intercepted = null;
    public $x;
    public $y;
    public ?string $damageclass = null;
    public $notes = "";
    public $pubnotes = "";
    public $updated = false;
    public bool $addToDB = false;
    public bool $rejected = false; //set by Firing::validateFireOrders for corrupt orders (stale client blueprint); submitFireorders skips these so they never persist
    public $armorIgnored = array(); //convenient place to store info about armor pierced with this shot
    public $linkedHit = null; //convenient place to store info about system hit by linked weapons
    public $chosenLocation = null; //convenient place to store info about section chosen to be hit when determining hit chance
    public int|float $totalIntercept = 0; //total interception assigned
    public $numInterceptors = 0; //number of intercepting weapons assigned
    public $resolutionOrder = -1; //actual order in which shot was resolved
	public int $priority = 0; //fire order priority, temporary only during fire resolution
	/*Chameleon Sensor Suite (D9): the called-shot id AS THE SHOOTER AIMED IT, i.e. a system id on
	  the simulacrum, kept when Firing::withdrawChameleonCalledShots() clears calledid so the call
	  cannot land on an arbitrary system of the REAL hull (which rolls the hit on its own chart
	  instead). Two things still read it: the mirrored allocation (D3) aims pass 2 with it, since it
	  is valid on the phantom by construction, and BaseShip::getCalledSystemAsAimed() resolves it on
	  the simulacrum so the called-shot to-hit maths still sees the call the shooter declared.
	  Transient and server-side only - it never reaches the client or the database, and a POST-side
	  rebuild drops it, which is correct: withdrawal happens fresh on every resolution.*/
	public ?int $chameleonCalledId = null;
	/*Chameleon Sensor Suite (D3b, Stage 7): the SECOND to-hit threshold and its own hit tally, for a
	  shot fired at a ship the shooter still sees as somebody else. null - and therefore free - for
	  every shot in every game without one.

	    'needed' : the threshold computed off the SIMULACRUM's profile and DEW. It governs the
	               PHANTOM sheet and it is what the deceived viewer is shown, so their preview and
	               their combat log agree. $this->needed keeps the REAL threshold, which governs the
	               real hull - the disguise must never make the real ship harder to hit.
	    'hit'    : how many hits the phantom took, counted alongside $shotshit (the real count).
	    'mirror' : per-shot gate read by Weapon::mirrorChameleonDamage - false when this shot beat
	               the real threshold but not the fake one. Defaults true everywhere else, so every
	               other caller of damage() keeps the Stage 5 behaviour.

	  ONE property rather than three so an ordinary game pays the same payload cost as
	  $chameleonCalledId above: a single null. Transient - it is rebuilt at each resolution and the
	  persisted form is the CHAM: tag Weapon::fire() appends to $notes.*/
	public ?array $chameleonFake = null;

    function __construct(
        int $id,
        ?string $type, 
        ?int $shooterid, 
        int|string|null $targetid, 
        ?int $weaponid, 
        ?int $calledid, 
        int|float|string|null $turn, 
        int|string|null $firingmode, 
        int|float $needed = 0, 
        int|float $rolled = 0, 
        int|float|null $shots = 1, 
        int $shotshit = 0, 
        int|float|null $intercepted = 0, 
        int|float|string|null $x = 0, 
        int|float|string|null $y =0,
        ?string $damageclass = null,
        int $resolutionOrder = -1
    ){
        $this->id = $id;
        $this->type = $type;
        $this->shooterid = $shooterid;
        $this->targetid = $targetid;
        $this->weaponid = $weaponid;
        $this->calledid = $calledid;
        $this->turn = $turn;
        $this->firingMode = $firingmode;
        $this->needed = $needed;
        $this->rolled = $rolled;
        $this->shots = $shots;
        $this->shotshit = $shotshit;
        $this->intercepted = $intercepted;
        $this->x = $x;
        $this->y = $y;
        $this->damageclass = $damageclass;
        $this->resolutionOrder = $resolutionOrder;
    }

}



class PowerManagementEntry{
    
    public ?int $id = null;
    public ?int $shipid = null;
    public ?int $systemid = null;
    public int|string|null $type = null;
    public ?int $turn = null;
    public $amount;
    public bool $updated = false;
    
    //types: 1:offline 2:boost, 3:overload
    
    function __construct(int $id, ?int $shipid, ?int $systemid, int $type, int|float|null $turn, int $amount){
        $this->id = (int)$id;
        $this->shipid = (int)$shipid;
        $this->systemid = (int)$systemid;
        $this->type = (int)$type;
        $this->turn = (int)$turn;
        $this->amount = (int)$amount;

    }

}


class Ballistic{
    public ?int $fireOrderId = null;
    public ?array $position = null;
    public ?int $id = null;
    public ?int $facing = null;
    public ?array $targetposition = null;
    public ?int $targetid = null;
    public ?int $shooterid = null;
    public ?int $weaponid = null;
    public int|float|null $shots = null;
        
    function __construct(int $id, int $fireid, array $position, ?int $facing, ?array $targetpos, int $targetid, int $shooterid, int $weaponid, int $shots){
        $this->id = (int)$id;
        $this->fireOrderId = (int)$fireid;
        $this->facing = (int)$facing;
        $this->targetid = (int)$targetid;
        $this->shooterid = (int)$shooterid;
        $this->weaponid = (int)$weaponid;
        $this->position = $position;
        $this->targetposition = $targetpos;
        $this->shots = $shots;
        
   }

}


/* additional non-standard information a particular system might need
*/
class IndividualNote{
	public ?int $id = null;
	public ?int $gameid = null;
	public $turn = null;
	public ?int $phase = null;
	public ?int $shipid = null;
	public ?int $systemid = null;
	public int|string|null $notekey = null;
	public int|string|null $notekey_human = null;
	public int|float|string|null $notevalue = null;
    
    function __construct(int $id, ?int $gameid, int|float|null $turn, ?int $phase, ?int $shipid, ?int $systemid, int|string|null $notekey, string $notekey_human, int|float|string|null $notevalue){
        $this->id = $id;
        $this->gameid = $gameid;
        $this->turn = $turn;
        $this->phase = $phase;
        $this->shipid = $shipid;
        $this->systemid = $systemid;
        $this->notekey = $notekey;
        $this->notekey_human = $notekey_human;
        $this->notevalue = $notevalue;
    }

}


?>

<?php declare(strict_types=1);
/* The Dargan as it is meant to be flown: a Strike Cruiser whose ELINT array is a Chameleon Sensor
   Suite, able to disguise the ship as another Centauri vessel.

   Why this is a separate class from Dargan rather than a change to it: games that are already in
   progress on the live server hold ships with phpclass 'Dargan', and those ships were bought and
   deployed as plain ELINT hulls. Retrofitting the suite onto that class would hand every one of
   them a system they did not pay for, mid-game, and system ids are construction-order POSITIONAL
   (see arch_positional_system_id_trap) - so every stored damage row, critical and individual note
   keyed on an id at or after the array would land on the wrong system. Dargan is therefore frozen
   in its original form and retired from the buy list with variantOf = 'NONE'; new purchases get
   this class instead.

   shipClass is deliberately IDENTICAL to the retired hull's. Players buy and name "Dargan Strike
   Cruiser" exactly as before, and the retired class is invisible in the lobby, so there is nothing
   to collide with. Everything the Chameleon machinery keys on is phpclass, not shipClass. */
class DarganChameleon extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 750;
		$this->faction = "Centauri Republic";
        $this->phpclass = "DarganChameleon";
        $this->imagePath = "img/ships/dargan.png";
        $this->shipClass = "Dargan Strike Cruiser";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>12);
		$this->customFighter = array("Rutarian"=>12);
        $this->limited = 10;

	    $this->isd = 2258;

        $this->forwardDefense = 15;
        $this->sideDefense = 16;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

	    $this->notes = 'Chameleon Sensors - ELINT array that can also disguise this ship as another vessel.';
	    $this->notes .= '<br>Rutarian-capable.';

        $this->addPrimarySystem(0, new Reactor(6, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 18, 0, 0));
        $this->addPrimarySystem(2, new ChameleonSensors(6, 20, 4, 10)); //replaces ElintScanner IN PLACE - system ids are construction-order positional, do not move this line
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 12, 2));
	$this->addPrimarySystem(4, new Hangar(6, 14));
        $this->addPrimarySystem(5, new TwinArray(4, 6, 2, 90, 270));


        $this->addFrontSystem(6, new TwinArray(3, 6, 2, 180, 60));
        $this->addFrontSystem(7, new TwinArray(3, 6, 2, 180, 60));
	$this->addFrontSystem(8, new TwinArray(3, 6, 2, 300, 180));
	$this->addFrontSystem(9, new TwinArray(3, 6, 2, 300, 180));
        $this->addFrontSystem(10, new Mattercannon(3, 7, 4, 300, 60));
        $this->addFrontSystem(11, new Thruster(5, 10, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(5, 10, 0, 3, 1));

        $this->addAftSystem(13, new JumpEngine(5, 20, 3, 16));
        $this->addAftSystem(14, new Thruster(4, 8, 0, 3, 2));
	$this->addAftSystem(15, new Thruster(5, 14, 0, 6, 2));
        $this->addAftSystem(16, new Thruster(4, 8, 0, 3, 2));

	$this->addLeftSystem(17, new BattleLaser(3, 6, 6, 240, 0));
	$this->addLeftSystem(18, new Mattercannon(3, 7, 4, 240, 0));
	$this->addLeftSystem(19, new Thruster(5, 15, 0, 5, 3));

	$this->addRightSystem(20, new BattleLaser(3, 6, 6, 0, 120));
	$this->addRightSystem(21, new Mattercannon(3, 7, 4, 0, 120));
	$this->addRightSystem(22, new Thruster(5, 15, 0, 5, 4));




        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 5, 44));
        $this->addAftSystem(24, new Structure( 5, 44));
        $this->addLeftSystem(25, new Structure( 5, 52));
        $this->addRightSystem(26, new Structure( 5, 52));
        $this->addPrimarySystem(28, new Structure( 7, 39));




	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
                    8 => "Structure",
                    10 => "Twin Array",
                    13 => "Chameleon Sensors",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array( //Forward
                    3 => "Thruster",
                    5 => "Matter Cannon",
                    9 => "Twin Array",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array( //Aft
                    7 => "Thruster",
                    12 => "Jump Engine",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array( //Port
                    3 => "Thruster",
                    6 => "Battle Laser",
                    9 => "Matter Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array( //Starboard
                    3 => "Thruster",
                    6 => "Battle Laser",
                    9 => "Matter Cannon",
                    18 => "Structure",
                    20 => "Primary",
            )
        );

    }
}

?>

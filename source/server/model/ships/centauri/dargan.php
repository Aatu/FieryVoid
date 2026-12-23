<?php declare(strict_types=1);
/* RETIRED HULL - do not add to this class, and do not put the Chameleon Sensor Suite back on it.

   This is the original Dargan: an ordinary ELINT Strike Cruiser. The Chameleon version lives in
   darganChameleon.php as class DarganChameleon, and that is what the lobby now offers.

   The split exists so that games ALREADY IN PROGRESS on live are not disturbed. Their ships carry
   phpclass 'Dargan' and were bought as ELINT hulls; system ids are construction-order positional
   (arch_positional_system_id_trap), so swapping the array here would silently re-point every stored
   damage row, critical and individual note from that id onward. variantOf = 'NONE' is the standard
   retirement sentinel - it hides the hull from fleet selection and from the Chameleon disguise
   candidate list (ShipLoader::isLegalDisguiseTarget) without breaking a single existing game. */
class Dargan extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 750;
		$this->faction = "Centauri Republic";
        $this->phpclass = "Dargan";
        $this->variantOf = 'NONE'; //retired: superseded by DarganChameleon. See the note above.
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
	    
	    $this->notes = 'Chameleon Sensors (no effect in game).';
	    $this->notes .= '<br>Rutarian-capable.';

        $this->addPrimarySystem(0, new Reactor(6, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 18, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(6, 20, 4, 10)); //ORIGINAL array - do not change, see the class note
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
                    13 => "ELINT Scanner",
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

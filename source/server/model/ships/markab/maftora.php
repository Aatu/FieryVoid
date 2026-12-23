<?php declare(strict_types=1);
class Maftora extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 475;
        $this->faction = "Markab Theocracy";
        $this->phpclass = "Maftora";
        $this->imagePath = "img/ships/MarkabPatrolShip.png"; //change
        $this->shipClass = "Maftora Police Ship";
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        $this->isd = 2003;
        $this->fighters = array("normal"=>6, "Breaching Pods"=>2);
        $this->variantOf = 'Martoba Patrol Cutter';
        $this->occurence = "uncommon";
        
		$this->enhancementOptionsEnabled[] = 'MARK_FERV'; //To activate Religious Fervor attributes.           

	$this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
	$this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
	$this->addPrimarySystem(2, new Scanner(4, 16, 7, 7));
	$this->addPrimarySystem(3, new Engine(4, 12, 0, 6, 2));
	$this->addPrimarySystem(4, new Hangar(4, 9));
	$this->addPrimarySystem(5, new Thruster(3, 11, 0, 3, 3));
	$this->addPrimarySystem(6, new Thruster(3, 11, 0, 3, 4));
	  
	$this->addFrontSystem(7, new Thruster(3, 8, 0, 2, 1));
	$this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
	$this->addFrontSystem(9, new ScatterGun(4, 0, 0, 180, 360));
	$this->addFrontSystem(10, new ScatterGun(4, 0, 0, 0, 180));
	$this->addFrontSystem(11, new StunBeam(4, 0, 0, 240, 360));
	$this->addFrontSystem(12, new StunBeam(4, 0, 0, 0, 120));
	$this->addFrontSystem(13, new PlasmaWaveTorpedo(4, 0, 0, 300, 60));
	
	$this->addAftSystem(14, new Thruster(3, 10, 0, 3, 2));
	$this->addAftSystem(15, new Thruster(3, 10, 0, 3, 2));
	$this->addAftSystem(16, new ScatterGun(2, 0, 0, 120, 360));
	$this->addAftSystem(17, new ScatterGun(2, 0, 0, 0, 240));	
 
    //0:primary, 1:front, 2:rear, 3:left, 4:right;
    $this->addFrontSystem(18, new Structure(4, 48));
    $this->addAftSystem(19, new Structure(4, 42));
    $this->addPrimarySystem(21, new Structure(4, 42));

    $this->hitChart = array(
        0=> array(
                9 => "Structure",
                11 => "Thruster",
                13 => "Scanner",
                15 => "Engine",
                17 => "Hangar",
                19 => "Reactor",
                20 => "C&C",
        ),
        1=> array(
                4 => "Thruster",
                5 => "Plasma Wave",
                7 => "Stun Beam",
                9 => "Scattergun",
                18 => "Structure",
                20 => "Primary",
        ),
        2=> array(
                6 => "Thruster",
                9 => "Scattergun",
                18 => "Structure",
                20 => "Primary",
        ),
	);


    }
}
?>

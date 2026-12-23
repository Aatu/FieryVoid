<?php declare(strict_types=1);
class kendariUpgraded extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 625;
        $this->faction = "Centauri Republic";
        $this->phpclass = "kendariUpgraded";
        $this->imagePath = "img/ships/kendari.png";
        $this->shipClass = "Kendari Fleet Scout (Upgraded)";	    
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>6);
        $this->limited = 33;
	    $this->isd = 2193;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;    

        $this->iniativebonus = -7;
		$this->critRollMod += 1;
		$this->enhancementOptionsDisabled[] = 'SLUGGISH';
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';

	    $this->notes .= 'Ablated armor';
	    $this->notes .= '<br>Sluggish';
         
        $this->addPrimarySystem(0, new Reactor(6, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 25, 7, 12));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(4, 8));      
		
        $this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(4, 8, 0, 3, 1));        
        $this->addFrontSystem(7, new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(8, new GuardianArray(1, 4, 2, 240, 60));
        $this->addFrontSystem(9, new GuardianArray(1, 4, 2, 300, 120));
	    
        $this->addAftSystem(10, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(11, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(12, new JumpEngine(3, 20, 3, 20));
        $this->addAftSystem(13, new TwinArray(3, 6, 2, 60, 300));
        
		$this->addLeftSystem(14, new Thruster(5, 15, 0, 5, 3));
        $this->addLeftSystem(15, new TwinArray(3, 6, 2, 180, 360));
        
		$this->addRightSystem(16, new Thruster(5, 15, 0, 5, 4));
        $this->addRightSystem(17, new TwinArray(3, 6, 2, 0 , 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 3, 40));
        $this->addAftSystem(19, new Structure( 4, 44));
        $this->addLeftSystem(20, new Structure( 4, 45));
        $this->addRightSystem(21, new Structure( 4, 45));
        $this->addPrimarySystem(23, new Structure( 5, 40));
	    
	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Structure",
			13 => "ELINT Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			6 => "Thruster",
			8 => "Guardian Array",
			10 => "Twin Array",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			7 => "Twin Array",
			12 => "Jump Engine",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			6 => "Thruster",
			9 => "Twin Array",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			6 => "Thruster",
			9 => "Twin Array",
			18 => "Structure",
			20 => "Primary",
		),
	);
	    
    }
}

?>

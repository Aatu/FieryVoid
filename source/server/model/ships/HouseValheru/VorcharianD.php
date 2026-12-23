<?php declare(strict_types=1);
class VorcharianD extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 400;
		$this->faction = "House Valheru";
        $this->phpclass = "VorcharianD";
        $this->imagePath = "img/ships/vorcharian.png";
        $this->shipClass = "Vorcharian D-class";
 		$this->unofficial = true;

	    $this->notes = 'Common variant if part of a House Valheru only force.';
       
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = 40;
         
        $this->addPrimarySystem(0, new Reactor(7, 12, 0, 2));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 20, 4, 8));
        $this->addPrimarySystem(3, new Engine(7, 11, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(6, 2, 2));
		$this->addPrimarySystem(5, new Thruster(5, 15, 0, 5, 3));
		$this->addPrimarySystem(6, new Thruster(5, 15, 0, 5, 4));
		
        $this->addFrontSystem(7, new Thruster(5, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(5, 10, 0, 3, 1));
        $this->addFrontSystem(9, new TwinArray(3, 6, 2, 240, 120));
        $this->addFrontSystem(10, new TwinArray(3, 6, 2, 240, 120));
		$this->addFrontSystem(11, new CustomHeavyMatterCannon(3, 10, 6, 300, 60));
		
        $this->addAftSystem(12, new Thruster(4, 8, 0, 5, 2));
        $this->addAftSystem(13, new Thruster(4, 8, 0, 5, 2));
		$this->addAftSystem(14, new JumpEngine(6, 16, 3, 16));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(15, new Structure( 5, 48));
        $this->addAftSystem(16, new Structure( 4, 44));
        $this->addPrimarySystem(18, new Structure( 6, 28));
		
		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				10 => "Thruster",
				12 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				3 => "Thruster",
				5 => "Heavy Matter Cannon",
				9 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				5 => "Thruster",
				9 => "Jump Engine",
				18 => "Structure",
				20 => "Primary",
			),
		); 
    }
}



?>

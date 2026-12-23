<?php declare(strict_types=1);
class SivrinProposal extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 365;
	$this->faction = "Custom Ships";
        $this->phpclass = "SivrinProposal";
        $this->imagePath = "img/ships/Nexus/velraxSivrin.png";
        $this->shipClass = "PROPOSAL Sivrin Gunship";
	    $this->isd = 2023;
        $this->canvasSize = 95;

		$this->unofficial = true;

        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 6, 6));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(1, 2));
        $this->addAftSystem(5, new Thruster(3, 15, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(4, 20, 0, 8, 2));
		$plasma = new MediumPlasma(3, 5, 3, 300, 60);
		$plasma->addTag("Plasma Weapon");	
		$this->addFrontSystem(7, $plasma);
		

        $this->addLeftSystem(8, new NexusLaserSpear(3, 5, 3, 240, 360));
        $this->addLeftSystem(9, new NexusLaserSpear(3, 5, 3, 240, 360));
        $this->addLeftSystem(10, new NexusTwinIonGun(2, 4, 4, 180, 360));
		$plasma = new MediumPlasma(3, 5, 3, 180, 360);
		$plasma->addTag("Plasma Weapon");	
		$this->addLeftSystem(11, $plasma);
        $this->addLeftSystem(12, new Thruster(3, 12, 0, 4, 3));

        $this->addRightSystem(13, new NexusLaserSpear(3, 5, 3, 0, 120));
        $this->addRightSystem(14, new NexusLaserSpear(3, 5, 3, 0, 120));
        $this->addRightSystem(15, new NexusTwinIonGun(2, 4, 4, 0, 180));
		$plasma = new MediumPlasma(3, 5, 3, 0, 180);
		$plasma->addTag("Plasma Weapon");	
		$this->addRightSystem(16, $plasma);		
        $this->addRightSystem(17, new Thruster(3, 12, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(19, new Structure(3, 50));
        $this->addLeftSystem(20, new Structure(3, 50));
        $this->addRightSystem(21, new Structure(3, 50));
    
            $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
						10 => "1:Medium Plasma Cannon", 
        				12 => "2:Thruster", //small PRIMARY thruster allocation, as it can be hit from the outside too
						13 => "Hangar",
        				15 => "Scanner",
        				17 => "Engine",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				4 => "TAG:Thruster",
        				6 => "Twin Ion Gun",
						9 => "Laser Spear",
						11 => "TAG:Plasma Weapon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "TAG:Thruster",
        				6 => "Twin Ion Gun",
						9 => "Laser Spear",
						11 => "TAG:Plasma Weapon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>

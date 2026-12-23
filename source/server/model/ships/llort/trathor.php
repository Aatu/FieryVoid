<?php declare(strict_types=1);
class Trathor extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 575;
        $this->faction = "Llort";
        $this->phpclass = "Trathor";
        $this->imagePath = "img/ships/LlortTurlisk.png";
        $this->shipClass = "Trathor Assault Carrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>12, "assault shuttles"=>12);
     
        $this->occurence = "rare";
        $this->variantOf = 'Turlisk Jump Carrier';
        $this->isd = 2229;
   
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 20, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(4, 14, 12));
        $this->addPrimarySystem(5, new JumpEngine(4, 15, 5, 24));
  
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 4, 1));
		$hangar = new Hangar(3, 12, 12, 1, 'assault shuttles');
		$hangar->directions = array(1, 5); //port + starboard launch bays — player picks per launch
		$this->addFrontSystem(7, $hangar);  

	$this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new MediumPlasma(4, 5, 3, 240, 60));
        $this->addFrontSystem(10, new MediumPlasma(4, 5, 3, 240, 60));
        $this->addFrontSystem(11, new ScatterGun(3, 8, 3, 270, 90));
        $this->addFrontSystem(12, new ScatterGun(3, 8, 3, 270, 90));
        $this->addFrontSystem(13, new MediumPlasma(4, 5, 3, 300, 120));
        $this->addFrontSystem(14, new MediumPlasma(4, 5, 3, 300, 120));

        $this->addAftSystem(15, new ScatterGun(3, 8, 3, 90, 270));
        $this->addAftSystem(16, new ScatterGun(3, 8, 3, 90, 270));
        $this->addAftSystem(17, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(4, 10, 0, 3, 2));

        $this->addLeftSystem(20, new Thruster(4, 13, 0, 4, 3));
        $this->addLeftSystem(21, new ScatterGun(3, 8, 3, 180, 360));
  
        $this->addRightSystem(22, new Thruster(4, 13, 0, 4, 4));
        $this->addRightSystem(23, new ScatterGun(3, 8, 3, 0, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 5, 42));
        $this->addAftSystem(25, new Structure( 5, 38));
        $this->addLeftSystem(26, new Structure( 5, 56));
        $this->addRightSystem(27, new Structure( 5, 56));
        $this->addPrimarySystem(29, new Structure( 5, 48));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "Jump Engine",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				7 => "Medium Plasma Cannon",
        				9 => "Scattergun",
        				11 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Scattergun",
         				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				5 => "Thruster",
					7 => "Scattergun",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
					7 => "Scattergun",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}

?>

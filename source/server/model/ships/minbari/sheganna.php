<?php declare(strict_types=1);
class Sheganna extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 300;
		$this->faction = "Minbari Federation";
        $this->phpclass = "Sheganna";
        $this->imagePath = "img/ships/sheganna.png";
        $this->shipClass = 'Sheganna OSAT';        
        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 65; 
        $this->isd = 2070;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 7, 2, 8)); 
        $this->addPrimarySystem(3, new Jammer(3, 6, 3));
        $this->addAftSystem(4, new Thruster(4, 7, 0, 0, 2));
        
        $this->addFrontSystem(5, new NeutronLaser(2, 5, 4, 270, 90));
        $this->addFrontSystem(6, new FusionCannon(3, 8, 4, 180, 360));
        $this->addFrontSystem(7, new FusionCannon(3, 8, 4, 270, 90));
        $this->addFrontSystem(8, new FusionCannon(3, 8, 4, 270, 90));
        $this->addFrontSystem(9, new FusionCannon(3, 8, 4, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(11, new Structure(4, 35));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        12 => "2:Thruster",
                        13 => "1:Neutron Laser",
                        15 => "1:Fusion Cannon",
                        17 => "Scanner",
                        19 => "Reactor",
                        20 => "Jammer",
                ),
        );
        
    }
}

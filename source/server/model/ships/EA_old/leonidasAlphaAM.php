<?php declare(strict_types=1);
class LeonidasAlphaAM extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 100;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "LeonidasAlphaAM";
        $this->imagePath = "img/ships/hector.png";
        $this->shipClass = 'Leonidas Satellite (Alpha)';
 		$this->unofficial = 'S'; //HRT design released after AoG demise

	    $this->isd = 2128;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(16); //pass magazine capacity - 12 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 16); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-L

        $this->addFrontSystem(1, new AmmoMissileRackO(3, 0, 0, 270, 90, $ammoMagazine, true));
        $this->addFrontSystem(2, new AmmoMissileRackO(3, 0, 0, 270, 90, $ammoMagazine, true));
        $this->addFrontSystem(3, new LtBlastCannon(2, 4, 1, 180, 360));
        $this->addFrontSystem(4, new LtBlastCannon(2, 4, 1, 0, 360));
        $this->addFrontSystem(5, new LtBlastCannon(2, 4, 1, 0, 180));
        //$this->addPrimarySystem(new InterceptorMkI(2, 4, 1, 0, 360));

        $this->addPrimarySystem(6, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(7, new Reactor(4, 6, 0, 0));
        $this->addPrimarySystem(8, new Scanner(4, 14, 2, 3));   

        $this->addAftSystem(9, new Thruster(2, 6, 0, 0, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(11, new Structure(3, 30));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				11 => "2:Thruster",
				14 => "1:Class-O Missile Rack",
				17 => "1:Light Blast Cannon",
				19 => "Scanner",
				20 => "Reactor",
			),
        );
    }
}
?>

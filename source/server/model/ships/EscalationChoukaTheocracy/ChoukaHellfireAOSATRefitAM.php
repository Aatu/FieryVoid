<?php declare(strict_types=1);
class ChoukaHellfireAOSATRefitAM extends OSAT{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 120;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaHellfireAOSATRefitAM";
        $this->imagePath = "img/ships/EscalationWars/ChoukaHellfireOSAT.png";
        $this->canvasSize = 60;
        $this->shipClass = 'Hellfire-A Defense Satellite (refit)';
			$this->variantOf = "Hellfire-A Defense Satellite";
			$this->occurence = "common";
        
        $this->isd = 1962;
        $this->unofficial = true;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(20); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 20); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H

        $this->addPrimarySystem(1, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(2, new Reactor(3, 6, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 6, 4, 4)); 
        $this->addAftSystem(4, new Thruster(2, 6, 0, 0, 2)); 
        $this->addFrontSystem(5, new MediumPlasma(2, 5, 3, 300, 60)); 
        $this->addFrontSystem(6, new MediumPlasma(2, 5, 3, 300, 60)); 
		$this->addPrimarySystem(7, new AmmoMissileRackS(3, 0, 0, 270, 90, $ammoMagazine, true));
        $this->addFrontSystem(8, new LightLaser(0, 4, 3, 180, 360));
        $this->addFrontSystem(9, new LightLaser(0, 4, 3, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(11, new Structure(3, 24));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
        
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "2:Thruster",
					13 => "1:Medium Plasma Cannon",
					14 => "Class-S Missile Rack",
          			16 => "1:Light Laser",
					18 => "Scanner",
					20 => "Reactor",
			)
		);
    
    
        
    }
}
?>

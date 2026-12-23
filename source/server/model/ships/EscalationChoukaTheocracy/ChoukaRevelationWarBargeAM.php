<?php declare(strict_types=1);
class ChoukaRevelationWarBargeAM extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 225;
        $this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaRevelationWarBargeAM";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRevelation.png";
        $this->shipClass = "Revelation War Barge";
//        $this->variantOf = "Flagellant Armed Freighter";
//        $this->occurence = "common";		
        $this->unofficial = true;
        $this->canvasSize = 75;
        $this->isd = 1943;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = -20;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(32); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 32); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
         
        $this->addPrimarySystem(1, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(2, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 10, 4, 4));
        $this->addPrimarySystem(4, new Engine(3, 10, 0, 6, 2));
        $this->addPrimarySystem(5, new Hangar(3, 4, 1));
        $this->addPrimarySystem(6, new ReloadRack(3, 9));
        $this->addPrimarySystem(7, new Thruster(2, 11, 0, 3, 3));
        $this->addPrimarySystem(8, new Thruster(2, 11, 0, 3, 4));        
        
        $this->addFrontSystem(9, new AmmoMissileRackO(2, 0, 0, 240, 60, $ammoMagazine, false));
        $this->addFrontSystem(10, new AmmoMissileRackO(2, 0, 0, 300, 120, $ammoMagazine, false));
        $this->addFrontSystem(11, new LightPlasma(2, 4, 2, 300, 60));	
        $this->addFrontSystem(12, new EWPointPlasmaGun(1, 3, 2, 180, 360));
        $this->addFrontSystem(13, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addFrontSystem(14, new Thruster(2, 13, 0, 3, 1));

        $this->addAftSystem(15, new AmmoMissileRackO(2, 0, 0, 120, 300, $ammoMagazine, false));
        $this->addAftSystem(16, new AmmoMissileRackO(2, 0, 0, 60, 240, $ammoMagazine, false));
        $this->addAftSystem(17, new EWPointPlasmaGun(1, 3, 2, 180, 360));
        $this->addAftSystem(18, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addAftSystem(19, new Thruster(2, 18, 0, 6, 2));    
       
        $this->addPrimarySystem(21, new Structure(3, 56));

        //d20 hit chart
        $this->hitChart = array(
            0=> array(
                8 => "Thruster",
                11 => "Reload Rack",
                13 => "Scanner",
                15 => "Engine",
                17 => "Hangar",
                19 => "Reactor",
                20 => "C&C",
            ),
            1=> array(
                4 => "Thruster",
                5 => "Light Plasma Cannon",
                7 => "Point Plasma Gun",
                11 => "Class-O Missile Rack",
                17 => "Structure",
                20 => "Primary",
            ),
            2=> array(
                5 => "Thruster",
                7 => "Point Plasma Gun",
                11 => "Class-O Missile Rack",
                17 => "Structure",
                20 => "Primary",
            ),
        );
    }
}
?>

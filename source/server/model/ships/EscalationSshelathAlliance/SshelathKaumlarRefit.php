<?php declare(strict_types=1);
class SshelathKaumlarRefit extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 275;
        $this->faction = "Escalation Wars Sshel'ath Alliance";       
        $this->phpclass = "SshelathKaumlarRefit";
        $this->imagePath = "img/ships/EscalationWars/SshelathKaumlar.png";
        $this->shipClass = "Kaumlar Command Fortress (refit)";
			$this->variantOf = "Kaumlar Command Fortress";
			$this->occurence = "common";
        $this->isd = 1918;
		$this->limited = 33;
		$this->unofficial = true;

		$this->notes = "Immobile";
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;


        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(96); //pass magazine capacity - 60 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 96); //add full load of basic missiles

        $this->addFrontSystem(1, new AmmoMissileRackSO(2, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(2, new AmmoMissileRackSO(2, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(3, new AmmoMissileRackSO(2, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(4, new AmmoMissileRackSO(2, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

		$this->addPrimarySystem(5, new EWDefenseLaser(0, 2, 1, 0, 360));
		$this->addPrimarySystem(6, new EWDefenseLaser(0, 2, 1, 0, 360));
		$this->addPrimarySystem(7, new EWDefenseLaser(0, 2, 1, 0, 360));
		$this->addPrimarySystem(8, new EWDefenseLaser(0, 2, 1, 0, 360));
		$this->addPrimarySystem(9, new EWDefenseLaser(0, 2, 1, 0, 360));
		$this->addPrimarySystem(10, new EWDefenseLaser(0, 2, 1, 0, 360));

        $this->addAftSystem(11, new AmmoMissileRackSO(2, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(12, new AmmoMissileRackSO(2, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(13, new AmmoMissileRackSO(2, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(14, new AmmoMissileRackSO(2, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

        $this->addPrimarySystem(15, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(16, new Reactor(2, 7, 0, 0));
        $this->addPrimarySystem(17, new Scanner(2, 6, 1, 2));   
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(19, new Structure(2, 45));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');

		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        11 => "1:Class-SO Missile Rack",
                        13 => "2:Class-SO Missile Rack",
                        16 => "Defense Laser",
                        18 => "Scanner",
                        20 => "Reactor",
                )
        );
    }
}

?>

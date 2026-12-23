<?php declare(strict_types=1);
class SshelathRiteshRefit extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 70;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathRiteshRefit";
        $this->imagePath = "img/ships/EscalationWars/SshelathRitesh.png";
        $this->shipClass = 'Ritesh OSAT (refit)';
			$this->variantOf = "Ritesh OSAT";
			$this->occurence = "common";
	    $this->isd = 1918;
		$this->unofficial = true;
        $this->canvasSize = 80;
        
        $this->forwardDefense = 7;
        $this->sideDefense = 7;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(24); //pass magazine capacity - 60 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 24); //add full load of basic missiles

        $this->addFrontSystem(1, new AmmoMissileRackSO(2, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(2, new AmmoMissileRackSO(2, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(3, new EWDefenseLaser(0, 2, 1, 0, 360));
		$this->addFrontSystem(4, new EWDefenseLaser(0, 2, 1, 0, 360));
	
        $this->addPrimarySystem(5, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(6, new Reactor(2, 4, 0, 0));
        $this->addPrimarySystem(7, new Scanner(2, 3, 1, 2)); 
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(9, new Structure(2, 20));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
				10 => "Structure",
				13 => "1:Class-SO Missile Rack",
				15 => "1:Defense Laser",
				17 => "Scanner",
				20 => "Reactor",
            )
        );
	    
	    
    }
}

?>

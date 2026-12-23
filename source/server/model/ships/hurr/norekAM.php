<?php declare(strict_types=1);
class norekAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Hurr Republic";
        $this->phpclass = "norekAM";
        $this->imagePath = "img/ships/hurrOrak.png";
        $this->shipClass = "Norek Missile Frigate";
   
        $this->occurence = "uncommon";
        $this->variantOf = 'Orak Frigate';
        $this->isd = 2230;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 30;
		
		
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(60); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 60); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        //$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
		//Hurr developed their missiles from Dilgar tech - they have L,H,F and A missiles (even if only after Dilgar War)
		//they developed P missiles as well (just before Show era), but they remain very rare (tabletop limit of 1 per ship (2 per dedicated missile ship)). I opted to skip these missiles instead. 
		
		
        
        $this->addPrimarySystem(1, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 4, 4));
        $this->addPrimarySystem(4, new Thruster(3, 8, 0, 3, 3));
        $this->addPrimarySystem(5, new Thruster(3, 8, 0, 3, 4));
	$this->addPrimarySystem(6, new Hangar(2, 2, 1));
        
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
	$this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 270, 90));
	$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 270, 90));
		$this->addFrontSystem(11, new AmmoMissileRackS(3, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(12, new AmmoMissileRackS(3, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(13, new AmmoMissileRackS(3, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
        $this->addAftSystem(14, new Thruster(3, 16, 0, 6, 2));
	$this->addAftSystem(15, new Engine(4, 15, 0, 6, 5));
        $this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 90, 270));
        $this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 90, 270));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 5, 42));
        $this->addPrimarySystem(20, new Structure( 5, 45));
        $this->addAftSystem(21, new Structure( 5, 50));
        
        $this->hitChart = array(
        	0=> array(
        		9 => "Structure",
        		12 => "Thruster",
        		15 => "Scanner",
        		16 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		4 => "Thruster",
        		8 => "Class-S Missile Rack",
        		11 => "Standard Particle Beam",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		8 => "Standard Particle Beam",
			13 => "Engine",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        );
    }
}
?>

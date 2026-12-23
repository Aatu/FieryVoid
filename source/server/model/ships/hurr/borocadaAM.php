<?php declare(strict_types=1);
class borocadaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 525;
        $this->faction = "Hurr Republic";
        $this->phpclass = "borocadaAM";
        $this->imagePath = "img/ships/hurrBoroca.png";
        $this->shipClass = "Borocada Particle Gunship";
        $this->shipSizeClass = 3;

        $this->occurence = "rare";
        $this->variantOf = 'Boroca Gunship';
        $this->isd = 2242;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 6;
        $this->rollcost = 4;
        $this->pivotcost = 4;
		
		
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
		
         
        $this->addPrimarySystem(1, new Reactor(4, 25, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 16, 4, 5));
        $this->addPrimarySystem(4, new Hangar(2, 2, 1));
   
        $this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
	$this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new ParticleCannon(4, 8, 7, 300, 0));
        $this->addFrontSystem(8, new ParticleCannon(4, 8, 7, 0, 60));
		$this->addFrontSystem(9, new AmmoMissileRackS(3, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(10, new AmmoMissileRackS(3, 0, 0, 300, 60, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
	$this->addAftSystem(11, new Thruster(3, 16, 0, 4, 2));
	$this->addAftSystem(12, new Thruster(3, 16, 0, 4, 2));
	$this->addAftSystem(13, new Engine(4, 14, 0, 4, 5));
	$this->addAftSystem(14, new Engine(4, 14, 0, 4, 5));
		$this->addAftSystem(15, new AmmoMissileRackS(3, 0, 0, 120, 240, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
                
        $this->addLeftSystem(16, new Thruster(3, 12, 0, 4, 3));
	$this->addLeftSystem(17, new StdParticleBeam(2, 4, 1, 270, 90)); 
	$this->addLeftSystem(18, new StdParticleBeam(2, 4, 1, 270, 90)); 
	$this->addLeftSystem(19, new StdParticleBeam(2, 4, 1, 90, 270)); 
	$this->addLeftSystem(20, new StdParticleBeam(2, 4, 1, 90, 270));  
	
        $this->addRightSystem(21, new Thruster(3, 12, 0, 4, 4));
	$this->addRightSystem(22, new StdParticleBeam(2, 4, 1, 270, 90)); 
	$this->addRightSystem(23, new StdParticleBeam(2, 4, 1, 270, 90)); 
	$this->addRightSystem(24, new StdParticleBeam(2, 4, 1, 90, 270)); 
	$this->addRightSystem(25, new StdParticleBeam(2, 4, 1, 90, 270)); 
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 5, 42));
        $this->addAftSystem(27, new Structure( 5, 50));
        $this->addLeftSystem(28, new Structure( 4, 55));
        $this->addRightSystem(29, new Structure( 4, 55));
        $this->addPrimarySystem(31, new Structure( 5, 55));
        
        $this->hitChart = array(
        		0=> array(
        				12 => "Structure",
        				15 => "Scanner",
        				16 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
                                	8 => "Particle Cannon",
                        		11 => "Class-S Missile Rack",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
                        		8 => "Class-S Missile Rack",
                        		13 => "Engine",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				6 => "Thruster",
                        		10 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
                        		10 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>

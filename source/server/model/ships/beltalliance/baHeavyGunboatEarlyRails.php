<?php declare(strict_types=1);
class BAHeavyGunboatEarlyRails extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 465;
        $this->faction = "Belt Alliance";
        $this->phpclass = "BAHeavyGunboatEarlyRails";
        $this->imagePath = "img/ships/BAHeavyGunboat2.png";
        $this->shipClass = "BA Heavy Gunboat (early)";
			$this->variantOf = 'BA Heavy Gunboat';
			$this->occurence = "common";
        $this->fighters = array("heavy"=>6); //external racks 

        $this->isd = 2213;
        $this->limited = 33;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
      
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 14, 4, 7));
        $this->addPrimarySystem(3, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(4, new Thruster(3, 13, 0, 4, 4));
		$this->addPrimarySystem(5, new Hangar(3, 2, 1));
        $this->addPrimarySystem(6, new LtBlastCannon(3, 4, 1, 240, 60));
        $this->addPrimarySystem(7, new LtBlastCannon(3, 4, 1, 300, 120));        

        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(10, new HvyBlastCannon(3, 6, 4, 300, 60));
		$this->addFrontSystem(11, new MedBlastCannon(3, 5, 2, 270, 90));
        $this->addFrontSystem(12, new BAInterceptorPrototype(3, 4, 1, 270, 90));    
		$this->addFrontSystem(13, new StdParticleBeam(2, 4, 1, 180, 60));
		$this->addFrontSystem(14, new StdParticleBeam(2, 4, 1, 300, 180)); 
        $this->addFrontSystem(15, new FighterRail(4, 3, 3, 0, 'heavy'));        

        $this->addAftSystem(16, new Engine(3, 15, 0, 8, 2));
        $this->addAftSystem(17, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(19, new StdParticleBeam(2, 4, 1, 120, 360));
        $this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 0, 240));
        $this->addAftSystem(21, new BAInterceptorPrototype(3, 4, 1, 90, 270));  
        $this->addAftSystem(22, new FighterRail(4, 3, 3, 0, 'heavy'));            
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 39));
        $this->addPrimarySystem(25, new Structure( 4, 36));
        $this->addAftSystem(26, new Structure( 4, 39));
        
        $this->hitChart = array(
        	0=> array(
        		8 => "Structure",
        		11 => "Thruster",
        		13 => "Light Blast Cannon",
        		15 => "Scanner",
        		16 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		6 => "Thruster",
        		7 => "Heavy Blast Cannon",
        		8 => "Medium Blast Cannon",
        		10 => "Standard Particle Beam",
        		11 => "BA Interceptor Prototype",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		8 => "Standard Particle Beam",
        		10 => "Engine",
        		11 => "BA Interceptor Prototype",
        		18 => "Structure",
        		20 => "Primary",           			
        	),
        );
    }
}
?>

<?php declare(strict_types=1);
class BAEscortCarrierEarlyRails extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 340;
        $this->faction = "Belt Alliance";
        $this->phpclass = "BAEscortCarrierEarlyRails";
        $this->imagePath = "img/ships/BAEscortCarrier2.png";
        $this->shipClass = "BA Escort Carrier (early)";
			$this->occurence = "common";
			$this->variantOf = 'BA Escort Carrier';
        $this->occurence = "common";
        $this->fighters = array("normal"=>12, "heavy"=>12); //"heavy" are external racks

        $this->isd = 2185;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
      
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 9, 2));
        $this->addPrimarySystem(4, new Thruster(4, 15, 0, 5, 3));
        $this->addPrimarySystem(5, new Thruster(4, 15, 0, 5, 4));
		$this->addPrimarySystem(6, new Hangar(4, 14));
        
        $this->addFrontSystem(7, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));
		$this->addFrontSystem(10, new MedBlastCannon(3, 0, 0, 240, 60));
		$this->addFrontSystem(11, new MedBlastCannon(3, 0, 0, 300, 120));
        $this->addFrontSystem(12, new BAInterceptorPrototype(3, 4, 1, 270, 90));    
		$this->addFrontSystem(13, new StdParticleBeam(2, 4, 1, 240, 60));
		$this->addFrontSystem(14, new StdParticleBeam(2, 4, 1, 300, 120)); 
        $this->addFrontSystem(15, new FighterRail(4, 3, 3, 0, 'heavy'));
        $this->addFrontSystem(16, new FighterRail(4, 3, 3, 0, 'heavy'));         

        $this->addAftSystem(17, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 120, 360));
        $this->addAftSystem(21, new StdParticleBeam(2, 4, 1, 0, 240));
        $this->addAftSystem(22, new BAInterceptorPrototype(3, 4, 1, 90, 270)); 
        $this->addAftSystem(23, new FighterRail(4, 3, 3, 0, 'heavy'));
        $this->addAftSystem(24, new FighterRail(4, 3, 3, 0, 'heavy'));          
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 36));
        $this->addPrimarySystem(27, new Structure( 4, 45));
        $this->addAftSystem(28, new Structure( 4, 36));
        
        $this->hitChart = array(
        	0=> array(
        		5 => "Thruster",
        		11 => "Structure",
        		13 => "Engine",
        		15 => "Scanner",
        		17 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		6 => "Thruster",
        		8 => "Medium Blast Cannon",
        		10 => "Standard Particle Beam",
        		11 => "BA Interceptor Prototype",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		8 => "Standard Particle Beam",
        		9 => "BA Interceptor Prototype",
        		18 => "Structure",
        		20 => "Primary",           			
        	),
        );
    }
}
?>

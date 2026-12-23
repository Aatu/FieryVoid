<?php declare(strict_types=1);
class EpimetheusEpsilon extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 560;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "EpimetheusEpsilon";
        $this->imagePath = "img/ships/epimetheus.png";
        $this->shipClass = "Epimetheus Jump Cruiser (Epsilon)";
			$this->variantOf = "Epimetheus Jump Cruiser (Alpha)";
			$this->occurence = "common";
        $this->shipSizeClass = 3;
//			$this->canvasSize = 175; //img has 200px per side
 		$this->unofficial = 'S'; //HRT design released after AoG demise
       
        $this->isd = 2193;

        $this->forwardDefense = 14;
        $this->sideDefense = 15;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;

        $this->addPrimarySystem(0, new Reactor(4, 23, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 6, 4));
        $this->addPrimarySystem(4, new Hangar(4, 2, 2));
        $this->addPrimarySystem(5, new StdParticleBeam(2, 4, 1, 0, 360));
        $this->addPrimarySystem(6, new StdParticleBeam(2, 4, 1, 0, 360));

        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(9, new ParticleCannon(3, 8, 7, 300, 60));
        $this->addFrontSystem(10, new InterceptorMkI(2, 4, 1, 240, 360));
        $this->addFrontSystem(11, new InterceptorMkI(2, 4, 1, 0, 120));

        $this->addAftSystem(12, new Thruster(3, 7, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 7, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 7, 0, 2, 2));
        $this->addAftSystem(15, new JumpEngine(4, 20, 3, 30));
        $this->addAftSystem(16, new InterceptorMkI(2, 4, 1, 90, 270));
        $this->addAftSystem(17, new MediumPlasma(3, 5, 3, 120, 240));

        $this->addLeftSystem(18, new Thruster(3, 11, 0, 3, 3));
		$this->addLeftSystem(19, new Railgun(5, 9, 6, 300, 360));
        $this->addLeftSystem(20, new MediumPlasma(3, 5, 3, 180, 360));

        $this->addRightSystem(21, new Thruster(3, 11, 0, 3, 4));
		$this->addRightSystem(22, new Railgun(5, 9, 6, 0, 60));
        $this->addRightSystem(23, new MediumPlasma(3, 5, 3, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 4, 50));
        $this->addAftSystem(25, new Structure( 3, 36));
        $this->addLeftSystem(26, new Structure( 4, 48));
        $this->addRightSystem(27, new Structure( 4, 48));
        $this->addPrimarySystem(29, new Structure( 4, 40));
		
        $this->hitChart = array(
        	0=> array(
        		10 => "Structure",
        		12 => "Standard Particle Beam",
        		14 => "Scanner",
				16 => "Engine",
        		18 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		5 => "Thruster",
        		7 => "Particle Cannon",
        		10 => "Interceptor I",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		8 => "Medium Plasma Cannon",
        		9 => "Interceptor I",
				12 => "Jump Engine",
        		18 => "Structure",
        		20 => "Primary",           			
        	),
        	3=> array(
        		4 => "Thruster",
        		6 => "Medium Plasma Cannon",
				10 => "Railgun",
        		18 => "Structure",
        		20 => "Primary",           			
        	),			
        	4=> array(
        		4 => "Thruster",
        		6 => "Medium Plasma Cannon",
				10 => "Railgun",
        		18 => "Structure",
        		20 => "Primary",           				
        	),			
		);		
		
    }
}

?>

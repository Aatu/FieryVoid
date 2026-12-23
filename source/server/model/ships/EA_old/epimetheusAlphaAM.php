<?php declare(strict_types=1);
class EpimetheusAlphaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Earth Alliance (Early)";
        $this->phpclass = "EpimetheusAlphaAM";
        $this->imagePath = "img/ships/epimetheus.png";
        $this->shipClass = "Epimetheus Jump Cruiser (Alpha)";
        $this->shipSizeClass = 3;
//			$this->canvasSize = 175; //img has 200px per side
 		$this->unofficial = 'S'; //HRT design released after AoG demise
       
        $this->isd = 2164;

        $this->forwardDefense = 14;
        $this->sideDefense = 15;

        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(16); //pass magazine capacity - 12 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 16); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-L

        $this->addPrimarySystem(1, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 10, 4, 5));
        $this->addPrimarySystem(4, new Engine(4, 11, 0, 5, 4));
        $this->addPrimarySystem(5, new Hangar(4, 2, 2));
        $this->addPrimarySystem(6, new LightParticleBeamShip(2, 2, 1, 0, 360));
        $this->addPrimarySystem(7, new LightParticleBeamShip(2, 2, 1, 0, 360));

        $this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 2, 1));
        $this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addFrontSystem(12, new LightParticleBeamShip(2, 2, 1, 0, 120));

        $this->addAftSystem(13, new Thruster(3, 6, 0, 1, 2));
        $this->addAftSystem(14, new Thruster(3, 7, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 6, 0, 1, 2));
        $this->addAftSystem(16, new JumpEngine(4, 20, 3, 30));
        $this->addAftSystem(17, new LightParticleBeamShip(2, 2, 1, 90, 270));
        $this->addAftSystem(18, new MediumPlasma(3, 5, 3, 120, 240));

        $this->addLeftSystem(19, new Thruster(3, 11, 0, 3, 3));
		$this->addLeftSystem(20, new AmmoMissileRackO(3, 0, 0, 240, 360, $ammoMagazine, false));
        $this->addLeftSystem(21, new MediumPlasma(3, 5, 3, 180, 360));

        $this->addRightSystem(22, new Thruster(3, 11, 0, 3, 4));
		$this->addRightSystem(23, new AmmoMissileRackO(3, 0, 0, 0, 120, $ammoMagazine, false));
        $this->addRightSystem(24, new MediumPlasma(3, 5, 3, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure( 4, 50));
        $this->addAftSystem(26, new Structure( 3, 36));
        $this->addLeftSystem(27, new Structure( 4, 48));
        $this->addRightSystem(28, new Structure( 4, 48));
        $this->addPrimarySystem(30, new Structure( 4, 40));
		
        $this->hitChart = array(
        	0=> array(
        		10 => "Structure",
        		12 => "Light Particle Beam",
        		14 => "Scanner",
				16 => "Engine",
        		18 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		5 => "Thruster",
        		7 => "Medium Plasma Cannon",
        		10 => "Light Particle Beam",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		8 => "Medium Plasma Cannon",
        		9 => "Light Particle Beam",
				12 => "Jump Engine",
        		18 => "Structure",
        		20 => "Primary",           			
        	),
        	3=> array(
        		4 => "Thruster",
        		6 => "Medium Plasma Cannon",
				10 => "Class-O Missile Rack",
        		18 => "Structure",
        		20 => "Primary",           			
        	),			
        	4=> array(
        		4 => "Thruster",
        		6 => "Medium Plasma Cannon",
				10 => "Class-O Missile Rack",
        		18 => "Structure",
        		20 => "Primary",           				
        	),			
		);		
		
    }
}

?>

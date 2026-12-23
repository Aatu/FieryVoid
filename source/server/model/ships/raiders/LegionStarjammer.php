<?php declare(strict_types=1);
class LegionStarjammer extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
  		$this->pointCost = 850;
  		$this->faction = "Raiders";
        $this->phpclass = "LegionStarjammer";
        $this->imagePath = "img/ships/RaiderLegionDragonship.png";
        $this->shipClass = "Legion Starjammer Heavy Cruiser";
			$this->occurence = "uncommon";
			$this->variantOf = "Dragonship";        
		$this->shipSizeClass = 3;
        $this->fighters = array("heavy"=>12);

		$this->notes = "Used only by the Imperial Star Legion";
		$this->notes .= "<br>Provides +5 initiative to friendly Raider units within 5 hexes.";
        
		$this->isd = 2267;

        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;

		$this->iniativebonus = 5;
   
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        //$this->addPrimarySystem(new CnC(5, 16, 0, 1));
		$this->addPrimarySystem(1, new FlagBridge(5, 16, 0, 1, 'ISL Command Bonus', 5,  true, true, true, false));				
        $this->addPrimarySystem(2, new Scanner(5, 17, 5, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(5, 14, 6));
        $this->addPrimarySystem(5, new JumpEngine(5, 15, 4, 24));
  
        $this->addFrontSystem(6, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(4, 15, 0, 4, 1));        
		$this->addFrontSystem(8, new HeavyLaser(4, 8, 6, 300, 60));
        $this->addFrontSystem(9, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addFrontSystem(10, new PlasmaAccelerator(4, 10, 5, 300, 60));
        $this->addFrontSystem(11, new MediumPulse(4, 6, 3, 300, 60));
        $this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 300, 120));
		$this->addFrontSystem(13, new HeavyLaser(4, 8, 6, 300, 60));

        $this->addAftSystem(14, new Thruster(3, 8, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(4, 16, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(4, 16, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(3, 8, 0, 2, 2));
        $this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 120, 300));
        $this->addAftSystem(19, new StdParticleBeam(2, 4, 1, 60, 240));
        
  		$this->addLeftSystem(20, new Thruster(4, 15, 0, 5, 3));
		$this->addLeftSystem(21, new MediumPulse(3, 6, 3, 180, 360));
		$this->addLeftSystem(22, new TwinArray(2, 6, 2, 180, 360));
		
  		$this->addRightSystem(23, new Thruster(4, 15, 0, 5, 4));
  		$this->addRightSystem(24, new MediumPulse(3, 6, 3, 0, 180));
  		$this->addRightSystem(25, new TwinArray(2, 6, 2, 0, 180));
  		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 5, 52));
        $this->addAftSystem(27, new Structure( 4, 52));
        $this->addLeftSystem(28, new Structure( 5, 52));
        $this->addRightSystem(29, new Structure( 5, 52));
        $this->addPrimarySystem(31, new Structure( 5, 55));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				10 => "Jump Engine",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "Medium Pulse Cannon",
        				8 => "Plasma Accelerator",
        				10 => "Heavy Laser",
						12 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				8 => "Thruster",
        				10 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				5 => "Medium Pulse Cannon",
        				7 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				5 => "Medium Pulse Cannon",
        				7 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}

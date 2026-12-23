<?php declare(strict_types=1);
class PalaceShip extends BaseShip{
/*Wolfgang Lackner's ongoing campaign*/
/*MiMaTau Palace Ship, refit ISD 2255*/
/*enormous ship implemented as a capital*/
    
    	function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1100;
        $this->faction = "Custom Ships";
        $this->phpclass = "palaceship";
        $this->shipClass = "Mi'Ma'Tau Palace Ship";
        $this->fighters = array("heavy"=>24); 
        $this->occurence = "unique";
		$this->unofficial = true;
		$this->isd = 2255;
        $this->shipSizeClass = 3; //Enormous is not implemented
        $this->Enormous = true;	
	
        $this->forwardDefense = 19;
        $this->sideDefense = 20;
		$this->iniativebonus = 0;
        $this->imagePath = "img/ships/sakar.png";
        $this->turncost = 2;
        $this->turndelaycost = 2;
        $this->accelcost = 8;
        $this->rollcost = 6;
        $this->pivotcost = 6;
       
        $this->addPrimarySystem(0, new Reactor(6, 36, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 25, 0, 0)); 
        $this->addPrimarySystem(2, new CnC(7, 16, 0, 0)); 
        $this->addPrimarySystem(3, new Scanner(5, 25, 6, 9));
        $this->addPrimarySystem(4, new Engine(5, 36, 0, 12, 3));
		$this->addPrimarySystem(5, new Hangar(5, 12));
		$this->addPrimarySystem(6, new MediumBolter(4, 8, 4, 0, 360));
		$this->addPrimarySystem(7, new TwinArray(3, 6, 2, 0, 360));
        
		$this->addFrontSystem(8, new Thruster(3, 20, 0, 5, 1));
        $this->addFrontSystem(9, new Thruster(3, 20, 0, 5, 1));
		$this->addFrontSystem(10, new Hangar(3, 18));
        $this->addFrontSystem(11, new IonTorpedo(3, 5, 4, 240, 360));
		$this->addFrontSystem(12, new IonTorpedo(3, 5, 4, 300, 60));
		$this->addFrontSystem(13, new IonTorpedo(3, 5, 4, 300, 60));
		$this->addFrontSystem(14, new IonTorpedo(3, 5, 4, 0, 120));
        $this->addFrontSystem(15, new ScatterGun(3, 8, 3, 240, 60));
		$this->addFrontSystem(16, new ScatterGun(3, 8, 3, 300, 120));
		$this->addFrontSystem(17, new StdParticleBeam(2, 4, 1, 240, 60));
		$this->addFrontSystem(18, new StdParticleBeam(2, 4, 1, 300, 120));
		
        $this->addAftSystem(19, new Thruster(4, 16, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(4, 16, 0, 3, 2));
        $this->addAftSystem(21, new Thruster(4, 16, 0, 3, 2));
        $this->addAftSystem(22, new Thruster(4, 16, 0, 3, 2));
		$this->addAftSystem(23, new JumpEngine(5, 32, 6, 20));
		$this->addAftSystem(24, new MediumBolter(3, 8, 4, 120, 240));
		$this->addAftSystem(25, new MediumBolter(3, 8, 4, 120, 240));
		$this->addAftSystem(26, new ScatterGun(3, 8, 3, 120, 300));
		$this->addAftSystem(27, new ScatterGun(3, 8, 3, 60, 240));
		$this->addAftSystem(28, new StdParticleBeam(2, 4, 1, 90, 270));
		
		$this->addLeftSystem(29, new Thruster(4, 30, 0, 8, 3));
        $this->addLeftSystem(30, new MediumBolter(3, 8, 4, 240, 360));
		$this->addLeftSystem(31, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(32, new TwinArray(3, 6, 2, 180, 360));
		$this->addLeftSystem(33, new CargoBay(3, 12));
		
		$this->addRightSystem(34, new Thruster(4, 30, 0, 8, 4));
        $this->addRightSystem(35, new MediumBolter(3, 8, 4, 0, 120));
		$this->addRightSystem(36, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(37, new TwinArray(3, 6, 2, 0, 180));
		$this->addRightSystem(38, new CargoBay(3, 12));
		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(39, new Structure( 4, 110));
        $this->addAftSystem(40, new Structure( 4, 140));
        $this->addLeftSystem(41, new Structure( 4, 120));
        $this->addRightSystem(42, new Structure( 4, 120));
        $this->addPrimarySystem(44, new Structure( 5, 112));
       
		//d20 hit chart
		$this->hitChart = array(
			
			0=> array(
				8 => "Structure",
				9 => "Twin Array",
				10 => "Medium Bolter",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				7 => "Ion Torpedo",
				9 => "Standard Particle Beam",
				10 => "Scattergun",
				12 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				5 => "Thruster",
				7 => "Jump Engine",
				8 => "Standard Particle Beam",
				9 => "Scattergun",
				11 => "Medium Bolter",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				5 => "Thruster",
				8 => "Twin Array",
				10 => "Medium Bolter",
				11 => "Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				5 => "Thruster",
				8 => "Twin Array",
				10 => "Medium Bolter",
				11 => "Cargo Bay",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}

?>

<?php declare(strict_types=1);
class BloodSwordLadyofDarkSouls extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 715;
	$this->faction = "Escalation Wars Blood Sword Raiders";
        $this->phpclass = "BloodSwordLadyofDarkSouls";
        $this->imagePath = "img/ships/EscalationWars/BloodSwordLady.png";
        $this->shipClass = "Lady of Dark Souls";
			$this->variantOf = "Dark Soul Battlecruiser";
			$this->occurence = "unique"; 
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;
		$this->limited = 10;

        $this->fighters = array("normal"=>12, "Breaching Pods"=> 2, "Yacht"=>1); 

	    $this->notes = 'Elite Crew';

		$this->critRollMod -= 1;
		$this->enhancementOptionsDisabled[] = 'ELITE_CREW';
		$this->enhancementOptionsDisabled[] = 'POOR_CREW';
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';

		$this->isd = 1943;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = 15;

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 2));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 15, 3, 7));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 14, 2));
        $this->addPrimarySystem(4, new MediumPlasma(2, 5, 3, 0, 360));
		$this->addPrimarySystem(5, new Hangar(4, 16, 12));
		$this->addPrimarySystem(6, new JumpEngine(4, 15, 4, 19));
		
        $this->addFrontSystem(7, new Thruster(3, 13, 0, 5, 1));
        $this->addFrontSystem(8, new Thruster(3, 13, 0, 5, 1));
		$this->addFrontSystem(9, new EWDualLaserBolt(2, 6, 4, 240, 60));
		$this->addFrontSystem(10, new HeavyPlasma(4, 8, 5, 300, 60));
		$this->addFrontSystem(11, new EWDualLaserBolt(2, 6, 4, 300, 120));

        $this->addAftSystem(12, new Thruster(3, 15, 0, 7, 2));
        $this->addAftSystem(13, new Thruster(3, 15, 0, 7, 2));
        $this->addAftSystem(14, new EWDualLaserBolt(2, 6, 4, 90, 270));
        $this->addAftSystem(15, new MediumPlasma(2, 5, 3, 90, 270));
        $this->addAftSystem(16, new EWDualLaserBolt(2, 6, 4, 90, 270));

        $this->addLeftSystem(17, new EWRoyalLaser(3, 6, 4, 240, 360));
        $this->addLeftSystem(18, new HeavyPlasma(3, 8, 5, 180, 360));
		$this->addLeftSystem(19, new CargoBay(3, 12));
        $this->addLeftSystem(20, new Thruster(3, 15, 0, 6, 3));
		
        $this->addRightSystem(21, new EWRoyalLaser(3, 6, 4, 0, 120));
        $this->addRightSystem(22, new HeavyPlasma(3, 8, 5, 0, 180));
		$this->addRightSystem(23, new CargoBay(3, 12));
        $this->addRightSystem(24, new Thruster(3, 15, 0, 6, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure(4, 48));
        $this->addAftSystem(26, new Structure(4, 48));
        $this->addLeftSystem(27, new Structure(4, 44));
        $this->addRightSystem(28, new Structure(4, 44));
        $this->addPrimarySystem(30, new Structure(4, 50));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "Jump Engine",
					12 => "Medium Plasma Cannon",
					14 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Heavy Plasma Cannon",
					9 => "Dual Laser Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Medium Plasma Cannon",
					10 => "Dual Laser Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "Royal Laser",
					9 => "Heavy Plasma Cannon",
					10 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "Royal Laser",
					9 => "Heavy Plasma Cannon",
					10 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

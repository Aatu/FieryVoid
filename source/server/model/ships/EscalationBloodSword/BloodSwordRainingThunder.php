<?php declare(strict_types=1);
class BloodSwordRainingThunder extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 625;
        $this->faction = "Escalation Wars Blood Sword Raiders";
        $this->phpclass = "BloodSwordRainingThunder";
        $this->imagePath = "img/ships/EscalationWars/BloodSwordThunder.png";
			$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Raining Thunder";
			$this->variantOf = "Firebrand Frigate";
			$this->occurence = "unique"; 
		$this->unofficial = true;
		$this->limited = 33;

        $this->fighters = array("light"=>6);

	    $this->notes = 'Elite Crew';

		$this->critRollMod -= 1;
		$this->enhancementOptionsDisabled[] = 'ELITE_CREW';
		$this->enhancementOptionsDisabled[] = 'POOR_CREW';
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';

        $this->isd = 1934;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 45;
         
        $this->addPrimarySystem(0, new Reactor(4, 17, 0, 2));
        $this->addPrimarySystem(1, new CnC(5, 15, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 7));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(3, 8, 6));
        $this->addPrimarySystem(5, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 4));
      
        $this->addFrontSystem(7, new Thruster(2, 8, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(2, 8, 0, 4, 1));
		$this->addFrontSystem(9, new HeavyPlasma(3, 8, 5, 300, 60));
		$this->addFrontSystem(10, new HeavyPlasma(3, 8, 5, 300, 60));
		$this->addFrontSystem(11, new EWLaserBolt(2, 4, 2, 240, 360));
		$this->addFrontSystem(12, new EWLaserBolt(2, 4, 2, 240, 360));
		$this->addFrontSystem(13, new EWLaserBolt(2, 4, 2, 0, 120));
		$this->addFrontSystem(14, new EWLaserBolt(2, 4, 2, 0, 120));
                
        $this->addAftSystem(15, new Thruster(3, 11, 0, 5, 2));
        $this->addAftSystem(16, new Thruster(3, 11, 0, 5, 2));
		$this->addAftSystem(17, new MediumPlasma(2, 5, 3, 240, 360));
		$this->addAftSystem(18, new MediumPlasma(2, 5, 3, 0, 120));
        $this->addAftSystem(19, new EWLaserBolt(2, 4, 2, 180, 300));
        $this->addAftSystem(20, new EWLaserBolt(2, 4, 2, 60, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 3, 48));
        $this->addAftSystem(22, new Structure( 3, 42));
        $this->addPrimarySystem(24, new Structure( 4, 48));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    11 => "Thruster",
                    13 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    6 => "Heavy Plasma Cannon",
					9 => "Laser Bolt",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Medium Plasma Cannon",
					10 => "Laser Bolt",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>

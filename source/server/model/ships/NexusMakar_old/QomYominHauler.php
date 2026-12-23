<?php declare(strict_types=1);
class QomYominHauler extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 160;
        $this->faction = "Nexus Support Units";
        $this->phpclass = "QomYominHauler";
        $this->imagePath = "img/ships/Nexus/makar_kormu2.png";
		$this->canvasSize = 105; //img has 200px per side
        $this->shipClass = "Makar Kormu Cargo Hauler";
		$this->unofficial = true;
        $this->isd = 1850;

	    $this->notes = '<br>Unreliable Ship:';
 	    $this->notes .= '<br> - Sluggish';
		$this->notes .= '<br>Ramming damage is +33% greater due to large quantities of on board water.';
		$this->enhancementOptionsDisabled[] = 'SLUGGISH';

        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 23;

		//Need this to boost the Qom Yomin ramming factor to account for all of the water on board
		//Qom Yomin manned units typically have a +33% to ram
	    $hitBonus = 0; //there is no bonus to hit
	    $rammingAttack = new RammingAttack(0, 0, 360, 130, $hitBonus, true, 0); //actual damage - NOT calculated, but designed (130)
		$this->addPrimarySystem(0, $rammingAttack);
         
        $this->addPrimarySystem(1, new Reactor(2, 18, 0, 0));
        $this->addPrimarySystem(2, new CnC(2, 9, 0, 0));
        $this->addPrimarySystem(3, new Scanner(2, 10, 3, 5));
        $this->addPrimarySystem(4, new Engine(2, 13, 0, 6, 4));
        $this->addAftSystem(5, new Thruster(1, 13, 0, 6, 1));
        $this->addAftSystem(6, new Thruster(2, 15, 0, 8, 2));
      
        $this->addLeftSystem(7, new Thruster(2, 13, 0, 4, 3));
        $this->addLeftSystem(8, new CargoBay(2, 40));
		$this->addLeftSystem(9, new NexusLightChargeCannon(1, 4, 1, 180, 360));
		$this->addLeftSystem(10, new NexusLightChargeCannon(1, 4, 1, 180, 360));
		$this->addLeftSystem(11, new NexusWaterCaster(1, 4, 1, 180, 360));
		$this->addLeftSystem(12, new Hangar(1, 3, 3));
		
        $this->addRightSystem(13, new Thruster(2, 13, 0, 4, 4));
        $this->addRightSystem(14, new CargoBay(2, 40));
		$this->addRightSystem(15, new NexusLightChargeCannon(1, 4, 1, 0, 180));
		$this->addRightSystem(16, new NexusLightChargeCannon(1, 4, 1, 0, 180));
		$this->addRightSystem(17, new NexusWaterCaster(1, 4, 1, 0, 180));
		$this->addRightSystem(18, new Hangar(1, 3, 3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addLeftSystem(19, new Structure( 3, 35));
        $this->addRightSystem(20, new Structure( 3, 35));
        $this->addPrimarySystem(21, new Structure( 3, 30));
		
        $this->hitChart = array(
            0=> array(
                    10 => "Structure",
                    13 => "2:Thruster",
                    15 => "Scanner",
					17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            3=> array(
                    4 => "Thruster",
                    7 => "Cargo Bay",
                    9 => "Light Charge Cannon",
					11 => "Water Caster",
					12 => "Hangar",
					18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
                    7 => "Cargo Bay",
                    9 => "Light Charge Cannon",
					11 => "Water Caster",
					12 => "Hangar",
					18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>

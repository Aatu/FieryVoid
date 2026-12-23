<?php declare(strict_types=1);
class QomYominAuxDestroyer extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Nexus Makar Federation (early)";
        $this->phpclass = "QomYominAuxDestroyer";
        $this->imagePath = "img/ships/Nexus/makar_sreatormal2.png";
		$this->canvasSize = 105; //img has 200px per side
        $this->shipClass = "Srea Tormal Auxiliary Destroyer";
		$this->unofficial = true;
        $this->isd = 1928;

	    $this->notes = '<br>Unreliable Ship:';
 	    $this->notes .= '<br> - Sluggish';
		$this->notes .= '<br>Ramming damage is +33% greater due to large quantities of on board water.';
		$this->notes .= '<br>Design using the original plasma charge.';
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
         
        $this->addPrimarySystem(1, new Reactor(2, 18, 0, 6));
        $this->addPrimarySystem(2, new CnC(2, 9, 0, 0));
        $this->addPrimarySystem(3, new Scanner(2, 10, 3, 5));
		$this->addFrontSystem(4, new NexusPlasmaCharge(2, 7, 4, 300, 60));
        $this->addPrimarySystem(5, new Engine(2, 13, 0, 4, 4));
        $this->addAftSystem(6, new Thruster(1, 13, 0, 6, 1));
        $this->addAftSystem(7, new Thruster(2, 15, 0, 8, 2));
      
        $this->addLeftSystem(8, new Thruster(2, 13, 0, 6, 3));
		$this->addLeftSystem(9, new EWHeavyRocketLauncher(3, 6, 2, 240, 360));
		$this->addLeftSystem(10, new NexusLightChargeCannon(1, 4, 1, 180, 360));
		$this->addLeftSystem(11, new NexusLightChargeCannon(1, 4, 1, 180, 360));
		$this->addLeftSystem(12, new NexusWaterCaster(1, 4, 1, 180, 360));
		$this->addLeftSystem(13, new Hangar(1, 2, 2));
		
        $this->addRightSystem(14, new Thruster(2, 13, 0, 6, 4));
		$this->addRightSystem(15, new EWHeavyRocketLauncher(3, 6, 2, 0, 120));
		$this->addRightSystem(16, new NexusLightChargeCannon(1, 4, 1, 0, 180));
		$this->addRightSystem(17, new NexusLightChargeCannon(1, 4, 1, 0, 180));
		$this->addRightSystem(18, new NexusWaterCaster(1, 4, 1, 0, 180));
		$this->addRightSystem(19, new Hangar(1, 2, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addLeftSystem(20, new Structure( 3, 35));
        $this->addRightSystem(21, new Structure( 3, 35));
        $this->addPrimarySystem(22, new Structure( 3, 30));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "1:Plasma Charge",
                    13 => "2:Thruster",
                    15 => "Scanner",
					17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            3=> array(
                    5 => "Thruster",
                    7 => "Heavy Rocket Launcher",
                    9 => "Light Charge Cannon",
					11 => "Water Caster",
					12 => "Hangar",
					18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    5 => "Thruster",
                    7 => "Heavy Rocket Launcher",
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

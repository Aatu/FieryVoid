<?php declare(strict_types=1);
class QomYominQortalKyaRail extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 660;
	$this->faction = "Nexus Makar Federation";
        $this->phpclass = "QomYominQortalKyaRail";
        $this->imagePath = "img/ships/Nexus/makar_qortalmoro2.png";
        $this->shipClass = "Qortal Kya Drone Carrier";
			$this->variantOf = "Qortal Moro Explorer (2109)";
			$this->occurence = "common";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; 
		$this->unofficial = true;
        $this->limited = 10;

        $this->fighters = array("normal"=>18);

		$this->isd = 2109;

	    $this->notes = '<br>Unreliable Ship:';
 	    $this->notes .= '<br> - Sluggish';
		$this->notes .= '<br>Ramming damage is +33% greater due to large quantities of on board water.';
		$this->enhancementOptionsDisabled[] = 'SLUGGISH';

        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        $this->iniativebonus = -7;
        
        $this->addPrimarySystem(0, new Reactor(4, 25, 0, 2));
        $this->addPrimarySystem(1, new CnC(4, 20, 0, 0));
 		$this->addPrimarySystem(2, new ELINTScanner(4, 16, 6, 9));
		$this->addPrimarySystem(3, new Hangar(2, 4, 4));
        $this->addPrimarySystem(4, new Engine(4, 23, 0, 6, 3));

		//Need this to boost the Qom Yomin ramming factor to account for all of the water on board
		//Qom Yomin manned units typically have a +33% to ram
	    $hitBonus = 0; //there is no bonus to hit
	    $rammingAttack = new RammingAttack(0, 0, 360, 305, $hitBonus, true, 0); //actual damage - NOT calculated, but designed (60)
		$this->addPrimarySystem(5, $rammingAttack);
		
        $this->addFrontSystem(6, new Thruster(3, 15, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(3, 15, 0, 4, 1));
		$this->addFrontSystem(8, new NexusLightBurstBeam(3, 4, 3, 180, 60));
		$this->addFrontSystem(9, new NexusLightChargeCannon(3, 4, 1, 240, 60));
		$this->addFrontSystem(10, new NexusRAMLauncher(3, 8, 4, 300, 60));
		$this->addFrontSystem(11, new NexusRAMLauncher(3, 8, 4, 300, 60));
		$this->addFrontSystem(12, new NexusLightChargeCannon(3, 4, 1, 300, 120));
		$this->addFrontSystem(13, new NexusLightBurstBeam(3, 4, 3, 300, 180));

        $this->addAftSystem(14, new Thruster(3, 15, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(3, 15, 0, 4, 2));
		$this->addAftSystem(16, new NexusLightChargeCannon(3, 4, 1, 120, 300));
		$this->addAftSystem(17, new JumpEngine(3, 20, 4, 35));
		$this->addAftSystem(18, new NexusLightChargeCannon(3, 4, 1, 60, 240));

		$this->addLeftSystem(19, new Thruster(3, 15, 0, 5, 3));
		$this->addLeftSystem(20, new HKControlNode(3, 10, 2, 2));
		$this->addLeftSystem(21, new NexusLightBurstBeam(3, 4, 3, 180, 360));
		$this->addLeftSystem(22, new NexusWaterCaster(3, 4, 1, 180, 360));
		$this->addLeftSystem(23, new NexusLightChargeCannon(3, 4, 1, 180, 360));
		$this->addLeftSystem(24, new NexusPlasmaCharge(3, 7, 4, 240, 360));
		$this->addLeftSystem(25, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addLeftSystem(26, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addLeftSystem(27, new FighterRail(4, 3, 3, 0, 'normal'));

		$this->addRightSystem(28, new Thruster(3, 15, 0, 5, 4));
		$this->addRightSystem(29, new HKControlNode(3, 10, 2, 2));
		$this->addRightSystem(30, new NexusLightBurstBeam(3, 4, 3, 0, 180));
		$this->addRightSystem(31, new NexusWaterCaster(3, 4, 1, 0, 180));
		$this->addRightSystem(32, new NexusLightChargeCannon(3, 4, 1, 0, 180));
		$this->addRightSystem(33, new NexusPlasmaCharge(3, 7, 4, 0, 120));
		$this->addRightSystem(34, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addRightSystem(35, new FighterRail(4, 3, 3, 0, 'normal'));
		$this->addRightSystem(36, new FighterRail(4, 3, 3, 0, 'normal'));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(37, new Structure(4, 46));
        $this->addAftSystem(38, new Structure(4, 40));
        $this->addLeftSystem(39, new Structure(4, 59));
        $this->addRightSystem(40, new Structure(4, 59));
        $this->addPrimarySystem(41, new Structure(4, 42));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Hangar",
					13 => "ELINT Scanner",
					17 => "Engine",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "RAM Launcher",
					8 => "Light Burst Beam",
					10 => "Light Charge Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Jump Engine",
					10 => "Light Charge Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Plasma Charge",
					7 => "Water Caster",
					8 => "Light Burst Beam",
					9 => "HK Control Node",
					11 => "Light Charge Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Plasma Charge",
					7 => "Water Caster",
					8 => "Light Burst Beam",
					9 => "HK Control Node",
					11 => "Light Charge Cannon",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

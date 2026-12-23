<?php declare(strict_types=1);
class Arquitens extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Star Wars Clone Wars";
        $this->phpclass = "Arquitens";
        $this->imagePath = "img/starwars/ArquitensLightCruiser.png";
		$this->canvasSize = 200; //img has 200px per side
        $this->shipClass = "Republic Arquitens Light Cruiser";
		$this->unofficial = true;
		
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
         
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 10, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 5, 7));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(2, 4));
		$this->addPrimarySystem(5, new JumpEngine(4, 12, 3, 30));
        $this->addPrimarySystem(6, new CWConcussionMissile(3, 6, 0, 240, 360));
        $this->addPrimarySystem(7, new CWConcussionMissile(3, 6, 0, 0, 120));
        $this->addPrimarySystem(8, new Thruster(3, 12, 0, 5, 3));
        $this->addPrimarySystem(9, new Thruster(3, 12, 0, 5, 4));
      
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(12, new EMShield(3,6,0,3,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		$this->addFrontSystem(13, new CWTwinTurbolaser(3, 6, 3, 240, 360));
		$this->addFrontSystem(14, new CWTwinTurbolaser(3, 6, 3, 240, 360));
		$this->addFrontSystem(15, new CWTwinTurbolaser(3, 6, 3, 0, 120));
		$this->addFrontSystem(16, new CWTwinTurbolaser(3, 6, 3, 0, 120));
                
        $this->addAftSystem(17, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(3, 8, 0, 3, 2));
		$this->addAftSystem(20, new EMShield(3,6,0,2,180,360)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
        $this->addAftSystem(21, new CWPointDefenseLaser(2, 4, 1, 180, 360));
        $this->addAftSystem(22, new CWPointDefenseLaser(2, 4, 1, 180, 360));
        $this->addAftSystem(23, new CWPointDefenseLaser(2, 4, 1, 0, 180));
        $this->addAftSystem(24, new CWPointDefenseLaser(2, 4, 1, 0, 180));
		$this->addAftSystem(25, new EMShield(3,6,0,2,0,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 4, 40));
        $this->addAftSystem(27, new Structure( 4, 40));
        $this->addPrimarySystem(29, new Structure( 5, 60));
		
        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
					9 => "Thruster",
					10 => "Jump Engine",
					12 => "Concussion Missile",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
                    8 => "EM Shield",
					11 => "Twin Turbolaser",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    7 => "Thruster",
					10 => "Point Defense Laser",
                    12 => "EM Shield",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>

<?php declare(strict_types=1);
class QoriccReev extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unofficial price change, to get the faction to balanced Tier 2 power level
		
		$this->pointCost = 425;
		$this->faction = "Cascor Commonwealth (reevaluated)";
        $this->phpclass = "QoriccReev";
        $this->imagePath = "img/ships/CascorQorric.png";
        $this->shipClass = "Qoricc Destroyer";
        $this->shipSizeClass = 3;
        $this->isd = 2220;
	    
        $this->fighters = array("medium"=>12, "ultralight"=>12);
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.33;
        $this->accelcost = 5;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 21, 0, 9, 5));
		$this->addPrimarySystem(4, new Hangar(4, 14, 12));
        
        $this->addFrontSystem(5, new Thruster(4, 15, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(4, 15, 0, 3, 1));
        $this->addFrontSystem(7, new DualIonBolter(2, 4, 4, 240, 60));
        $this->addFrontSystem(8, new IonicLaser(3, 6, 4, 300, 60));
        $this->addFrontSystem(9, new DualIonBolter(2, 4, 4, 300, 120));
        
        $this->addAftSystem(10, new Thruster(4, 13, 0, 3, 2));
		$this->addAftSystem(11, new Thruster(4, 13, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(4, 13, 0, 3, 2));
        $this->addAftSystem(13, new Hangar(4, 6, 6, 0, 'ultralight', array(), true)); //aft bay reserved for ultralight fighters only (5th arg); excluded from default-shuttle auto-fill (7th arg) so it stays free for them
        $this->addAftSystem(14, new DualIonBolter(2, 4, 4, 120, 300));
        $this->addAftSystem(15, new DualIonBolter(2, 4, 4, 60, 240));
                
		$this->addLeftSystem(16, new Thruster(4, 20, 0, 5, 3));
        $this->addLeftSystem(17, new IonicLaser(3, 6, 4, 240, 360));
        $this->addLeftSystem(18, new IonicLaser(3, 6, 4, 240, 360));
        
		$this->addRightSystem(19, new Thruster(4, 20, 0, 5, 4));
		$this->addRightSystem(20, new IonicLaser(3, 6, 4, 0, 120));
		$this->addRightSystem(21, new IonicLaser(3, 6, 4, 0, 120));
		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 28));
        $this->addAftSystem(23, new Structure( 4, 28));
        $this->addLeftSystem(24, new Structure( 4, 40));
        $this->addRightSystem(25, new Structure( 4, 40));
        $this->addPrimarySystem(27, new Structure( 4, 48));

        $this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "Scanner",
                        13 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        7 => "Thruster",
                        9 => "Ionic Laser",
                        11 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        7 => "Thruster",
                        9 => "Hangar",
                        11 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        7 => "Ionic Laser",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        7 => "Ionic Laser",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}

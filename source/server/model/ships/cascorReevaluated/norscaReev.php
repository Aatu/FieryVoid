<?php declare(strict_types=1);
class NorscaReev extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unofficial price change, to get the faction to balanced Tier 2 power level
		
		$this->pointCost = 625;
		$this->faction = "Cascor Commonwealth (reevaluated)";
        $this->phpclass = "NorscaReev";
        $this->imagePath = "img/ships/CascorNorsca.png";
        $this->shipClass = "Norsca Battlecruiser";
        $this->shipSizeClass = 3;
        $this->isd = 2220;
	    
        $this->fighters = array("heavy"=>12, "medium"=>12);
        
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 6;
        $this->rollcost = 4;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 7));
        $this->addPrimarySystem(3, new Engine(4, 20, 0, 12, 6));
		$this->addPrimarySystem(4, new Hangar(4, 14));
		$this->addPrimarySystem(5, new IonTorpedo(3, 5, 4, 300, 60));
		$this->addPrimarySystem(6, new IonTorpedo(3, 5, 4, 300, 60));
		
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(9, new RadCannon(4, 8, 6, 300, 60));
        
        $this->addAftSystem(10, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(11, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(4, 8, 0, 3, 2));
        $this->addAftSystem(14, new JumpEngine(4, 16, 4, 24));
        $this->addAftSystem(15, new Hangar(4, 6));
        $this->addAftSystem(16, new Hangar(4, 6));
        $this->addAftSystem(17, new DualIonBolter(2, 4, 4, 120, 300));
        $this->addAftSystem(18, new DualIonBolter(2, 4, 4, 60, 240));
                
		$this->addLeftSystem(19, new Thruster(4, 15, 0, 6, 3));
        $this->addLeftSystem(20, new IonicLaser(3, 6, 4, 240, 360));
        $this->addLeftSystem(21, new IonCannon(3, 6, 4, 240, 360));
        $this->addLeftSystem(22, new DualIonBolter(2, 4, 4, 240, 60));
        
		$this->addRightSystem(23, new Thruster(4, 15, 0, 6, 4));
		$this->addRightSystem(24, new IonicLaser(3, 6, 4, 0, 120));
		$this->addRightSystem(25, new IonCannon(3, 6, 4, 0, 120));
		$this->addRightSystem(26, new DualIonBolter(2, 4, 4, 300, 120));
		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 4, 40));
        $this->addAftSystem(28, new Structure( 4, 40));
        $this->addLeftSystem(29, new Structure( 4, 48));
        $this->addRightSystem(30, new Structure( 4, 48));
        $this->addPrimarySystem(32, new Structure( 4, 60));

        $this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        11 => "Ion Torpedo",
                        13 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
                        7 => "Rad Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Jump Engine",
                        11 => "Hangar",
                        13 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        3 => "Thruster",
                        5 => "Ion Cannon",
                        7 => "Ionic Laser",
                        9 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        3 => "Thruster",
                        5 => "Ion Cannon",
                        7 => "Ionic Laser",
                        9 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}
?>

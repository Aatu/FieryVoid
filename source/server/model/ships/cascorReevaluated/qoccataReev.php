<?php declare(strict_types=1);
class QoccataReev extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unofficial price change, to get the faction to balanced Tier 2 power level
		
		$this->pointCost = 875;
		$this->faction = "Cascor Commonwealth (reevaluated)";
        $this->phpclass = "QoccataReev";
        $this->imagePath = "img/ships/CascorQoccata.png";
        $this->shipClass = "Qoccata Supercarrier";
        $this->shipSizeClass = 3;
        $this->isd = 2231;
        $this->limited = 33;
	    
        $this->fighters = array("heavy"=>24, "medium"=>24, "ultralight"=>24);
        
        $this->forwardDefense = 18;
        $this->sideDefense = 19;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 8;
        $this->rollcost = 6;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 20, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 30, 0, 16, 9));
		$this->addPrimarySystem(4, new Hangar(5, 26, 12, 0, 'heavy')); //primary bay reserved for heavy fighters and shuttles only;
        $this->addFrontSystem(5, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(7, new DualIonBolter(2, 4, 4, 240, 60));
        $this->addFrontSystem(8, new RadCannon(4, 8, 6, 300, 60));
        $this->addFrontSystem(9, new IonTorpedo(3, 5, 4, 300, 60));
        $this->addFrontSystem(10, new RadCannon(4, 8, 6, 300, 60));
        $this->addFrontSystem(11, new DualIonBolter(2, 4, 4, 300, 120));
        
        $this->addAftSystem(12, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(4, 12, 0, 4, 2));
        $this->addAftSystem(16, new JumpEngine(4, 16, 4, 24));
        $this->addAftSystem(17, new Hangar(4, 12, 6, 0, 'medium', array(), true)); //aft bay reserved for medium fighters only (5th arg); excluded from default-shuttle auto-fill (7th arg) so it stays free for them));));
        $this->addAftSystem(18, new Hangar(4, 12, 6, 0, 'medium', array(), true)); //aft bay reserved for medium fighters only (5th arg); excluded from default-shuttle auto-fill (7th arg) so it stays free for them));));
        $this->addAftSystem(19, new IonCannon(3, 6, 4, 180, 300));
        $this->addAftSystem(20, new IonCannon(3, 6, 4, 60, 180));
        $this->addAftSystem(21, new DualIonBolter(2, 4, 4, 120, 300));
        $this->addAftSystem(22, new DualIonBolter(2, 4, 4, 60, 240));
                
        $this->addLeftSystem(23, new IonCannon(3, 6, 4, 240, 360));
        $this->addLeftSystem(24, new IonCannon(3, 6, 4, 240, 360));
		$this->addLeftSystem(25, new IonTorpedo(3, 5, 4, 240, 360));
        $this->addLeftSystem(26, new DualIonBolter(2, 4, 4, 180, 360));
		$this->addLeftSystem(27, new Thruster(4, 20, 0, 8, 3));
		$this->addLeftSystem(28, new Hangar(4, 6, 6, 0, 'ultralight', array(), true)); //reserved for ultralight fighters only (5th arg); excluded from default-shuttle auto-fill (7th arg) so it stays free for them));
        
		$this->addRightSystem(29, new IonCannon(3, 6, 4, 0, 120));
		$this->addRightSystem(30, new IonCannon(3, 6, 4, 0, 120));
		$this->addRightSystem(31, new IonTorpedo(3, 5, 4, 0, 120));
		$this->addRightSystem(32, new DualIonBolter(2, 4, 4, 0, 180));
		$this->addRightSystem(33, new Thruster(4, 20, 0, 8, 4));
		$this->addRightSystem(34, new Hangar(4, 6, 6, 0, 'ultralight', array(), true)); //reserved for ultralight fighters only (5th arg); excluded from default-shuttle auto-fill (7th arg) so it stays free for them));
		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(35, new Structure( 4, 50));
        $this->addAftSystem(36, new Structure( 4, 50));
        $this->addLeftSystem(37, new Structure( 4, 60));
        $this->addRightSystem(38, new Structure( 4, 60));
        $this->addPrimarySystem(40, new Structure( 5, 72));

        $this->hitChart = array(
                0=> array(
                        10 => "Structure",
                        12 => "Scanner",
                        14 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
                        7 => "Rad Cannon",
                        9 => "Dual Ion Bolter",
                        10 => "Ion Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Jump Engine",
                        10 => "Hangar",
                        12 => "Ion Cannon",
                        14 => "Dual Ion Bolter",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        3 => "Thruster",
                        6 => "Ion Cannon",
                        8 => "Ion Torpedo",
                        10 => "Dual Ion Bolter",
                        11 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        3 => "Thruster",
                        6 => "Ion Cannon",
                        8 => "Ion Torpedo",
                        10 => "Dual Ion Bolter",
                        11 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}

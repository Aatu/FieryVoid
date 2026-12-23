<?php declare(strict_types=1);
class Enbrak extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 230;
	$this->faction = "Civilians";
        $this->phpclass = "Enbrak";
        $this->imagePath = "img/ships/brathon.png";
        $this->shipClass = "Brakiri Enbrak Transport";
        $this->shipSizeClass = 3;
		$this->isd = 2199;
		$this->variantOf = 'OBSOLETE';	         
        
		$this->notes = 'Tor-Sikar';//Corporation producing the design
		
        $this->forwardDefense = 15;
        $this->sideDefense = 13;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 6;
        $this->rollcost = 99; //cannot roll
        $this->pivotcost = 99; //cannot pivot
        $this->iniativebonus = -30;
        
        $this->gravitic = true;
	    
		$t1l = new GraviticThruster(4, 10, 0, 3, 1);
		$t3l = new GraviticThruster(3, 13, 0, 3, 3);
		$t2l = new GraviticThruster(3, 10, 0, 3, 2);
	    
		$t1r = new GraviticThruster(4, 10, 0, 3, 1);
		$t4r = new GraviticThruster(3, 13, 0, 3, 4);
		$t2r = new GraviticThruster(3, 10, 0, 3, 2);
	
		$this->addLeftSystem(0, $t1l);
		$this->addLeftSystem(1, $t3l);
		$this->addLeftSystem(2, $t2l);
		$this->addRightSystem(3, $t1r);
		$this->addRightSystem(4, $t4r);
		$this->addRightSystem(5, $t2r);

        $this->addPrimarySystem(6, new Reactor(3, 11, 0, 0));
        $this->addPrimarySystem(7, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(8, new Scanner(3, 16, 2, 3));
        $this->addPrimarySystem(9, new Engine(3, 16, 0, 6, 4));
		$this->addPrimarySystem(10, new Hangar(2, 4, 1));
   
        $this->addFrontSystem(11, new GraviticBolt(2, 5, 2, 240, 60));
        $this->addFrontSystem(12, new GraviticBolt(2, 5, 2, 300, 120));

        $this->addAftSystem(13, new GraviticBolt(2, 5, 2, 120, 300));
        $this->addAftSystem(14, new GraviticBolt(2, 5, 2, 60, 240));
		$this->addAftSystem(15, new CargoBay(1, 30));
		$this->addAftSystem(16, new CargoBay(1, 30));
		
        $this->addLeftSystem(17, new CargoBay(1, 40));

        $this->addRightSystem(18, new CargoBay(1, 40));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure(4, 32));
        $this->addAftSystem(20, new Structure(4, 32));
        $this->addLeftSystem(21, new Structure(4, 40));
        $this->addRightSystem(22, new Structure(4, 40));
        $this->addPrimarySystem(24, new Structure(4, 64));

	$this->hitChart = array(
                0=> array(
                        12 => "Structure",
                        14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Gravitic Bolt",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        4 => "Gravitic Bolt",
						8 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        9 => "Thruster",
						13 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        9 => "Thruster",
						13 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
	    
    }
}
?>

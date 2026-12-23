<?php declare(strict_types=1);
class Lykorai extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 925;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Lykorai";
        $this->imagePath = "img/ships/corumai.png";
        $this->shipClass = "Lykorai Supercarrier";
        $this->shipSizeClass = 3;
        $this->fighters = array("light"=>12, "normal"=>48);
        $this->occurence = "unique"; 
        $this->variantOf = "Corumai Dreadnought";
		
        
		$this->notes = 'Ly-Nakir Industries';//Corporation producing the design
		$this->isd = 2237;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 20;
        
        $this->turncost = 1.25;
        $this->turndelaycost = 1.25;
        $this->accelcost = 5;
        $this->rollcost = 3;
        $this->pivotcost = 5;
        $this->iniativebonus = -10;
        
        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(5, 27, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 8, 8));
        $this->addPrimarySystem(3, new Engine(5, 21, 0, 15, 5));
        $this->addPrimarySystem(4, new JumpEngine(5, 12, 4, 28));
	$this->addPrimarySystem(5, new Hangar(5, 4, 2));
   
        $this->addFrontSystem(6, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addFrontSystem(7, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addFrontSystem(8, new GraviticBolt(3, 5, 2, 300, 120));
        $this->addFrontSystem(9, new GraviticBolt(3, 5, 2, 300, 120));
        $this->addFrontSystem(10, new Hangar(5, 12));
        $this->addFrontSystem(11, new GraviticThruster(5, 15, 0, 4, 1));
        $this->addFrontSystem(12, new GraviticThruster(5, 15, 0, 4, 1));

        $this->addAftSystem(13, new GraviticBolt(3, 5, 2, 180, 0));
        $this->addAftSystem(14, new GraviticBolt(3, 5, 2, 90, 270));
        $this->addAftSystem(15, new GraviticBolt(3, 5, 2, 0, 180));
        $this->addAftSystem(16, new GraviticThruster(5, 10, 0, 4, 2));
        $this->addAftSystem(17, new GraviticThruster(5, 10, 0, 4, 2));
        $this->addAftSystem(18, new GraviticThruster(5, 10, 0, 4, 2));
        $this->addAftSystem(19, new GraviticThruster(5, 10, 0, 4, 2));

        $this->addLeftSystem(20, new Hangar(5, 24, 12));
        $this->addLeftSystem(21, new GraviticThruster(5, 20, 0, 6, 3));
        $this->addLeftSystem(22, new GraviticBolt(3, 5, 2, 180, 0));
        $this->addLeftSystem(23, new GraviticBolt(3, 5, 2, 180, 0));

        $this->addRightSystem(24, new Hangar(5, 24, 12));
        $this->addRightSystem(25, new GraviticThruster(5, 20, 0, 6, 4));
        $this->addRightSystem(26, new GraviticBolt(3, 5, 2, 0, 180));
        $this->addRightSystem(27, new GraviticBolt(3, 5, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure(5, 54));
        $this->addAftSystem(29, new Structure(5, 54));
        $this->addLeftSystem(30, new Structure(5, 68));
        $this->addRightSystem(31, new Structure(5, 68));
        $this->addPrimarySystem(33, new Structure(5, 65));
	    
	$this->hitChart = array(
                0=> array(
                        9 => "Structure",
			11 => "Jump Engine",
                        13 => "Scanner",
                        15 => "Engine",
			16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
			8 => "Gravitic Bolt",
			10 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
			6 => "Thruster",
                        9 => "Gravitic Bolt",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
			7 => "Gravitic Bolt",
                        9 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
			7 => "Gravitic Bolt",
                        9 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}

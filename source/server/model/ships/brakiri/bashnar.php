<?php declare(strict_types=1);
class Bashnar extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 300;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Bashnar";
        $this->imagePath = "img/ships/brathon.png";
        $this->shipClass = "Bashnar Auxiliary Carrier";
        $this->shipSizeClass = 3;
        $this->variantOf = "Brathon Auxiliary Cruiser";
	$this->isd = 2212;
	
		$this->notes = 'Ly-Nakir Industries';//Corporation producing the design
        
        $this->occurence = "uncommon";
        $this->fighters = array("light"=>18);
        
        $this->forwardDefense = 15;
        $this->sideDefense = 13;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->gravitic = true;
	    
	$t1l = new GraviticThruster(4, 10, 0, 3, 1);
	$t3l = new GraviticThruster(3, 13, 0, 3, 3);
        $t2l = new GraviticThruster(3, 10, 0, 3, 2);
	
	//$t1l->displayName = "Retro Thrust";
	//$t3l->displayName = "Port/Stb Thrust";
	//$t2l->displayName = "Main Thrust";
	    
	$t1r = new GraviticThruster(4, 10, 0, 3, 1);
	$t4r = new GraviticThruster(3, 13, 0, 3, 4);
        $t2r = new GraviticThruster(3, 10, 0, 3, 2);
	
	//$t1r->displayName = "Retro Thrust";
	//$t4r->displayName = "Port/Stb Thrust";
	//$t2r->displayName = "Main Thrust";

        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 2));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 16, 2, 4));
        $this->addPrimarySystem(3, new Engine(3, 16, 0, 6, 3));
	$this->addPrimarySystem(4, new Hangar(2, 8));
   
        $this->addFrontSystem(5, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addFrontSystem(6, new GraviticBolt(3, 5, 2, 300, 120));

        $this->addAftSystem(7, new GraviticBolt(3, 5, 2, 120, 300));
        $this->addAftSystem(8, new GraviticBolt(3, 5, 2, 60, 240));

        $this->addFrontSystem(9, $t1l);
        $this->addLeftSystem(10, new Hangar(3, 6));
        $this->addLeftSystem(11, $t3l);
        $this->addAftSystem(12, $t2l);

        $this->addFrontSystem(13, $t1r);
        $this->addRightSystem(14, new Hangar(3, 6));
        $this->addRightSystem(15, $t4r);
        $this->addAftSystem(16, $t2r);
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(17, new Structure(4, 32));
        $this->addAftSystem(18, new Structure(4, 32));
        $this->addLeftSystem(19, new Structure(4, 40));
        $this->addRightSystem(20, new Structure(4, 40));
        $this->addPrimarySystem(22, new Structure(4, 64));
	    
	$this->hitChart = array(
                0=> array(
                        11 => "Structure",
                        13 => "Scanner",
                        15 => "Engine",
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
                        3 => "Gravitic Bolt",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        3 => "1:Thruster",
                        7 => "Thruster",                                                
                        9 => "2:Thruster",
			13 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        3 => "1:Thruster",
                        7 => "Thruster",                                                
                        9 => "2:Thruster",
			13 => "Hangar",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>

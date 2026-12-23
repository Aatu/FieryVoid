<?php declare(strict_types=1);
class BrathonCannon extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 345;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "BrathonCannon";
        $this->imagePath = "img/ships/brathon.png";
        $this->shipClass = "Brathon Auxiliary Cruiser (non-Kam-Lassit)";
        $this->shipSizeClass = 3;
        $this->variantOf = "Brathon Auxiliary Cruiser";
	$this->isd=2230;
        
		$this->notes = 'available all Corporations except Kam-Lassit';//Corporation producing the design
		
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
	
	    /* I am commenting this out - makes thruster recognition in game impossible
	$t1l->displayName = "Retro Thrust";
	$t3l->displayName = "Port/Stb Thrust";
	$t2l->displayName = "Main Thrust";
	*/
	    
	$t1r = new GraviticThruster(4, 10, 0, 3, 1);
	$t4r = new GraviticThruster(3, 13, 0, 3, 4);
    	$t2r = new GraviticThruster(3, 10, 0, 3, 2);
	
	    /* I am commenting this out - makes thruster recognition in game impossible
	$t1r->displayName = "Retro Thrust";
	$t4r->displayName = "Port/Stb Thrust";
	$t2r->displayName = "Main Thrust";
	*/
	
	$this->addFrontSystem(0, $t1l);
    	$this->addLeftSystem(1, $t3l);
    	$this->addAftSystem(2, $t2l);
    	$this->addFrontSystem(3, $t1r);
    	$this->addRightSystem(4, $t4r);
    	$this->addAftSystem(5, $t2r);

        $this->addPrimarySystem(6, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(7, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(8, new Scanner(3, 16, 2, 5));
        $this->addPrimarySystem(9, new Engine(3, 16, 0, 6, 3));
	$this->addPrimarySystem(10, new Hangar(2, 4, 1));
   
        $this->addFrontSystem(11, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addFrontSystem(12, new GraviticBolt(3, 5, 2, 300, 120));

        $this->addAftSystem(13, new GraviticBolt(3, 5, 2, 120, 300));
        $this->addAftSystem(14, new GraviticBolt(3, 5, 2, 60, 240));

        $this->addLeftSystem(15, new GraviticCannon(3, 6, 5, 240, 0));
        
        $this->addRightSystem(16, new GraviticCannon(3, 6, 5, 0, 120));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(17, new Structure(4, 32));
        $this->addAftSystem(18, new Structure(4, 32));
        $this->addLeftSystem(19, new Structure(4, 40));
        $this->addRightSystem(20, new Structure(4, 40));
        $this->addPrimarySystem(22, new Structure(4, 64));
	        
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
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        3 => "1:Thruster",
                        7 => "Thruster",                                                
                        9 => "2:Thruster",
						12 => "Gravitic Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        3 => "1:Thruster",
                        7 => "Thruster",                                                
                        9 => "2:Thruster",
						12 => "Gravitic Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
		/* sadly thrusters need to be combined into one hit location
                3=> array(
                        3 => "Retro Thrust",
			7 => "Port/Stb Thrust",
                        9 => "Main Thrust",
			12 => "Gravitic Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        3 => "Retro Thrust",
			7 => "Port/Stb Thrust",
                        9 => "Main Thrust",
			12 => "Gravitic Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
		*/
        );
    }
}
?>

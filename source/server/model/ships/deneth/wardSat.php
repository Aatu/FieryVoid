<?php declare(strict_types=1);
class wardsat extends OSAT{
    /*Deneth Ward OSAT, Raiders-2*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 210;
	$this->faction = "Deneth Tribes";
        $this->phpclass = "wardsat";
        $this->imagePath = "img/ships/DenethWardOSAT.png";
        $this->canvasSize = 80;
        $this->shipClass = 'Ward Satellite';
        
        //$this->limited = 10;
        //$this->occurence = "rare";
        $this->isd = 2228;
        //$this->unofficial = true;
        
        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;
        
        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));        
        $this->addPrimarySystem(1, new Reactor(5, 7, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 6, 3, 6)); 
        $this->addAftSystem(3, new Thruster(4, 6, 0, 0, 2)); 
        $this->addFrontSystem(4, new AssaultLaser(4, 6, 4, 270, 90)); 
        $this->addFrontSystem(5, new AssaultLaser(4, 6, 4, 270, 90)); 
        $this->addFrontSystem(6, new TwinArray(3, 6, 2, 180, 360));
		$this->addFrontSystem(7, new TwinArray(3, 6, 2, 0, 360));        
		$this->addFrontSystem(8, new TwinArray(3, 6, 2, 0, 180));  
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(10, new Structure(5, 26));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
        
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "2:Thruster",
					14 => "1:Assault Laser",
          			16 => "1:Twin Array",
					18 => "Scanner",
					20 => "Reactor",
			)
		);
    
    
        
    }
}
?>

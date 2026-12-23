<?php declare(strict_types=1);
class Orgolest extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 100;
		$this->faction = "Dilgar Imperium";
        $this->phpclass = "Orgolest";
        $this->imagePath = "img/ships/orgolest.png";
        $this->shipClass = "Orgolest Satellite";
                $this->isd = 2230;
        
        $this->forwardDefense = 8;
        $this->sideDefense = 8;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60; 

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new Reactor(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 4, 2, 4)); 
        $this->addAftSystem(3, new Thruster(2, 4, 0, 0, 2));
        
        $this->addFrontSystem(4, new QuadPulsar(2, 10, 4, 270, 90));
        $this->addFrontSystem(5, new QuadPulsar(2, 10, 4, 270, 90));        
        $this->addFrontSystem(6, new ScatterPulsar(1, 4, 2, 0, 360));
        $this->addFrontSystem(7, new LightLaser(1, 4, 3, 180, 360));
        $this->addFrontSystem(8, new LightLaser(1, 4, 3, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(10, new Structure(2, 25));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
                    10 => "2:Thruster",
		    		13 => "1:Quad Pulsar",
		    		15 => "1:Light Laser",
                    17 => "Scanner",
                    19 => "Reactor",
                    20 => "1:Scatter Pulsar",
            )
        );
        
    }
}
<?php declare(strict_types=1);
class TGan extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 225;
	$this->faction = "Narn Regime";
        $this->phpclass = "TGan";
        $this->imagePath = "img/ships/tgan.png";
        $this->shipClass = "T'Gan Satellite";
	$this->isd = 2242;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 7, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 7, 2, 6)); 
        $this->addAftSystem(3, new Thruster(3, 6, 0, 0, 2));
        
        $this->addFrontSystem(4, new IonTorpedo(3, 5, 4, 270, 90));
        $this->addFrontSystem(5, new EnergyMine(2, 5, 4, 270, 90));
        $this->addFrontSystem(6, new IonTorpedo(3, 5, 4, 270, 90));
        $this->addAftSystem(7, new LightPulse(2, 4, 2, 180, 360));
        $this->addAftSystem(8, new LightPulse(2, 4, 2, 0, 180));
        

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(10, new Structure(4, 33));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
	    
	$this->hitChart = array(
				0=> array(
				9 => "Structure",
				11 => "2:Thruster",
				13 => "1:Ion Torpedo",
				15 => "2:Light Pulse Cannon",
				17 => "Scanner",
				19 => "Reactor",
				20 => "1:Energy Mine",
			),
        );
    }
}

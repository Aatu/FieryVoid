<?php declare(strict_types=1);
class RuqaccReev extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unofficial price change, to get the faction to balanced Tier 2 power level
		
		$this->pointCost = 175;
		$this->faction = "Cascor Commonwealth (reevaluated)";
        $this->phpclass = "RuqaccReev";
        $this->imagePath = "img/ships/CascorRuqaccOSAT.png";
		$this->canvasSize = 200;
        $this->shipClass = "Ruqacc Ion Satellite";
	    $this->isd = 2231;
        
        $this->forwardDefense = 7;
        $this->sideDefense = 7;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addFrontSystem(1, new IonicLaser(2, 0, 0, 270, 90));
        $this->addFrontSystem(2, new IonicLaser(2, 0, 0, 270, 90));
        $this->addFrontSystem(3, new IonTorpedo(2, 5, 4, 270, 90));
        $this->addFrontSystem(4, new IonTorpedo(2, 5, 4, 270, 90));
        $this->addFrontSystem(5, new DualIonBolter(1, 0, 0, 0, 360));
        $this->addPrimarySystem(6, new Reactor(3, 6, 0, 0));
        $this->addPrimarySystem(7, new Scanner(3, 4, 2, 4));   
        $this->addAftSystem(8, new Thruster(2, 4, 0, 0, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(10, new Structure(3, 28));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');

		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "2:Thruster",
                        13 => "1:Ionic Laser",
                        15 => "1:Ion Torpedo",
                        17 => "Scanner",
                        19 => "Reactor",
                        20 => "1:Dual Ion Bolter",
                ),
        );
    }
}

?>

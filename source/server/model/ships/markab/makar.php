<?php declare(strict_types=1);
class Makar extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 225;
		$this->faction = "Markab Theocracy";
        $this->phpclass = "Makar";
        $this->imagePath = "img/ships/MarkabOSAT.png";
        $this->shipClass = "Makar Defense Satellite";
 		$this->canvasSize = 80;
 		       
        $this->forwardDefense = 11;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;
        $this->isd = 2201;

		$this->enhancementOptionsEnabled[] = 'MARK_FERV'; //To activate Religious Fervor attributes.   

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 9, 3, 6));   
        $this->addAftSystem(3, new Thruster(4, 6, 0, 0, 2));
        
        $this->addFrontSystem(4, new PlasmaWaveTorpedo(3, 0, 0, 270, 90));
        $this->addFrontSystem(5, new PlasmaWaveTorpedo(3, 0, 0, 270, 90));
        $this->addFrontSystem(6, new HeavyPlasma(4, 8, 5, 300, 60));
        $this->addAftSystem(7, new ScatterGun(3, 0, 0, 180, 360));
        $this->addAftSystem(8, new ScatterGun(3, 0, 0, 0, 180));      
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(10, new Structure(5, 30));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');

		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                       	11 => "2:Thruster",
                        12 => "1:Heavy Plasma Cannon",
                        14 => "1:Plasma Wave",
                        16 => "2:Scattergun",
                        18 => "Scanner",
                        20 => "Reactor",
                ),
        );
    }
}
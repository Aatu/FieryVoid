<?php declare(strict_types=1);
class AlacanCacarasB extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 100;
		$this->faction = 'Alacan Republic';
        $this->phpclass = "AlacanCacarasB";
        $this->imagePath = "img/ships/AlacanCacaras.png";
			$this->canvasSize = 100; //img has 100px per side
        $this->shipClass = "Cacaras B Defense Satellite";
//		$this->unofficial = true;
		$this->isd = 2202;
        
        $this->forwardDefense = 7;
        $this->sideDefense = 7;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addFrontSystem(0, new LightParticleBeamShip(1, 2, 1, 180, 360));
        $this->addFrontSystem(1, new LaserCutter(2, 6, 4, 270, 90));
        $this->addFrontSystem(2, new LightParticleBeamShip(1, 2, 1, 0, 360));
        $this->addFrontSystem(3, new LaserCutter(2, 6, 4, 270, 90));
        $this->addFrontSystem(4, new LightParticleBeamShip(1, 2, 1, 0, 180));

        $this->addPrimarySystem(5, new OSATCnC(0, 1, 0, 0));	    
        $this->addPrimarySystem(6, new Reactor(3, 4, 0, 0));
        $this->addPrimarySystem(7, new Scanner(3, 3, 2, 4));   
		
		//lack of Thruster is deliberate - Alacan satellites are explicitly described as incapable of turning
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(9, new Structure(4, 20));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
			0=> array(
				10 => "Structure",
				13 => "1:Laser Cutter",
				15 => "1:Light Particle Beam",
				17 => "Scanner",
				20 => "Reactor",
			),
        );
    }
}

?>

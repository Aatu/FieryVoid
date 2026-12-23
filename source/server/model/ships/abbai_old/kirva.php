<?php declare(strict_types=1);
class Kirva extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 225;
	$this->faction = "Abbai Matriarchate (WotCR)";
        $this->phpclass = "Kirva";
        $this->imagePath = "img/ships/AbbaiBochi.png";
        $this->shipClass = 'Kirva Jammer Satellite';
        $this->canvasSize = 200;
        
        $this->occurence = "rare";
        $this->variantOf = 'Bochi Defense Satellite';
        $this->isd = 2025;

        $this->forwardDefense = 8;
        $this->sideDefense = 8;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;
        
        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));        
        $this->addPrimarySystem(1, new Reactor(4, 6, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(4, 6, 2, 5)); 
        $this->addAftSystem(3, new Thruster(4, 5, 0, 0, 2)); 
        $this->addFrontSystem(4, new SensorSpike(3, 0, 0, 270, 90)); 
        $this->addFrontSystem(5, new LightParticleBeamShip(2, 2, 1, 0, 360));
        $this->addFrontSystem(6, new ImpCommJammer(3, 0, 0, 270, 90)); 
        $this->addPrimarySystem(7, new ShieldGenerator(3, 8, 4, 2));
        $this->addAftSystem(8, new GraviticShield(0, 6, 0, 1, 180, 360));
        $this->addAftSystem(9, new GraviticShield(0, 6, 0, 1, 0, 180, 0));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(11, new Structure(4, 25));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');


		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					10 => "2:Thruster",
					11 => "1:Sensor Spike",
					12 => "1:Improved Comm Jammer",
      				13 => "1:Light Particle Beam",
					15 => "2:Gravitic Shield",
					17 => "Elint Scanner",
					19 => "Reactor",
					20 => "Shield Generator",
			)
		);
    
    }
}
?>

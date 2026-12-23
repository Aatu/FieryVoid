<?php declare(strict_types=1);
class ShodromaOSAT extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 300;
		$this->faction = "Drazi Freehold";
        $this->phpclass = "shodromaosat";
        $this->imagePath = "img/ships/drazi/DraziShodroma.png";
        $this->shipClass = 'Shodroma Armed Satellite';
	    $this->isd = 2226;
        $this->canvasSize = 100;	    
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 65;
        
        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));        
        $this->addPrimarySystem(1, new Reactor(4, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 7, 3, 6)); 
        $this->addAftSystem(3, new Thruster(3, 4, 0, 0, 2)); 
        $this->addFrontSystem(4, new HvyParticleCannon(4, 12, 9, 300, 60));
        $this->addFrontSystem(5, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addFrontSystem(6, new StdParticleBeam(2, 4, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(8, new Structure(4, 40));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
	    
	    
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "2:Thruster",
					14 => "1:Heavy Particle Cannon",
					16 => "1:Standard Particle Beam",
					18 => "Scanner",
					20 => "Reactor",
			)
		);
	    
    }
}

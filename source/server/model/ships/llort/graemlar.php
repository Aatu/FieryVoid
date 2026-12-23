<?php declare(strict_types=1);
class Graemlar extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 180;
        $this->faction = "Llort";
        $this->phpclass = "Graemlar";
        $this->imagePath = "img/ships/LlortGraemlar.png";
        $this->shipClass = 'Graemlar Defense Satellite';
        $this->isd = 2223;
		$this->canvasSize = 60;           
        
        $this->forwardDefense = 9;
        $this->sideDefense = 12;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;
     
        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));        
        $this->addPrimarySystem(1, new Reactor(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 6, 2, 5)); 
        $this->addAftSystem(3, new Thruster(4, 7, 0, 0, 2)); 
        
        $this->addFrontSystem(4, new ParticleCannon(3, 8, 7, 300, 60));
        $this->addFrontSystem(5, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addAftSystem(6, new LightParticleBeamShip(2, 2, 1, 120, 300));
        $this->addFrontSystem(7, new ScatterGun(2, 8, 3, 0, 120));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(9, new Structure(5, 35));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
    
    		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "2:Thruster",
					13 => "1:Particle Cannon",
       				14 => "1:Light Particle Beam",
       				15 => "2:Light Particle Beam",
					17 => "Scanner",
					19 => "Reactor",
					20 => "1:Scattergun",
			)
		);

    }

}

?>

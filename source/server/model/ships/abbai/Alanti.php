<?php declare(strict_types=1);
class alanti extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 250; //-25 PV for having no Shield Projector
	$this->faction = "Abbai Matriarchate";
        $this->phpclass = "alanti";
        $this->imagePath = "img/ships/AbbaiAlanti.png";
        $this->shipClass = 'Alanti Defense Satellite';
        $this->canvasSize = 100;    

        $this->isd = 2230;

        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 7, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 9, 3, 7)); 
        $this->addPrimarySystem(3, new ShieldGenerator(3, 8, 2, 2));
		
        $this->addFrontSystem(4, new CombatLaser(3, 0, 0, 270, 90));     
        $this->addFrontSystem(5, new QuadArray(3, 0, 0, 0, 360));
        
        $this->addAftSystem(6, new AbbaiShieldProjector(2, 0, 0, 0, 360, 2));		
        $this->addAftSystem(7, new GraviticShield(0, 6, 0, 2, 0, 360));
        $this->addAftSystem(8, new Particleimpeder(2, 0, 0, 0, 360));
        $this->addAftSystem(9, new Thruster(3, 6, 0, 0, 2)); 

        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;        
        $this->addPrimarySystem(11, new Structure(4, 30));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');


		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					9 => "2:Thruster",
					11 => "1:Combat Laser",
       				12 => "1:Quad Array",
					13 => "2:Gravitic Shield",
					14 => "2:Shield Projector",
					15 => "2:Particle Impeder",
					17 => "Scanner",
					19 => "Reactor",
					20 => "Shield Generator",
			)
		);
    
    }
}
?>

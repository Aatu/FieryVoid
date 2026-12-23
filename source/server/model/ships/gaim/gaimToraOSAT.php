<?php declare(strict_types=1);
class gaimToraOSAT extends OSAT{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 250;
	$this->faction = "Gaim Intelligence";
        $this->phpclass = "gaimToraOSAT";
        $this->imagePath = "img/ships/GaimTora.png";
        $this->canvasSize = 60;
        $this->shipClass = 'Tora Defense Satellite';
        
        $this->isd = 2259;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;
		
        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));		
        $this->addPrimarySystem(1, new Reactor(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 7, 2, 6)); 
        $this->addAftSystem(3, new Thruster(3, 6, 0, 0, 2)); 
		
        $this->addFrontSystem(4, new PacketTorpedo(3, 6, 5, 270, 90)); 
        $this->addFrontSystem(5, new PacketTorpedo(3, 6, 5, 270, 90)); 
        $this->addFrontSystem(6, new ParticleConcentrator(3, 9, 7, 300, 60)); 
        $this->addFrontSystem(7, new ScatterGun(2, 8, 3, 180, 360)); 
        $this->addFrontSystem(8, new ScatterGun(2, 8, 3, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(10, new Structure(4, 30));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
        
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "2:Thruster",
					12 => "1:Particle Concentrator",
					14 => "1:Packet Torpedo",
					16 => "1:Scattergun",
					18 => "Scanner",
					20 => "Reactor",
			)
		);
    
    
        
    }
}
?>

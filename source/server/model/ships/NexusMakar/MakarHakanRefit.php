<?php declare(strict_types=1);
class MakarHakanRefit extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 25*6;
        $this->faction = "Nexus Makar Federation";
        $this->phpclass = "MakarHakanRefit";
        $this->shipClass = "Hakan Assault Shuttle (2112)";
        $this->imagePath = "img/ships/Nexus/makar_kalmet2.png";
		$this->unofficial = true;

        $this->isd = 2049;
        
        $this->forwardDefense = 8;
        $this->sideDefense = 10;
        $this->freethrust = 8;
        $this->offensivebonus = 2;
        $this->jinkinglimit = 4;
        $this->turncost = 0.33;
		$this->turndelay = 0;
        
		$this->hangarRequired = 'assault shuttles'; //for fleet check
        $this->iniativebonus = 45;
        $this->populate();       

        $this->enhancementOptionsEnabled[] = 'EXT_AMMO'; //To enable extra Ammo for main gun.

    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){            
            $armour = array(1, 1, 1, 1);
            $fighter = new Fighter("MakarKalmet", $armour, 8, $this->id);
            $fighter->displayName = "Hakan";
            $fighter->imagePath = "img/ships/Nexus/makar_kalmet2.png";
            $fighter->iconPath = "img/ships/Nexus/makar_kalmet_large2.png";

	        $light = new NexusSmallXrayLaser(300, 60, 3, 1); //$startArc, $endArc, $nrOfShots
	        $fighter->addFrontSystem($light);
			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack			
            
            $this->addSystem($fighter);
        }
    }

}
?>

<?php declare(strict_types=1);
class baGammaFtr extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 60;
		$this->faction = "Belt Alliance";
        $this->phpclass = "baGammaFtr";
        $this->shipClass = "BA Gamma Light Fighters";
		$this->imagePath = "img/ships/BAGamma2.png";
	    $this->isd = 2135;
 		$this->unofficial = true;
        
        $this->forwardDefense = 6;
        $this->sideDefense = 6;
        $this->freethrust = 7;
        $this->offensivebonus = 2;
        $this->jinkinglimit = 10;
        $this->turncost = 0.33;
        
		$this->iniativebonus = 90;
        $this->populate();
    
        //$this->enhancementOptionsEnabled[] = 'EXT_AMMO'; //To enable extra Ammo for main gun.
           
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){
		$armour = array(1, 1, 1, 1);
		$fighter = new Fighter("baGammaFtr", $armour, 7, $this->id);
		$fighter->displayName = "Gamma";
		$fighter->imagePath = "img/ships/BAGamma2.png";
		$fighter->iconPath = "img/ships/BAGamma_large2.png";
			
        $frontGun = new GatlingGunFtr(330, 30, 0);
        $fighter->addFrontSystem($frontGun);
			
		$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
		
		$this->addSystem($fighter);
	}
    }
}


?>

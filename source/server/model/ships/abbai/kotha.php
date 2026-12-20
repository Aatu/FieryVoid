<?php declare(strict_types=1);
class Kotha extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 210;
        $this->faction = "Abbai Matriarchate";
        $this->phpclass = "Kotha";
        $this->shipClass = "Kotha Medium Fighters";
    	$this->imagePath = "img/ships/AbbaiKotha.png";

        $this->isd = 2230; 
       
        $this->forwardDefense = 7;
        $this->sideDefense = 7;
        $this->freethrust = 11;
        $this->offensivebonus = 5;
        $this->jinkinglimit = 8;
        $this->turncost = 0.33;
        $this->iniativebonus = 90;
        $this->notes = "Can deactivate shield to gain extra thrust";
        $this->populate();
    }
    
    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(2, 2, 2, 2); //armor 3 _including shield_!
            $fighter = new Fighter("Kotha", $armour, 9, $this->id);
            $fighter->displayName = "Kotha";
            $fighter->imagePath = "img/ships/AbbaiKotha.png";
            $fighter->iconPath = "img/ships/AbbaiKotha_Large.png";
            $fighter->addFrontSystem(new PairedParticleGun(330, 30, 1));

       	    //Grav Shield Level 1 (may be dropped during Initial Orders for +2 thrust)
            $fighter->addAftSystem(new FtrGravShield(1, 0, 360));
			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
            $this->addSystem($fighter);
        }
    }
}
?>

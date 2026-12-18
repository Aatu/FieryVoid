<?php declare(strict_types=1);
class ZFtrTzymm extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 85*6;
		$this->faction = "Vree Conglomerate";
		$this->phpclass = "ZFtrTzymm";
        $this->shipClass = "Tzymm Heavy Fighters";
        $this->imagePath = "img/ships/VreeTzymm.png";
        
        $this->faction = "Vree Conglomerate";
	    $this->isd = 2210;

        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        $this->freethrust = 8;
        $this->gravitic = true;
        $this->offensivebonus = 5;
        $this->jinkinglimit = 6;
        $this->turncost = 0.33;
        $this->iniativebonus = 16 *5;
        $this->pivotcost = 0;        

        $this->maxFlightSize = 6;//this fighter is partcularly large/tough even for Heavy fighter, limit flight size
        
        $this->populate();
    }

    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(3, 3, 3, 3);
            $fighter = new Fighter("Tzymm", $armour, 17, $this->id);
            $fighter->displayName = "Tzymm";
            $fighter->imagePath = "img/ships/VreeTzymm.png";
            $fighter->iconPath = "img/ships/VreeTzymm_Large.png";
            $fighter->addFrontSystem(new LightAntiprotonGun(330, 30, 2));
            $fighter->addFrontSystem(new LtAntimatterCannon(330, 30));
			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
            $this->addSystem($fighter);
        }
    }
}
?>

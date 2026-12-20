<?php declare(strict_types=1);
class FolshotB extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 186;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "FolshotB";
        $this->shipClass = "Folshot B Light Fighters";
	$this->imagePath = "img/ships/falkosi.png";
	$this->isd = 2195;
        
		$this->notes = 'Ly-Nakir Industries';//Corporation producing the design
        
        $this->forwardDefense = 6;
        $this->sideDefense = 7;
        $this->freethrust = 10;
        $this->offensivebonus = 4;
        $this->jinkinglimit = 10;
        $this->turncost = 0.33;
        $this->iniativebonus = 100;
        
        $this->gravitic = true;
        
        $this->populate();
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(1, 1, 1, 1);
            $fighter = new Fighter("folshotB", $armour, 7, $this->id);
            $fighter->displayName = "Folshot-B";
            $fighter->imagePath = "img/ships/falkosi.png";
            $fighter->iconPath = "img/ships/falkosi_large.png";


            $fighter->addFrontSystem(new UltraLightGraviticBolt(330, 30, 0));

			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			

            $this->addSystem($fighter);

        }
    }
}

?>

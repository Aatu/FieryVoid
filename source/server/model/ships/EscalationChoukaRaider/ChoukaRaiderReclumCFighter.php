<?php declare(strict_types=1);
class ChoukaRaiderReclumCFighter extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 30*6;
        $this->faction = "Escalation Wars Chouka Raider";
        $this->phpclass = "ChoukaRaiderReclumCFighter";
        $this->shipClass = "Reclum-C Light flight";
			$this->variantOf = "Reclum-A Light flight";
			$this->occurence = "common";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRaiderReclum.png";
		$this->unofficial = true;
		
        $this->isd = 1930;
        
        $this->forwardDefense = 6;
        $this->sideDefense = 6;
        $this->freethrust = 10;
        $this->offensivebonus = 4;
        $this->jinkinglimit = 10;
        $this->turncost = 0.33;
		$this->turndelay = 0;
        
        $this->iniativebonus = 100;
        $this->populate();       

    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){            
            $armour = array(2, 0, 1, 1);
            $fighter = new Fighter("ChoukaRaiderReclumCFighter", $armour, 7, $this->id);
            $fighter->displayName = "Reclum-C";
            $fighter->imagePath = "img/ships/EscalationWars/ChoukaRaiderReclum.png";
            $fighter->iconPath = "img/ships/EscalationWars/ChoukaRaiderReclum_Large.png";

			$gun = new LightParticleBeam(330, 30, 1);
			$gun->displayName = "Ultralight Particle Beam";
			$fighter->addFrontSystem($gun);
		
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack			
            
            $this->addSystem($fighter);
        }
    }
}
?>

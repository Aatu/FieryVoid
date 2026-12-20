<?php declare(strict_types=1);
class Rotas extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 240;
	$this->faction = "House Valheru";
	$this->phpclass = "Rotas";
	$this->shipClass = "Rotas Interceptor";
//		$this->variantOf = "Rutarian Strike Fighters";
//		$this->occurence = "common";
	$this->imagePath = "img/ships/Rotas.png";
	$this->unofficial = true;

    $this->notes = 'Only available to House Valheru.';

	$this->forwardDefense = 6;
	$this->sideDefense = 4;
	$this->freethrust = 12;
	$this->offensivebonus = 6;
	$this->jinkinglimit = 8;
	$this->turncost = 0.33;

	$this->isd = 2258;

	$this->iniativebonus = 18*5;
	$this->populate();
    }

    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){

		$armour = array(3, 1, 2, 2);
		$fighter = new Fighter("Rotas", $armour, 11, $this->id);
		$fighter->displayName = "Rotas";
		$fighter->imagePath = "img/ships/Rotas.png";
		$fighter->iconPath = "img/ships/Rotas_large.png";
		
		$fighter->addFrontSystem(new PairedParticleGun(330, 30, 2));

			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack

		$this->addSystem($fighter);

	}


    }

}

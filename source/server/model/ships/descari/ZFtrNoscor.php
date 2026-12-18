<?php declare(strict_types=1);
class ZFtrNoscor extends FighterFlight
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 38 *6;
		$this->faction = "Descari Committees";
		$this->phpclass = "ZFtrNoscor";
		$this->shipClass = "Noscor Medium Fighters";
		$this->imagePath = "img/ships/Descarinoscor.png";
		
		$this->isd = 2217;

		$this->forwardDefense = 7;
		$this->sideDefense = 9;
		$this->freethrust = 9;
		$this->offensivebonus = 3;
		$this->jinkinglimit = 8;
		$this->turncost = 0.33;

		$this->iniativebonus = 18 *5;
		$this->populate();
	}

	public function populate(): void
	{
		$current = count($this->systems);
		$new = $this->flightSize;
		$toAdd = $new - $current;

		for ($i = 0; $i < $toAdd; $i++) {

			$armour = array(1, 1, 2, 2);
			$fighter = new Fighter("ZFtrNoscor", $armour, 10, $this->id);
			$fighter->displayName = "Noscor";
			$fighter->imagePath = "img/ships/Descarinoscor.png";
			$fighter->iconPath = "img/ships/Descarinoscor_large.png";


			$frontGun = new RogolonLtPlasmaGun(330, 30);
			$fighter->addFrontSystem($frontGun);
			
			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
			
			$this->addSystem($fighter);

		}
	}
}


?>
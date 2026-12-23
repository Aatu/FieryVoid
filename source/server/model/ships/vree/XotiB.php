<?php declare(strict_types=1);
class XotiB extends OSAT
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 225;
		$this->faction = "Vree Conglomerate";
		$this->phpclass = "XotiB";
		$this->shipClass = "Xoti Orbital Satellite B";
		$this->imagePath = "img/ships/VreeXoti.png";
	    $this->variantOf = 'Xoti Orbital Satellite A';		
		$this->canvasSize = 80;
		$this->isd = 2260;

		$this->forwardDefense = 9;
		$this->sideDefense = 9;
		
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->accelcost = 0;
		$this->rollcost = 0;
		$this->pivotcost = 0;
		$this->iniativebonus = 12 *5;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));		
		$this->addPrimarySystem(1, new Reactor(4, 9, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 7, 2, 7));
		$this->addAftSystem(3, new Thruster(4, 6, 0, 0, 2));
		$this->addFrontSystem(4, new AntimatterShredder(4, 10, 8, 270, 90));
		$this->addFrontSystem(5, new AntiprotonDefender(2, 4, 3, 180, 360));
		$this->addFrontSystem(6, new AntiprotonDefender(2, 4, 3, 0, 180));
		$this->addFrontSystem(7, new AntiprotonGun(3, 8, 4, 270, 90));
		$this->addFrontSystem(8, new AntiprotonGun(3, 8, 4, 270, 90));


		//0:primary, 1:front, 2:rear, 3:left, 4:right;

		$this->addPrimarySystem(10, new Structure(4, 33));

		//Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');

			$this->hitChart = array(//Vree OSATs actually do NOT use "Weapon" tag on hit chart!
                0=> array(
                        9 => "Structure",
                        11 => "2:Thruster",
						12 => "1:Antimatter Shredder",
						14 => "1:Antiproton Gun",
						16 => "1:Antiproton Defender",
						18 => "Scanner",
                        20 => "Reactor",
                ),
        );

	}

}

?>
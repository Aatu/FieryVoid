<?php declare(strict_types=1);
class LassanRefitReev extends OSAT
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
		$this->pointCost = 215;
        $this->faction = "Yolu Confederation (reevaluated)";
	      	$this->variantOf = "Lamassa Destabilizer OSAT";
	        $this->occurence = "uncommon";
		$this->phpclass = "LassanRefitReev";
		$this->shipClass = "Lassan Super Heavy Disruptor Early OSAT (Refit)";
		$this->imagePath = "img/ships/YoluLamassa.png";
		$this->canvasSize = 80;
		$this->isd = 1800;

		$this->forwardDefense = 7;
		$this->sideDefense = 8;
		
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->accelcost = 0;
		$this->rollcost = 0;
		$this->pivotcost = 0;
		$this->iniativebonus = 12 *5;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));		
		$this->addPrimarySystem(1, new Reactor(6, 9, 0, 0));
		$this->addPrimarySystem(2, new Scanner(6, 7, 3, 8));
		
		$this->addAftSystem(3, new Thruster(6, 7, 0, 0, 2));
		
		$this->addFrontSystem(4, new SuperHeavyMolecularDisruptor(4, 12, 10, 300, 60));
		$this->addFrontSystem(5, new FusionCannon(3, 8, 1, 270, 90));		
		$this->addFrontSystem(6, new SuperHeavyMolecularDisruptor(4, 12, 10, 300, 60));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;

		$this->addPrimarySystem(8, new Structure(6, 25));

		//Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');

			$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        11 => "2:Thruster",
						14 => "1:Super Heavy Molecular Disruptor",
						15 => "1:Fusion Cannon",						
						17 => "Scanner",
                        20 => "Reactor",
                ),
        );

	}

}

?>
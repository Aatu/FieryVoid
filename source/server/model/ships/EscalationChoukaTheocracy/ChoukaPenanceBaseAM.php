<?php declare(strict_types=1);
class ChoukaPenanceBaseAM extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 550;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Escalation Wars Chouka Theocracy";
		$this->phpclass = "ChoukaPenanceBaseAM";
		$this->shipClass = "Penance Military Base";
		$this->imagePath = "img/ships/EscalationWars/ChoukaTemple.png";
		$this->fighters = array("normal"=>12); 

		$this->shipSizeClass = 3; 
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 15;
		$this->sideDefense = 15;

		$this->canvasSize = 170; 
		$this->unofficial = true;

		$this->isd = 1966;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(160); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 160); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H

		$this->addPrimarySystem(1, new Reactor(4, 17, 0, 0));
		$this->addPrimarySystem(2, new CnC(4, 16, 0, 0)); 
		$this->addPrimarySystem(3, new Scanner(4, 12, 6, 6));
		$this->addPrimarySystem(4, new Hangar(4, 16, 6));

		$this->addFrontSystem(5, new EWHeavyPointPlasmaGun(3, 7, 3, 270, 90));
        $this->addFrontSystem(6, new AmmoMissileRackS(3, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(7, new AmmoMissileRackS(3, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(8, new MediumPlasma(3, 5, 3, 270, 90));
		$this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 270, 90));
		//$this->addFrontSystem(new CargoBay(3, 15));
		//$this->addFrontSystem(new CargoBay(3, 15));

			$cargoBay = new CargoBay(3, 15);
			$cargoBay->startArc = 270;
			$cargoBay->endArc = 90;
			$this->addFrontSystem(10, $cargoBay);
			$cargoBay2 = new CargoBay(3, 15);
			$cargoBay2->startArc = 270;
			$cargoBay2->endArc = 90;
			$this->addFrontSystem(11, $cargoBay2);
						
		$this->addAftSystem(12, new EWHeavyPointPlasmaGun(3, 7, 3, 90, 270));
        $this->addAftSystem(13, new AmmoMissileRackS(3, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(14, new AmmoMissileRackS(3, 0, 0, 90, 270, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addAftSystem(15, new MediumPlasma(3, 5, 3, 90, 270));
		$this->addAftSystem(16, new MediumPlasma(3, 5, 3, 90, 270));
		//$this->addAftSystem(new CargoBay(3, 15));
		//$this->addAftSystem(new CargoBay(3, 15));

			$cargoBay = new CargoBay(3, 15);
			$cargoBay->startArc = 90;
			$cargoBay->endArc = 270;
			$this->addAftSystem(17, $cargoBay);
			$cargoBay2 = new CargoBay(3, 15);
			$cargoBay2->startArc = 90;
			$cargoBay2->endArc = 270;
			$this->addAftSystem(18, $cargoBay2);
						
		$this->addLeftSystem(19, new EWHeavyPointPlasmaGun(3, 7, 3, 180, 360));
        $this->addLeftSystem(20, new AmmoMissileRackS(3, 0, 0, 180, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addLeftSystem(21, new AmmoMissileRackS(3, 0, 0, 180, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addLeftSystem(22, new MediumPlasma(3, 5, 3, 180, 360));
		$this->addLeftSystem(23, new MediumPlasma(3, 5, 3, 180, 360));
		//$this->addLeftSystem(new CargoBay(3, 15));
		//$this->addLeftSystem(new CargoBay(3, 15));

			$cargoBay = new CargoBay(3, 15);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 360;
			$this->addLeftSystem(24, $cargoBay);
			$cargoBay2 = new CargoBay(3, 15);
			$cargoBay2->startArc = 180;
			$cargoBay2->endArc = 360;
			$this->addLeftSystem(25, $cargoBay2);
						
		$this->addRightSystem(26, new EWHeavyPointPlasmaGun(3, 7, 3, 0, 180));
        $this->addRightSystem(27, new AmmoMissileRackS(3, 0, 0, 0, 180, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addRightSystem(28, new AmmoMissileRackS(3, 0, 0, 0, 180, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addRightSystem(29, new MediumPlasma(3, 5, 3, 0, 180));
		$this->addRightSystem(30, new MediumPlasma(3, 5, 3, 0, 180));
		//$this->addRightSystem(new CargoBay(3, 15));
		//$this->addRightSystem(new CargoBay(3, 15));

			$cargoBay = new CargoBay(3, 15);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 180;
			$this->addRightSystem(31, $cargoBay);
			$cargoBay2 = new CargoBay(3, 15);
			$cargoBay2->startArc = 0;
			$cargoBay2->endArc = 180;
			$this->addRightSystem(32, $cargoBay2);
						
		/*replaced by TAGed versions!
		$this->addFrontSystem(new Structure( 3, 50));
		$this->addAftSystem(new Structure( 3, 50));
		$this->addLeftSystem(new Structure( 3, 50));
		$this->addRightSystem(new Structure( 3, 50));
		$this->addPrimarySystem(new Structure( 4, 64));
		*/
		$this->addPrimarySystem(34, new Structure( 3, 64));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(35, Structure::createAsOuter(3, 50, 270,90));
		$this->addAftSystem(36, Structure::createAsOuter(3, 50, 90, 270));
		$this->addLeftSystem(37, Structure::createAsOuter(3, 50, 180, 360));
		$this->addRightSystem(38, Structure::createAsOuter(3, 50, 0, 180));

		
		$this->hitChart = array(			
			0=> array(
				10 => "Structure",
				13 => "Scanner",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				3 => "TAG:Medium Plasma Cannon",
				5 => "TAG:Heavy Point Plasma Gun",
				9 => "TAG:Cargo Bay",
				11 => "TAG:Class-S Missile Rack",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				3 => "TAG:Medium Plasma Cannon",
				5 => "TAG:Heavy Point Plasma Gun",
				9 => "TAG:Cargo Bay",
				11 => "TAG:Class-S Missile Rack",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				3 => "TAG:Medium Plasma Cannon",
				5 => "TAG:Heavy Point Plasma Gun",
				9 => "TAG:Cargo Bay",
				11 => "TAG:Class-S Missile Rack",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				3 => "TAG:Medium Plasma Cannon",
				5 => "TAG:Heavy Point Plasma Gun",
				9 => "TAG:Cargo Bay",
				11 => "TAG:Class-S Missile Rack",
				18 => "Structure",
				20 => "Primary",
			),
		);



		
		}
    }
?>

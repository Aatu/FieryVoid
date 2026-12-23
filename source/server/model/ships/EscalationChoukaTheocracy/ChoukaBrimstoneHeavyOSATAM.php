<?php declare(strict_types=1);
class ChoukaBrimstoneHeavyOSATAM extends OSAT
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 350;
		$this->faction = "Escalation Wars Chouka Theocracy";
		$this->phpclass = "ChoukaBrimstoneHeavyOSATAM";
		$this->shipClass = "Brimstone Heavy Orbital Satellite";
        $this->imagePath = "img/ships/EscalationWars/ChoukaHellfireOSAT.png";
        $this->canvasSize = 90;
		$this->isd = 1968;
        $this->unofficial = true;

		$this->forwardDefense = 13;
		$this->sideDefense = 13;
		
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->accelcost = 0;
		$this->rollcost = 0;
		$this->pivotcost = 0;
		$this->iniativebonus = 60;

        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(80); //pass magazine capacity - 20 rounds per launcher, plus reload rack 80
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 80); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H

        $this->addPrimarySystem(1, new OSATCnC(0, 1, 0, 0));		
		$this->addPrimarySystem(2, new Reactor(4, 16, 0, 0));
		$this->addPrimarySystem(3, new Scanner(4, 12, 5, 5));
		$this->addAftSystem(4, new Thruster(2, 10, 0, 0, 2));
        $this->addPrimarySystem(5, new AmmoMissileRackS(3, 0, 0, 240, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(6, new AmmoMissileRackS(3, 0, 0, 240, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
		$this->addFrontSystem(7, new EWTwinLaserCannon(2, 8, 4, 270, 90));
		$this->addFrontSystem(8, new EWTwinLaserCannon(2, 8, 4, 270, 90));
   		$this->addFrontSystem(9, new HeavyPlasma(3, 8, 5, 300, 60)); 
       	$this->addFrontSystem(10, new HeavyPlasma(3, 8, 5, 300, 60)); 
		$this->addAftSystem(11, new EWHeavyPointPlasmaGun(2, 7, 3, 0, 360));
		$this->addAftSystem(12, new EWHeavyPointPlasmaGun(2, 7, 3, 0, 360));
        $this->addPrimarySystem(13, new AmmoMissileRackS(3, 0, 0, 0, 120, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(14, new AmmoMissileRackS(3, 0, 0, 0, 120, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base

		//0:primary, 1:front, 2:rear, 3:left, 4:right;

		$this->addPrimarySystem(16, new Structure(4, 60));

		//Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');

			$this->hitChart = array(
                0=> array(
					6 => "Structure",
					8 => "2:Thruster",
					11 => "1:Heavy Plasma Cannon",
					13 => "1:Twin Laser Cannon",
					15 => "Class-S Missile Rack",
					16 => "2:Heavy Point Plasma Gun",
					18 => "Scanner",
					20 => "Reactor",
                )
        );

	}

}

?>
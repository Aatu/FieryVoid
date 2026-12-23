<?php declare(strict_types=1);
class OrionDeltaAM extends StarBaseSixSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 2400;
		//$this->faction = "Earth Alliance (defenses)";
        $this->faction = "Earth Alliance";       
		$this->phpclass = "OrionDeltaAM";
		$this->shipClass = "Orion Starbase (Delta)";
		$this->fighters = array("heavy"=>36);
		$this->customFighter = array("Thunderbolt"=>36);			
		$this->notes = 'Thunderbolt capable.'; 
		
		$this->occurence = "common";
		$this->variantOf = 'Upgraded Orion Starbase (Epsilon)';
        $this->isd = 2240;

		$this->shipSizeClass = 3;
        $this->Enormous = true;
		$this->iniativebonus = -200;
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 20;
		$this->sideDefense = 20;

		$this->imagePath = "img/ships/orion.png";
		$this->canvasSize = 280;

		$this->locations = array(41, 42, 2, 32, 31, 1);
		$this->hitChart = array(			
			0=> array(
				10 => "Structure",
				12 => "Cargo Bay",
				14 => "Scanner",
				16 => "Class-B Missile Rack",
				17 => "Reactor",
				18 => "Hangar",
				20 => "C&C",
			),
		);


        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(480); //pass magazine capacity - class-B launchers hold 60 rounds each!
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 480); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		$this->enhancementOptionsEnabled[] = 'AMMO_I';//add enhancement options for other missiles - Class-I	    
	    $this->enhancementOptionsEnabled[] = 'AMMO_K';//add enhancement options for other missiles - Class-K   
	    $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
	    $this->enhancementOptionsEnabled[] = 'AMMO_M';//add enhancement options for other missiles - Class-M	    
		$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
		$this->enhancementOptionsEnabled[] = 'AMMO_X';//add enhancement options for other missiles - Class-X	
		$this->enhancementOptionsEnabled[] = 'AMMO_Z';//add enhancement options for other missiles - Class-Z   					
    
		$this->addPrimarySystem(1, new Reactor(6, 20, 0, 0));
		$this->addPrimarySystem(2, new CnC(6, 27, 0, 0)); 
		$this->addPrimarySystem(3, new Scanner(6, 16, 4, 6));
		$this->addPrimarySystem(4, new Scanner(6, 16, 4, 6));
		$this->addPrimarySystem(5, new Hangar(6, 6, 2));
		$this->addPrimarySystem(6, new CargoBay(6, 48));
        $this->addPrimarySystem(7, new AmmoMissileRackB(6, 0, 0, 0, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(8, new AmmoMissileRackB(6, 0, 0, 0, 360, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
    


		$this->addPrimarySystem(10, new Structure( 7, 150));


		$systemId = 11; //the systems this loop adds take ids 11..58, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){

			$min = (0 + ($i*60)) % 360;
			$max = (120 + ($i*60)) % 360;

			$struct = Structure::createAsOuter(4, 100,$min,$max);
			$hangar = new Hangar(4, 6, 6);
			$hangar->startArc = $min;
			$hangar->endArc = $max;
			$subReactor = new SubReactorUniversal(4, 20, 0, 0);
			$subReactor->startArc = $min;
			$subReactor->endArc = $max;

			$systems = array(
				new Railgun(4, 9, 6, $min, $max),
				new HeavyPulse(4, 6, 4, $min, $max),
        new AmmoMissileRackB(4, 0, 0, $min, $max, $ammoMagazine, true), //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
				new InterceptorMKI(4, 4, 1, $min, $max),
				new InterceptorMKI(4, 4, 1, $min, $max),
				$hangar,
				$subReactor,
				$struct
			);


			$loc = $this->locations[$i];

			$this->hitChart[$loc] = array(
				1 => "TAG:Class-B Missile Rack",
				2 => "TAG:Heavy Pulse Cannon",
				3 => "TAG:Railgun",
				5 => "TAG:Interceptor I",
				6 => "TAG:Hangar",
				7 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			);

			foreach ($systems as $system){
				$this->addSystem($systemId++, $system, $loc);
			}
		}
    }
}

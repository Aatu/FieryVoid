<?php declare(strict_types=1);
class OrionBetaAM extends StarBaseSixSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 1500;
        $this->faction = "Earth Alliance (Early)";
		$this->phpclass = "OrionBetaAM";
		$this->shipClass = "Orion Starbase (Beta)";
		$this->fighters = array("heavy"=>36); 
		
		$this->occurence = "common";
		$this->variantOf = 'Orion Starbase (Alpha)';
 		$this->unofficial = 'S'; //HRT design released after AoG demise
        $this->isd = 2190;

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
				16 => "Heavy Plasma Cannon",
				17 => "Hangar",
				18 => "Reactor",
				20 => "C&C",
			),
		);


        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(120); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 120); //add full load of basic missiles
        $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
        $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
        $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F        
        $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
        $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
		//I assume "Old" EA is Dilgar War era, at the latest - so no Minbari War-designed Piercing Missile, Starburst or Multiwarhead.
		
		$this->addPrimarySystem(1, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(2, new CnC(5, 27, 0, 0)); 
		$this->addPrimarySystem(3, new Scanner(5, 16, 4, 6));
		$this->addPrimarySystem(4, new Scanner(5, 16, 4, 6));
		$this->addPrimarySystem(5, new Hangar(5, 6, 2));
		$this->addPrimarySystem(6, new CargoBay(5, 48));
		$this->addPrimarySystem(7, new HeavyPlasma(5, 8, 5, 0, 360));
		$this->addPrimarySystem(8, new HeavyPlasma(5, 8, 5, 0, 360));


		$this->addPrimarySystem(10, new Structure( 5, 150));


		$systemId = 11; //the systems this loop adds take ids 11..58, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){

			$min = (0 + ($i*60)) % 360;
			$max = (120 + ($i*60)) % 360;

			$struct = Structure::createAsOuter(3, 100,$min,$max);
			$hangar = new Hangar(3, 6, 6);
			$hangar->startArc = $min;
			$hangar->endArc = $max;
			$cargo = new CargoBay(3, 12);
			$cargo->startArc = $min;
			$cargo->endArc = $max;			
			$subReactor = new SubReactorUniversal(3, 18, 0, 0);
			$subReactor->startArc = $min;
			$subReactor->endArc = $max;

			$systems = array(
				new Railgun(3, 9, 6, $min, $max),
				new AmmoMissileRackSO(3, 0, 0, $min, $max, $ammoMagazine, true), //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
				new InterceptorMKI(3, 4, 1, $min, $max),
				new StdParticleBeam(3, 4, 1, $min, $max),
				$hangar,
				$subReactor,
				$cargo,
				$struct
			);


			$loc = $this->locations[$i];

			$this->hitChart[$loc] = array(
				1 => "TAG:Class-SO Missile Rack",
				2 => "TAG:Railgun",
				3 => "TAG:Standard Particle Beam",
				4 => "TAG:Interceptor I",
				5 => "TAG:Hangar",
				6 => "TAG:Cargo Bay",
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

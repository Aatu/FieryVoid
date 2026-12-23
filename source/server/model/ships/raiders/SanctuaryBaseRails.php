<?php declare(strict_types=1);
class SanctuaryBaseRails extends StarBaseSixSections{
/*Raider Sanctuary Base: Ships of the Fleet*/
	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);
		$this->pointCost = 600;
		$this->faction = "Raiders";
		$this->phpclass = "SanctuaryBaseRails";
		$this->shipClass = "Sanctuary Base";
		$this->fighters = array("medium"=>12, "heavy"=>36); 
		$this->isd = 2196;

		$this->shipSizeClass = 3; //Enormous units not implemented
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->forwardDefense = 20;
		$this->sideDefense = 20;

		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
        
		$this->imagePath = "img/ships/RaiderTFSFreedomBase.png";
		$this->canvasSize = 280; 

		$this->locations = array(41, 42, 2, 32, 31, 1);

		$this->hitChart = array(			
			0=> array(
				10 => "Structure",
				12 => "Cargo Bay",
				14 => "Scanner",
				16 => "Heavy Plasma Cannon",
				17 => "Reactor",
				18 => "Hangar",
				20 => "C&C",
			),
		);

		$this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 21, 0, 0)); 
		$this->addPrimarySystem(2, new Scanner(5, 16, 4, 6));
		$this->addPrimarySystem(3, new Scanner(5, 16, 4, 6));
		$this->addPrimarySystem(4, new Hangar(5, 12, 6));
		$this->addPrimarySystem(5, new CargoBay(5, 48));
		$this->addPrimarySystem(6, new HeavyPlasma(5, 8, 5, 0, 360));
		$this->addPrimarySystem(7, new HeavyPlasma(5, 8, 5, 0, 360));
		$this->addPrimarySystem(9, new Structure( 5, 90));
		$systemId = 10; //the systems this loop adds take ids 10..57, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){
			$min = (0 + ($i*60)) % 360;
			$max = (120 + ($i*60)) % 360;

			$struct = Structure::createAsOuter(3, 76,$min,$max);
			$hangar = new Hangar(3, 1, 1);
			$hangar->startArc = $min;
			$hangar->endArc = $max;			
			$cargoBay = new CargoBay(3, 36);
			$cargoBay->startArc = $min;
			$cargoBay->endArc = $max;
			$subReactor = new SubReactorUniversal(5, 8, 0, 0);
			$subReactor->startArc = $min;
			$subReactor->endArc = $max;
		

			$systems = array(
				new StdParticleBeam(3, 4, 1, $min, $max),
				new StdParticleBeam(3, 4, 1, $min, $max),
				new FighterRail(3, 3, 3, 0, 'heavy'),
				new FighterRail(3, 3, 3, 0, 'heavy'),					
				$hangar,
				$subReactor,
				$cargoBay,
				$struct
			);
			
			$loc = $this->locations[$i];
			$this->hitChart[$loc] = array(
				3 => "TAG:Standard Particle Beam",
				7 => "TAG:Cargo Bay",
				8 => "TAG:Hangar",
				9 => "TAG:Sub Reactor",
				18 => "Structure",
				20 => "Primary",
			);
			foreach ($systems as $system){
				$this->addSystem($systemId++, $system, $loc);
			}
		}
    }
}

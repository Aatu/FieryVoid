<?php declare(strict_types=1);
class HyachUtaraTor extends StarBaseSixSections{
	public ?ShipSystem $HyachSpecialists = null;
	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 8000;
		$this->faction = "Hyach Gerontocracy";
		$this->phpclass = "HyachUtaraTor";
		$this->shipClass = "Utara Tor Stellar Fortress";
		$this->fighters = array("heavy"=>36); 

        $this->isd = 2216;

		$this->shipSizeClass = 3; //Enormous is not implemented
        $this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 22;
		$this->sideDefense = 22;

		$this->imagePath = "img/ships/HyachUtaraTor.png";
		$this->canvasSize = 280; //Enormous Starbase

		$this->locations = array(41, 42, 2, 32, 31, 1);
		$this->hitChart = array(			
			0=> array(
				10 => "Structure",
				11 => "Interdictor",
				14 => "Computer",
				16 => "Scanner",
				18 => "Reactor",
				20 => "TAG:C&C",
			),
		);

		$this->addPrimarySystem(0, new Reactor(6, 45, 0, 0));
//        $this->addPrimarySystem(new CnC(6, 72, 0, 0));
			$cnc = new CnC(6, 36, 0, 0);
			$cnc->startArc = 0;
			$cnc->endArc = 360;
        $this->addPrimarySystem(1, $cnc);
			$cnc = new SecondaryCnC(6, 36, 0, 0);//all-around by default
			$this->addPrimarySystem(2, $cnc);		
			
		$sensors = new Scanner(6, 36, 6, 12);
			$sensors->markHyach();
			$this->addPrimarySystem(3, $sensors); 
		$sensors = new Scanner(6, 36, 6, 12);
			$sensors->markHyach();
			$this->addPrimarySystem(4, $sensors); 
			
		$this->addPrimarySystem(5, new Interdictor(6, 4, 1, 0, 360));
		$this->addPrimarySystem(6, new Interdictor(6, 4, 1, 0, 360));
		$this->addPrimarySystem(7, new HyachComputer(6, 28, 0, 4));//$armour, $maxhealth, $powerReq, $output			
		$HyachSpecialists = $this->createHyachSpecialists(6); //$specTotal Should be 6 for base, but just setting it to max available (even tho they can't all be used by a base, it means it can get past error message on Turn 1)
			$this->addPrimarySystem(8,  $HyachSpecialists );	


		$this->addPrimarySystem(10, new Structure( 6, 186));

		$systemId = 11; //the systems this loop adds take ids 11..100, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){

			$min = (0 + ($i*60)) % 360;
			$max = (120 + ($i*60)) % 360;

			$struct = Structure::createAsOuter(5, 150,$min,$max);
			$hangar = new Hangar(5, 8, 6);
			$hangar->startArc = $min;
			$hangar->endArc = $max;
			$cargoBay = new CargoBay(5, 36);
			$cargoBay->startArc = $min;
			$cargoBay->endArc = $max;
			$subReactor = new SubReactorUniversal(5, 35, 0, 0);
			$subReactor->startArc = $min;
			$subReactor->endArc = $max;	

			$systems = array(
				//narrowed 60 deg mount: wrap the derived bounds too, or the section whose $max wraps
				//to 0 yields a negative endArc (mathlib::isInArc does not normalise its inputs)
				new SpinalLaser(5, 12, 12, (($min+30) % 360), (($max-30+360) % 360)),
				new BlastLaser(5, 10, 5, $min, $max),
				new BlastLaser(5, 10, 5, $min, $max),
				new Maser(5, 6, 3, $min, $max),
				new Maser(5, 6, 3, $min, $max),
				new MediumLaser(5, 6, 5, $min, $max),
				new MediumLaser(5, 6, 5, $min, $max),
				new MediumLaser(5, 6, 5, $min, $max),
				new MediumLaser(5, 6, 5, $min, $max),
				new Interdictor(5, 4, 1, $min, $max),
				new Interdictor(5, 4, 1, $min, $max),
				$hangar,
				$cargoBay,
				$subReactor,
				$struct //new Structure(5, 150)
			);

			$loc = $this->locations[$i];

			$this->hitChart[$loc] = array(
				1 => "TAG:Spinal Laser",
				2 => "TAG:Blast Laser",
				4 => "TAG:Medium Laser",
				5 => "TAG:Maser",
				6 => "TAG:Interdictor",
				9 => "TAG:Cargo Bay",
				10 => "TAG:Sub Reactor",
				11 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			);

			foreach ($systems as $system){
				$this->addSystem($systemId++, $system, $loc);
			}
		}
    }
}

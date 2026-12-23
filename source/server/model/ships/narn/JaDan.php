<?php declare(strict_types=1);
class JaDan extends SmallStarBaseThreeSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 1500;
		$this->faction = "Narn Regime";
		$this->phpclass = "JaDan";
		$this->shipClass = "Ja'Dan Early Warbase";
		$this->fighters = array("medium"=>18); 

        $this->variantOf = "Ja'Dul Civilian Starbase";
        $this->occurence = "common";        

		$this->isd = 2217;
		$this->shipSizeClass = 3;
        $this->Enormous = true;		
		$this->iniativebonus = -200;
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->forwardDefense = 20;
		$this->sideDefense = 20;
		$this->imagePath = "img/ships/JaDul.png";
		$this->canvasSize = 280;

 		$this->unofficial = 'S'; //Showdowns 10		

		$this->locations = array(1, 4, 3);
		
		$this->hitChart = array(			
			0=> array(
				11 => "Structure",
				13 => "Twin Array",
				16 => "Scanner",
				18 => "Reactor",
				20 => "C&C",
			),
		);

		$this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 21, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 16, 3, 7));
		$this->addPrimarySystem(3, new Scanner(5, 16, 3, 7));		
		$this->addPrimarySystem(4, new TwinArray(5, 6, 2, 0, 360));
		$this->addPrimarySystem(5, new TwinArray(5, 6, 2, 0, 360));		
		$this->addPrimarySystem(6, new TwinArray(5, 6, 2, 0, 360));	
		
		$this->addPrimarySystem(8, new Structure(5, 130));


		$systemId = 9; //the systems this loop adds take ids 9..38, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){

			$min = (300 + ($i*120)) % 360;
			$max = (60 + ($i*120)) % 360;


			/*some systems need pre-definition to have arcs set for TAGs!*/
			$struct = Structure::createAsOuter(3, 130,$min,$max);
			$cargoBay = new CargoBay(3, 24);
			$cargoBay->startArc = $min;
			$cargoBay->endArc = $max;
			$subReactor = new SubReactorUniversal(3, 20, 0, 0);
			$subReactor->startArc = $min;
			$subReactor->endArc = $max;
			$hangar = new Hangar(3, 7, 6);
			$hangar->startArc = $min;
			$hangar->endArc = $max;

			$systems = array(
				new ImperialLaser(3, 8, 5, $min, $max),
				new HeavyPlasma(3, 8, 5, $min, $max),
				new HeavyPlasma(3, 8, 5, $min, $max),
				new TwinArray(3, 6, 2, $min, $max),
				new TwinArray(3, 6, 2, $min, $max),
				new TwinArray(3, 6, 2, $min, $max),												
				$subReactor,
				$cargoBay,
				$hangar,
				$struct
			);


			$loc = $this->locations[$i];

			$this->hitChart[$loc] = array(
				3 => "TAG:Twin Array",
				5 => "TAG:Heavy Plasma Cannon",
				7 => "TAG:Imperial Laser",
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

?>
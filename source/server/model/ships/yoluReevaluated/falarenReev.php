<?php declare(strict_types=1);

class FalarenReev extends StarBaseSixSections
{
	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
		$this->pointCost = 7000;
		$this->base = true;
		$this->faction = "Yolu Confederation (reevaluated)";
		$this->phpclass = "FalarenReev";
		$this->shipClass = "Falaren Starbase";
		$this->imagePath = "img/ships/YoluFalaren.png";
		$this->canvasSize = 300;
		$this->fighters = array("normal" => 24);
		$this->isd = 2113;

		$this->shipSizeClass = 3;
		$this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 19;
		$this->sideDefense = 19;

		$this->locations = array(41, 42, 2, 32, 31, 1);
		$this->hitChart = array(			
            0=> array(
                    8 => "Structure",
                    10 => "Cargo Bay",
                    13 => "Scanner",
                    16 => "Hangar",
                    18 => "Reactor",
                    20 => "TAG:C&C",
           		 ),
		);


		$this->addPrimarySystem(0, new Reactor(8, 25, 0, 18));
		$this->addPrimarySystem(1, new Hangar(8, 15));
		$this->addPrimarySystem(2, new Hangar(8, 15));	
		$this->addPrimarySystem(3, new CargoBay(8, 25));				
//		$this->addPrimarySystem(new ProtectedCnC(9, 40, 0, 0));

		$cnc = new CnC(8, 20, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
		$this->addPrimarySystem(4, $cnc);
		$cnc = new SecondaryCnC(8, 20, 0, 0);//all-around by default
		$this->addPrimarySystem(5, $cnc);

		$this->addPrimarySystem(6, new Scanner(8, 18, 6, 11));
		$this->addPrimarySystem(7, new Scanner(8, 18, 6, 11));   
		
        $this->addPrimarySystem(9, new Structure( 8, 120));


		$systemId = 10; //the systems this loop adds take ids 10..63, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){

			$min = (0 + ($i*60)) % 360;
			$max = (120 + ($i*60)) % 360;

			$struct = Structure::createAsOuter(7, 120,$min,$max);
			$subReactor = new SubReactorUniversal(7, 25, 0, 0);
			$subReactor->startArc = $min;
			$subReactor->endArc = $max;

			$systems = array(
				new MolecularFlayer(7, 8, 4, $min, $max),
				new DestabilizerBeam(7, 10, 8, $min, $max),
				new DestabilizerBeam(7, 10, 8, $min, $max),
				new FusionAgitator(7, 10, 4, $min, $max),
				new FusionAgitator(7, 10, 4, $min, $max),
				new FusionCannon(7, 8, 1, $min, $max),
				new FusionCannon(7, 8, 1, $min, $max),				
				$subReactor,
				$struct
			);

			$loc = $this->locations[$i];

			$this->hitChart[$loc] = array(
                    2 => "TAG:Molecular Flayer",
					5 => "TAG:Fusion Cannon",                    
					6 => "TAG:Fusion Agitator",                
					8 => "TAG:Destabilizer Beam",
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

?>
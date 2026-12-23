<?php declare(strict_types=1);

class Tyllz extends StarBaseSixSections
{
	//The only Vree hull that does not descend from VreeCapital/VreeHCV, but it is built the
	//same way - six "Outer Structure" blocks in a ring - so it takes the same rule: a
	//breached block does not destroy the systems shown in it.
	//See $systemsSurviveStructureLoss on BaseShip (ShipClasses.php).
	protected bool $systemsSurviveStructureLoss = true;

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 3500;
		$this->base = true;
		$this->faction = "Vree Conglomerate";
		$this->phpclass = "Tyllz";
		$this->shipClass = "Tyllz Sector Trading Post";
		$this->imagePath = "img/ships/VreeTyllz.png";
		$this->canvasSize = 256;
		$this->fighters = array("normal" => 24);
		$this->isd = 2252;

		$this->shipSizeClass = 3;
		$this->Enormous = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 21;
		$this->sideDefense = 21;

		$this->locations = array(41, 42, 2, 32, 31, 1);
		$this->hitChart = array(			
            0=> array(
                    9 => "Structure",
                    11 => "Antimatter Shredder",
                    14 => "Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "TAG:C&C",
           		 ),
		);


		$this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
		$this->addPrimarySystem(1, new Hangar(5, 30, 12));
//		$this->addPrimarySystem(new ProtectedCnC(6, 32, 0, 0));

		$cnc = new CnC(5, 16, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
		$this->addPrimarySystem(2, $cnc);
		$cnc = new SecondaryCnC(5, 16, 0, 0);//all-around by default
		$this->addPrimarySystem(3, $cnc);

		$this->addPrimarySystem(4, new Scanner(5, 18, 5, 9));
		$this->addPrimarySystem(5, new Scanner(5, 18, 5, 9));
		//setArcRestriction: every primary-mounted Vree weapon can JAM. Whenever it is damaged it rolls
		//a separate d20 (17+) and locks to the forward 330..30. See Weapon::testArcRestriction.
		$systemId = 6; //the systems this loop adds take ids 6..11, in order
		for ($i = 0; $i < 6; $i++){
			$shredder = new AntimatterShredder(4, 0, 0, 0, 360);
			$shredder->setArcRestriction(330, 30);
			$this->addPrimarySystem($systemId++, $shredder);
		}
		
        $this->addPrimarySystem(13, new Structure( 5, 90));


		$systemId = 14; //the systems this loop adds take ids 14..55, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){

			$min = (0 + ($i*60)) % 360;
			$max = (120 + ($i*60)) % 360;


			$struct = new Structure( 4, 100, true);
			$struct->addTag("Outer Structure");
			$struct->startArc = $min;
			$struct->endArc = $max;

			$cargoBay = new CargoBay(4, 48);
			$cargoBay->startArc = $min;
			$cargoBay->endArc = $max;
			$subReactor = new SubReactorUniversal(4, 23, 0, 0);
			$subReactor->startArc = $min;
			$subReactor->endArc = $max;

			$systems = array(
				$cargoBay,
				new AntimatterTorpedo(4, 0, 0, $min, $max),
				new AntimatterTorpedo(4, 0, 0, $min, $max),
				new AntiprotonGun(4, 0, 0, $min, $max),
				new AntiprotonGun(4, 0, 0, $min, $max),
				$subReactor,
				$struct //new Structure( 4, 100)
			);

			$loc = $this->locations[$i];

			$this->hitChart[$loc] = array(                 
                    7 => "TAG:Weapon",                    
                    9 => "TAG:Cargo Bay",
                    10 => "TAG:Sub Reactor",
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
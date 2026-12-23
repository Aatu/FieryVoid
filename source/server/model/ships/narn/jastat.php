<?php declare(strict_types=1);


class JaStat extends StarBaseFiveSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 5000;
		$this->faction = "Narn Regime";
		$this->phpclass = "JaStat";
		$this->shipClass = "Ja'Stat Warbase";
		$this->fighters = array("heavy"=>30); 
	    $this->isd = 2243;

		$this->shipSizeClass = 3;
        $this->Enormous = true;		
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 20;
		$this->sideDefense = 20;

		$this->imagePath = "img/ships/jastat.png";
		$this->canvasSize = 280; //Enormous Starbase

		$this->locations = array(1, 41, 42, 32, 31);
		$this->hitChart = array(			
			0=> array(
				11 => "Structure",
				12 => "Pulsar Mine",
				13 => "Energy Mine",
				16 => "Scanner",
				18 => "Reactor",
				20 => "TAG:C&C",
			)
		);

		
		/* replaced with proper two C&Cs!
		//$this->addPrimarySystem(new CnC(6, 25, 0, 0)); 
		$this->addPrimarySystem(new ProtectedCnC(7, 50, 0, 0)); //instead of two 6x25 C&C, make it 1 7x50
		*/
		$cnc = new CnC(6, 25, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(6, 25, 0, 0);//all-around by default
        $this->addPrimarySystem(1, $cnc);
		
		$this->addPrimarySystem(2, new Scanner(6, 28, 4, 8));
		$this->addPrimarySystem(3, new Scanner(6, 28, 4, 8));
		$this->addPrimarySystem(4, new Reactor(6, 25, 0, 0));
		$this->addPrimarySystem(5, new PulsarMine(6, 0, 0, 0, 360));
		$this->addPrimarySystem(6, new PulsarMine(6, 0, 0, 0, 360));
		$this->addPrimarySystem(7, new EnergyMine(6, 5, 4, 0, 360));
		$this->addPrimarySystem(8, new EnergyMine(6, 5, 4, 0, 360));
		$this->addPrimarySystem(9, new EnergyMine(6, 5, 4, 0, 360));
		$this->addPrimarySystem(10, new EnergyMine(6, 5, 4, 0, 360));
		$this->addPrimarySystem(11, new EnergyMine(6, 5, 4, 0, 360));

		$this->addPrimarySystem(13, new Structure(6, 155));


		//each outer section's arc - as StarBaseFiveSections::getLocations (the Primary, location 0, is all-round)
		$sectionArcs = array(
			1 => array(270, 90),
			41 => array(330, 120),
			42 => array(60, 240),
			32 => array(120, 300),
			31 => array(240, 30),
		);

		$systemId = 14; //the systems this loop adds take ids 14..73, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){

			$min = $sectionArcs[$this->locations[$i]][0];
			$max = $sectionArcs[$this->locations[$i]][1];

			/*some systems need pre-definition to have arcs set for TAGs!*/
			$struct = Structure::createAsOuter(5, 90,$min,$max);
			$cargoBay = new CargoBay(5, 36);
			$cargoBay->startArc = $min;
			$cargoBay->endArc = $max;
			$subReactor = new SubReactorUniversal(5, 35, 0, 0);
			$subReactor->startArc = $min;
			$subReactor->endArc = $max;
			$hangar = new Hangar(5, 7, 6);
			$hangar->startArc = $min;
			$hangar->endArc = $max;

			$systems = array(
				new MagGun(5, 9, 8, $min, $max),
				new HeavyPulse(5, 6, 4, $min, $max),
				new HeavyLaser(5, 8, 6, $min, $max),
				new IonTorpedo(5, 5, 4, $min, $max),
				new TwinArray(5, 6, 2, $min, $max),
				new TwinArray(5, 6, 2, $min, $max),
				new LightPulse(5, 4, 2, $min, $max),
				new LightPulse(5, 4, 2, $min, $max),
				$cargoBay,
				$subReactor,
				$hangar,
				$struct
			);
			
			$loc = $this->locations[$i];

			$this->hitChart[$loc] = array(
				1 => "TAG:Mag Gun",
				2 => "TAG:Heavy Pulse Cannon",
				3 => "TAG:Heavy Laser",
				4 => "TAG:Ion Torpedo",
				5 => "TAG:Twin Array",
				6 => "TAG:Light Pulse Cannon",
				8 => "TAG:Cargo Bay",
				9 => "TAG:Sub Reactor",
				10 => "TAG:Hangar",
				18 => "Structure",
				20 => "Primary",
			);

			foreach ($systems as $system){
				$this->addSystem($systemId++, $system, $loc);
			}
		}
    }
}

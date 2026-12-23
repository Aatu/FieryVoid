<?php declare(strict_types=1);

class RingBase extends StarBaseSixSections
{
	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 3200;
		$this->base = true;
		$this->faction = "Ipsha Baronies";
		$this->phpclass = "RingBase";
		$this->shipClass = "Ring Base";
		$this->imagePath = "img/ships/IpshaRingBase.png";
		$this->canvasSize = 280;
		$this->fighters = array("normal" => 24);
		$this->isd = 2226;

		$this->shipSizeClass = 3;
		$this->Enormous = true;
		$this->notes = 'EM hardened';
		$this->EMHardened = true; //EM Hardening, as every other Ipsha unit - the tabletop rules (WeaponEM, specialWeapons.php)
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 20;
		$this->sideDefense = 20;

		$this->locations = array(41, 42, 2, 32, 31, 1);
		$this->hitChart = array(			
            0=> array(
                    9 => "Structure",
                    11 => "Cargo Bay",
                    13 => "Scanner",
                    15 => "Spark Field",
                    17 => "Reactor",
                    18 => "Hangar",
                    20 => "TAG:C&C",
           		 ),
		);


		$this->addPrimarySystem(0, new MagGravReactor(6, 49, 0, 90));
		$this->addPrimarySystem(1, new Hangar(6, 16));
		$this->addPrimarySystem(2, new Hangar(6, 16));		
//		$this->addPrimarySystem(new ProtectedCnC(6, 40, 0, 0));
		$cnc = new CnC(6, 20, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(3, $cnc);
		$cnc = new SecondaryCnC(6, 20, 0, 0);//all-around by default
        $this->addPrimarySystem(4, $cnc);
        
		$this->addPrimarySystem(5, new Scanner(6, 16, 4, 7));
		$this->addPrimarySystem(6, new Scanner(6, 16, 4, 7));
		$this->addPrimarySystem(7, new CargoBay(6, 36));	
		$this->addPrimarySystem(8, new SparkField(6, 8, 2, 0, 360));	         				
		$this->addPrimarySystem(9, new SparkField(6, 8, 2, 0, 360));
 		
        $this->addPrimarySystem(11, new Structure( 6, 166));


		$systemId = 12; //the systems this loop adds take ids 12..65, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){

			$min = (0 + ($i*60)) % 360;
			$max = (120 + ($i*60)) % 360;

			$systems = array(
				new ResonanceGenerator(4, 8, 6, $min, $max),
				new EmPulsar(4, 6, 3, $min, $max),
				new EmPulsar(4, 6, 3, $min, $max),
				new SurgeCannon(4, 6, 3, $min, $max),
				new SurgeCannon(4, 6, 3, $min, $max),
				new SurgeCannon(4, 6, 3, $min, $max),
				new SurgeCannon(4, 6, 3, $min, $max),
				new SurgeCannon(4, 6, 3, $min, $max),												
				new Structure( 4, 112)
			);

			$loc = $this->locations[$i];

			$this->hitChart[$loc] = array(
                    1 => "TAG:Resonance Generator",
                    3 => "TAG:EM Pulsar",                   
                    7 => "TAG:Surge Cannon",                    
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
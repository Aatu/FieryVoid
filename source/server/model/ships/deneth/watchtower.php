<?php declare(strict_types=1);
class Watchtower extends SmallStarBaseFourSections{ 
/*Base: outer side section arcs should only be 120° arcs*/
	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);
		$this->pointCost = 925;
		$this->faction = "Deneth Tribes";
		$this->phpclass = "Watchtower";
		$this->shipClass = "Watchtower Base";
		$this->fighters = array("normal"=>30, "LCVs"=>4); 
		$this->shipSizeClass = 3; //this is Capital base
		$this->base = true;
		$this->smallBase = true;
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->forwardDefense = 16;
		$this->sideDefense = 16;	
		
		$this->isd = 2231;
		
		
		$this->imagePath = "img/ships/DenethWatchtower.png";
		$this->canvasSize = 200; 
		
		$this->locations = array(1, 4, 2, 3);
		
		$this->hitChart = array(			
			0=> array(
				11 => "Structure",
				13 => "Cargo Bay",
				15 => "Scanner",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
		);
		$this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 16, 0, 0)); 
		$this->addPrimarySystem(2, new Scanner(5, 20, 5, 8));
		$this->addPrimarySystem(3, new Hangar(5, 8, 2));
		$this->addPrimarySystem(4, new CargoBay(5, 48));
		$this->addPrimarySystem(6, new Structure( 5, 60));
		
		$systemId = 7; //the systems this loop adds take ids 7..46, in order
		for ($i = 0; $i < sizeof($this->locations); $i++){
			$min = (300 + ($i*90)) % 360; 
			$max = (60 + ($i*90)) % 360;

			$struct = Structure::createAsOuter(4, 60,$min,$max);			
			$hangar = new Hangar(4, 6, 6);
			$hangar->startArc = $min;
			$hangar->endArc = $max;
			$LCVRail = new DockingCollar(4, 8);
			$LCVRail->startArc = $min;
			$LCVRail->endArc = $max;

			$systems = array(
				new TwinArray(4, 6, 2, $min, $max),
				new TwinArray(4, 6, 2, $min, $max),
				new TwinArray(4, 6, 2, $min, $max),
				new AssaultLaser(6, 6, 4, $min, $max),
				new AssaultLaser(6, 6, 4, $min, $max),
				new AssaultLaser(6, 6, 4, $min, $max),
				new AssaultLaser(6, 6, 4, $min, $max),
				$hangar,
				$LCVRail,
				$struct
			);
			$loc = $this->locations[$i];
			$this->hitChart[$loc] = array(
				4 => "TAG:Twin Array",
				8 => "TAG:Assault Laser",
				9 => "TAG:Hangar",
				10 => "TAG:LCV Rail",
				18 => "Structure",
				20 => "Primary",
			);
			foreach ($systems as $system){
				$this->addSystem($systemId++, $system, $loc);
			}
		}
    }
	
	
        //Watchtower has atypical arcs, for a base!
	public function getLocations(): array{        
            $locs = array();
		
            $locs[] = array("loc" => 1, "min" => 300, "max" => 60, "profile" => $this->forwardDefense);
            $locs[] = array("loc" => 2, "min" => 120, "max" => 240, "profile" => $this->forwardDefense);
            $locs[] = array("loc" => 3, "min" => 210, "max" => 330, "profile" => $this->forwardDefense);
            $locs[] = array("loc" => 4, "min" => 30, "max" => 150, "profile" => $this->forwardDefense);
	    /* for changing to 180-degree-wide...
	    $locs[] = array("loc" => 1, "min" => 270, "max" => 90, "profile" => $this->forwardDefense);
            $locs[] = array("loc" => 2, "min" => 90, "max" => 270, "profile" => $this->forwardDefense);
            $locs[] = array("loc" => 3, "min" => 180, "max" => 360, "profile" => $this->forwardDefense);
            $locs[] = array("loc" => 4, "min" => 0, "max" => 180, "profile" => $this->forwardDefense);
		*/
	    return $locs;
        }
	
}

?>

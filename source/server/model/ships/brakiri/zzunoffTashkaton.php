<?php declare(strict_types=1);
class zzunoffTashkaton extends BaseShip{
    /*unofficial - Tashkat with Grav Shifters replaced with Grav Cannons*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 900;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "zzunoffTashkaton";
        $this->imagePath = "img/ships/tashkat.png"; 
        $this->shipClass = "Tashkaton Advanced Cruiser";
        $this->variantOf = "OBSELETE";		
        $this->shipSizeClass = 3;

        $this->limited = 33;
	      //$this->occurence = "rare";
		$this->notes = 'Im-Rehsa Technologies';//Corporation producing the design
		$this->notes .= "<br>Official Tashkat Advanced Cruiser with Grav Shifters replaced by Grav Cannons"; 
	      $this->isd = 2252;
	    $this->unofficial = 'S'; //Semi-official - added as reasonably close to official Tashkat, while Grav Shifters are unavailable in FV
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        


        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 2*5;
        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(6, 27, 0, 2));
        $this->addPrimarySystem(1, new CnC(8, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 16, 9, 10));
        $this->addPrimarySystem(3, new Engine(6, 18, 0, 16, 2));
	$this->addPrimarySystem(4, new ShieldGenerator(5, 16, 4, 4));
        $this->addPrimarySystem(5, new JumpEngine(6, 20, 6, 16));
	$this->addPrimarySystem(6, new Hangar(6, 3, 2));
   

	$this->addFrontSystem(7, new GraviticShield(0, 6, 0, 3, 240, 0));
	$this->addFrontSystem(8, new GravitonPulsar(3, 5, 2, 240, 60));
	$this->addFrontSystem(9, new GravitonBeam(4, 8, 8, 300, 60));
	$this->addFrontSystem(10, new GraviticCannon(3, 6, 5, 270, 90));
	$this->addFrontSystem(11, new GravitonBeam(4, 8, 8, 300, 60));
	$this->addFrontSystem(12, new GravitonPulsar(3, 5, 2, 300, 120));
	$this->addFrontSystem(13, new GraviticShield(0, 6, 0, 3, 0, 120));
	$this->addFrontSystem(14, new GraviticThruster(5, 10, 0, 6, 1));
	$this->addFrontSystem(15, new GraviticThruster(5, 10, 0, 6, 1));
   
	$this->addAftSystem(16, new GraviticShield(0, 6, 0, 3, 180, 240));
        $this->addAftSystem(17, new GravitonPulsar(3, 5, 2, 120, 300));
        $this->addAftSystem(18, new GravitonBeam(4, 8, 8, 120, 240));
	$this->addAftSystem(19, new GravitonPulsar(3, 5, 2, 60, 240));
	$this->addAftSystem(20, new GraviticShield(0, 6, 0, 3, 120, 180));
        $this->addAftSystem(21, new GraviticThruster(5, 15, 0, 8, 2));
        $this->addAftSystem(22, new GraviticThruster(5, 15, 0, 8, 2));


        $this->addLeftSystem(23, new GraviticThruster(5, 13, 0, 8, 3));
	$this->addLeftSystem(24, new GraviticCannon(3, 6, 5, 240, 0));
        $this->addLeftSystem(25, new GravitonBeam(4, 8, 8, 300, 0));
        
        $this->addRightSystem(26, new GraviticThruster(5, 13, 0, 8, 4));
        $this->addRightSystem(27, new GraviticCannon(3, 6, 5, 0, 120));
	$this->addRightSystem(28, new GravitonBeam(4, 8, 8, 0, 60));

        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(29, new Structure(5, 46));
        $this->addAftSystem(30, new Structure(5, 42));
        $this->addLeftSystem(31, new Structure(5, 48));
        $this->addRightSystem(32, new Structure(5, 48));
        $this->addPrimarySystem(34, new Structure(6, 40));
		
		$this->hitChart = array(
			0=> array(
					6 => "Structure",
					8 => "Shield Generator",
					10 => "Jump Engine",
					12 => "Scanner",
					15 => "Engine",
					16 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					5 => "Gravitic Shield",
					7 => "Graviton Pulsar",
					9 => "Graviton Beam",
					10 => "Gravitic Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Gravitic Shield",
					9 => "Graviton Pulsar",
					11 => "Graviton Beam",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Graviton Beam",
					8 => "Gravitic Cannon",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Graviton Beam",
					8 => "Gravitic Cannon",
					18 => "Structure",
					20 => "Primary",
			),
		);
				
    }
}
?>

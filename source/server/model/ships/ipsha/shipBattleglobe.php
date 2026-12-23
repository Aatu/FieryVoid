<?php declare(strict_types=1);
class ShipBattleglobe extends HeavyCombatVesselLeftRight{ //technically a Capital ship with HCV hull arrangement
    /*Ipsha general:
     - remember about EM hardening!
     - EM hardening follows the tabletop rules (WeaponEM, specialWeapons.php) - the old -1 overall crit/dropout stand-in is gone (2026-10-18)
     - remind player of the above in comments in fleet selection phase!
     - Singularity Drive replaced by standard engine
     - add Sensor power demand to Reactor output (it's considered 'baseline' for tabletop!)
    */
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 700;
        $this->faction = "Ipsha Baronies";
        $this->phpclass = "ShipBattleglobe";
        //$this->imagePath = "img/ships/IpshaBattleglobe.png";
	$this->imagePath = "img/ships/IpshaBorgGlobe.png";
        $this->shipClass = "Battleglobe";    
	    	    
        $this->shipSizeClass = 3;
        //$this->fighters = array("heavy"=>6);
	        
	//$this->limited = 33;
	$this->isd = 2202;
	$this->notes = 'EM hardened';	  
	$this->EMHardened = true; //EM Hardening - some weapons would check for this value!
	//$this->critRollMod = -1; //generalbonus to critical rolls! - FV's old stand-in for EM hardening, replaced by the tabletop rules (WeaponEM, OFFICERS_PLAN.md §9.22, 2026-10-18)
		
        $this->forwardDefense = 18;
        $this->sideDefense = 14;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 1;
        $this->rollcost = 0;
        $this->pivotcost = 2;
	$this->gravitic = true;
        
	$this->iniativebonus = 0 *5; //THIS IS A CAPITAL SHIP, despite HCV arrangement!
	    
	    
		$this->enhancementOptionsEnabled[] = 'IPSH_EETH'; //can be refitted as Eethan Barony ship
		$this->enhancementOptionsEnabled[] = 'IPSH_ESSAN'; //can be refitted as Essan Barony ship
        
        
        //$this->addPrimarySystem(new MagGravReactor(4, 28, 0, 60));
	$this->addPrimarySystem(0, new MagGravReactor(4, 25, 0, 42+5));
	$this->addPrimarySystem(1, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 5, 7));
        $this->addPrimarySystem(3, new Engine(4, 30, 0, 4, 4));
        //$this->addPrimarySystem(new Hangar(4, 6));
	$this->addPrimarySystem(4, new SparkField(4, 0, 0, 0, 360));
        $this->addPrimarySystem(5, new MagGraviticThruster(4, 13, 0, 99, 1));
        $this->addPrimarySystem(6, new MagGraviticThruster(4, 13, 0, 99, 1));
        $this->addPrimarySystem(7, new MagGraviticThruster(4, 13, 0, 99, 2));
        $this->addPrimarySystem(8, new MagGraviticThruster(4, 13, 0, 99, 2));	    

	    
	$this->addLeftSystem(9, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addLeftSystem(10, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addLeftSystem(11, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addLeftSystem(12, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addLeftSystem(13, new SurgeCannon(3, 0, 0, 120, 240, true));	
	$this->addLeftSystem(14, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addLeftSystem(15, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addLeftSystem(16, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addLeftSystem(17, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addLeftSystem(18, new SurgeCannon(3, 0, 0, 300, 60));    
	$this->addLeftSystem(19, new MagGraviticThruster(4, 15, 0, 99, 3));
		
	$this->addRightSystem(20, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addRightSystem(21, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addRightSystem(22, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addRightSystem(23, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addRightSystem(24, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addRightSystem(25, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addRightSystem(26, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addRightSystem(27, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addRightSystem(28, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addRightSystem(29, new SurgeCannon(3, 0, 0, 300, 60));
        $this->addRightSystem(30, new MagGraviticThruster(4, 15, 0, 99, 4));
		
		
        $this->addLeftSystem(31, new Structure(4, 60));
        $this->addRightSystem(32, new Structure(4, 60));
        $this->addPrimarySystem(34, new Structure(4, 52));
		
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				10 => "Thruster",
				12 => "Spark Field",
				14 => "Scanner",
				16 => "Engine",
				18 => "Reactor",
				20 => "C&C",
			),
			3=> array(
				4 => "Thruster",
				11 => "Surge Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				11 => "Surge Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}
?>


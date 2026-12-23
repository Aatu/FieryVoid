<?php declare(strict_types=1);
class ShipRhombusEscort extends HeavyCombatVesselLeftRight{ 
	/*unofficial ship - from The Great Machine*/
    /*Ipsha general:
     - remember about EM hardening!
     - EM hardening follows the tabletop rules (WeaponEM, specialWeapons.php) - the old -1 overall crit/dropout stand-in is gone (2026-10-18)
     - remind player of the above in comments in fleet selection phase!
     - Singularity Drive replaced by standard engine
     - add Sensor power demand to Reactor output (it's considered 'baseline' for tabletop!)
    */
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 385;
        $this->faction = "Ipsha Baronies";
        $this->phpclass = "ShipRhombusEscort";
        //$this->imagePath = "img/ships/IpshaRhombus.png";    
        $this->imagePath = "img/ships/IpshaBorgRhombus.png";
        $this->shipClass = "Rhombus Escort Cruiser";    
	    	    
        $this->unofficial = true;
        //$this->fighters = array("heavy"=>6);
	        
	//$this->limited = 33;
	$this->isd = 2209;
	$this->notes = 'EM hardened';	  
	$this->EMHardened = true; //EM Hardening - some weapons would check for this value!
	//$this->critRollMod = -1; //generalbonus to critical rolls! - FV's old stand-in for EM hardening, replaced by the tabletop rules (WeaponEM, OFFICERS_PLAN.md §9.22, 2026-10-18)
		
        $this->forwardDefense = 14;
        $this->sideDefense = 13;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 0;
        $this->pivotcost = 1;
	$this->gravitic = true;
        
	$this->iniativebonus = 6 *5; 
	    
		$this->enhancementOptionsEnabled[] = 'IPSH_EETH'; //can be refitted as Eethan Barony ship
		$this->enhancementOptionsEnabled[] = 'IPSH_ESSAN'; //can be refitted as Essan Barony ship
        
	    
        
	$this->addPrimarySystem(0, new MagGravReactor(4, 20, 0, 20+4));
	$this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 5));
        $this->addPrimarySystem(3, new Engine(4, 26, 0, 6, 4));
        //$this->addPrimarySystem(new Hangar(4, 6));
	$this->addPrimarySystem(4, new SparkField(4, 0, 0, 0, 360));
        $this->addPrimarySystem(5, new MagGraviticThruster(3, 15, 0, 99, 1));
        $this->addPrimarySystem(6, new MagGraviticThruster(3, 15, 0, 99, 2));	    
	    
	    
		$this->addLeftSystem(7, new SurgeCannon(3, 0, 0, 120, 240, true));
		$this->addLeftSystem(8, new SurgeCannon(3, 0, 0, 120, 240, true));
		$this->addLeftSystem(9, new SurgeCannon(3, 0, 0, 300, 60));
		$this->addLeftSystem(10, new SurgeCannon(3, 0, 0, 300, 60));
		$this->addLeftSystem(11, new BurstBeam(2, 6, 3, 180, 360));
		$this->addLeftSystem(12, new MagGraviticThruster(3, 13, 0, 99, 3));
			
			
		$this->addRightSystem(13, new SurgeCannon(3, 0, 0, 120, 240, true));
		$this->addRightSystem(14, new SurgeCannon(3, 0, 0, 120, 240, true));
		$this->addRightSystem(15, new SurgeCannon(3, 0, 0, 300, 60));
		$this->addRightSystem(16, new SurgeCannon(3, 0, 0, 300, 60));
		$this->addRightSystem(17, new BurstBeam(2, 6, 3, 0, 180));
        $this->addRightSystem(18, new MagGraviticThruster(3, 13, 0, 99, 4));
	    
		
		
        $this->addLeftSystem(19, new Structure(3, 40));
        $this->addRightSystem(20, new Structure(3, 40));
        $this->addPrimarySystem(22, new Structure(4, 40));
		
		
		$this->hitChart = array(
			0=> array( //kept in line with Ipsha standard instead of original SCS (more C&C, less weapon)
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
				8 => "Surge Cannon",
				10 => "Burst Beam",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				8 => "Surge Cannon",
				10 => "Burst Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}
?>

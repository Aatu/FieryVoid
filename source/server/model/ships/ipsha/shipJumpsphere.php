<?php declare(strict_types=1);
class ShipJumpsphere extends BaseShip{
  /*custom ship, providing Ipsha with jumpship other than the scout*/
    /*Ipsha general:
     - remember about EM hardening!
     - EM hardening follows the tabletop rules (WeaponEM, specialWeapons.php) - the old -1 overall crit/dropout stand-in is gone (2026-10-18)
     - remind player of the above in comments in fleet selection phase!
     - Singularity Drive replaced by standard engine
     - add Sensor power demand to Reactor output (it's considered 'baseline' for tabletop!)
    */
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1000;
	$this->faction = "Ipsha Baronies";
        $this->phpclass = "ShipJumpsphere";
        //$this->imagePath = "img/ships/IpshaWarsphere.png";    
        $this->imagePath = "img/ships/IpshaBorgSphere.png";
        $this->shipClass = "Jumpsphere";   
		$this->variantOf = "Warsphere";     
		$this->occurence = 'rare'; 
	    
	    $this->unofficial = 'S'; //Semi-official - added to Ipsha fleet list to allow tournament-legal fleets without an ElInt 
	    	    
        $this->shipSizeClass = 3;
        //$this->fighters = array("heavy"=>6);
	        
	    $this->limited = 33;
	    $this->isd = 2265;
	    $this->notes = 'EM hardened';	  
	    $this->EMHardened = true; //EM Hardening - some weapons would check for this value!
	    //$this->critRollMod = -1; //generalbonus to critical rolls! - FV's old stand-in for EM hardening, replaced by the tabletop rules (WeaponEM, OFFICERS_PLAN.md §9.22, 2026-10-18)
		
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 2;
        $this->rollcost = 0;
        $this->pivotcost = 0;
	$this->gravitic = true;
        
		$this->enhancementOptionsEnabled[] = 'IPSH_EETH'; //can be refitted as Eethan Barony ship
		$this->enhancementOptionsEnabled[] = 'IPSH_ESSAN'; //can be refitted as Essan Barony ship
        
	    

	$this->addPrimarySystem(0, new MagGravReactor(4, 28, 0, 60+6+4));
	$this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 20, 6, 8));
        $this->addPrimarySystem(3, new Engine(4, 33, 0, 8, 6));
        $this->addPrimarySystem(4, new JumpEngine(4, 16, 4, 24));
	$this->addPrimarySystem(5, new SparkField(4, 0, 0, 0, 360));	
	$this->addPrimarySystem(6, new SparkField(4, 0, 0, 0, 360));
        
      
        $this->addFrontSystem(7, new EmBolter(4, 0, 0, 300, 60));
	$this->addFrontSystem(8, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addFrontSystem(9, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addFrontSystem(10, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addFrontSystem(11, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addFrontSystem(12, new SurgeCannon(3, 0, 0, 300, 60));
	$this->addFrontSystem(13, new SurgeCannon(3, 0, 0, 300, 60));
        $this->addFrontSystem(14, new MagGraviticThruster(4, 15, 0, 99, 1));
        $this->addFrontSystem(15, new MagGraviticThruster(4, 15, 0, 99, 1));
		
	    
        $this->addAftSystem(16, new EmBolter(4, 0, 0, 120, 240));
	$this->addAftSystem(17, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addAftSystem(18, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addAftSystem(19, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addAftSystem(20, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addAftSystem(21, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addAftSystem(22, new SurgeCannon(3, 0, 0, 120, 240, true));
        $this->addAftSystem(23, new MagGraviticThruster(4, 15, 0, 99, 2));
        $this->addAftSystem(24, new MagGraviticThruster(4, 15, 0, 99, 2));
	    
	$this->addLeftSystem(25, new SurgeCannon(3, 0, 0, 180, 300, true));
	$this->addLeftSystem(26, new SurgeCannon(3, 0, 0, 180, 300, true));
	$this->addLeftSystem(27, new SurgeCannon(3, 0, 0, 180, 300, true));
	$this->addLeftSystem(28, new SurgeCannon(3, 0, 0, 240, 360));
	$this->addLeftSystem(29, new SurgeCannon(3, 0, 0, 240, 360));
	$this->addLeftSystem(30, new SurgeCannon(3, 0, 0, 240, 360));	    
	$this->addLeftSystem(31, new MagGraviticThruster(4, 20, 0, 99, 3));
		
	$this->addRightSystem(32, new SurgeCannon(3, 0, 0, 60, 180, true));
	$this->addRightSystem(33, new SurgeCannon(3, 0, 0, 60, 180, true));
	$this->addRightSystem(34, new SurgeCannon(3, 0, 0, 60, 180, true));
	$this->addRightSystem(35, new SurgeCannon(3, 0, 0, 0, 120));
	$this->addRightSystem(36, new SurgeCannon(3, 0, 0, 0, 120));
	$this->addRightSystem(37, new SurgeCannon(3, 0, 0, 0, 120));
        $this->addRightSystem(38, new MagGraviticThruster(4, 20, 0, 99, 4));
		
		
        $this->addFrontSystem(39, new Structure(4, 60));
        $this->addAftSystem(40, new Structure(4, 60));
        $this->addLeftSystem(41, new Structure(4, 72));
        $this->addRightSystem(42, new Structure(4, 72));
        $this->addPrimarySystem(44, new Structure(5, 56));
		
		
		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				10 => "Spark Field",
				12 => "Jump Engine",
				14 => "Scanner",
				16 => "Engine",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				5 => "EM Bolter",
				12 => "Surge Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				4 => "Thruster",
				5 => "EM Bolter",
				12 => "Surge Cannon",
				18 => "Structure",
				20 => "Primary",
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

<?php declare(strict_types=1);
class ShipScoutWheel extends BaseShip{
	/*Showdowns-7*/
    /*Ipsha general:
     - remember about EM hardening!
     - EM hardening follows the tabletop rules (WeaponEM, specialWeapons.php) - the old -1 overall crit/dropout stand-in is gone (2026-10-18)
     - remind player of the above in comments in fleet selection phase!
     - Singularity Drive replaced by standard engine
     - add Sensor power demand to Reactor output (it's considered 'baseline' for tabletop!)
    */
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 800;
	$this->faction = "Ipsha Baronies";
        $this->phpclass = "ShipScoutWheel";
        //$this->imagePath = "img/ships/IpshaFancy.png"; //silhouette suggests ship is laid out horizontally, I have no fitting graphics
	$this->imagePath = "img/ships/IpshaBorgWheel.png";
	    //but I do have a fancy graphics for a scout ship, which I give in instead! at least it both fits the fleet and stands out from other designs, even if suggests vertial layout
        $this->shipClass = "Scout Wheel";    
	    	    
        //$this->shipSizeClass = 3;
        //$this->fighters = array("heavy"=>6);
	        
	    $this->limited = 10;
	    $this->isd = 2225;
	    $this->notes = 'EM hardened';	  
	    $this->EMHardened = true; //EM Hardening - some weapons would check for this value!
	    //$this->critRollMod = -1; //generalbonus to critical rolls! - FV's old stand-in for EM hardening, replaced by the tabletop rules (WeaponEM, OFFICERS_PLAN.md §9.22, 2026-10-18)
		
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 1;
	$this->gravitic = true;
        
		$this->enhancementOptionsEnabled[] = 'IPSH_EETH'; //can be refitted as Eethan Barony ship
		$this->enhancementOptionsEnabled[] = 'IPSH_ESSAN'; //can be refitted as Essan Barony ship
        
	    
	    
	$this->addPrimarySystem(0, new MagGravReactor(5, 25, 0, 42+9+4));//+Sensor+Jump Drive power
	$this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(2, new ElintScanner(5, 26, 9, 8));
        $this->addPrimarySystem(3, new Engine(5, 30, 0, 6, 4));
        $this->addPrimarySystem(4, new JumpEngine(5, 16, 4, 24));
	$this->addPrimarySystem(5, new SparkField(4, 0, 0, 0, 360));	
	$this->addPrimarySystem(6, new SparkField(4, 0, 0, 0, 360));
        
      
	$this->addFrontSystem(7, new SurgeCannon(3, 0, 0, 300, 60));
        $this->addFrontSystem(8, new EmPulsar(3, 0, 0, 270, 90));
	$this->addFrontSystem(9, new SurgeCannon(3, 0, 0, 300, 60));
        $this->addFrontSystem(10, new MagGraviticThruster(4, 13, 0, 99, 1));
        $this->addFrontSystem(11, new MagGraviticThruster(4, 13, 0, 99, 1));
		
	    
	$this->addAftSystem(12, new SurgeCannon(3, 0, 0, 120, 240, true));
        $this->addAftSystem(13, new EmPulsar(3, 0, 0, 90, 270));
	$this->addAftSystem(14, new SurgeCannon(3, 0, 0, 120, 240, true));
	$this->addAftSystem(15, new MagGraviticThruster(4, 13, 0, 99, 2));
        $this->addAftSystem(16, new MagGraviticThruster(4, 13, 0, 99, 2));
	    
	    


	$this->addLeftSystem(17, new SurgeCannon(3, 0, 0, 210, 330));
	$this->addLeftSystem(18, new SurgeCannon(3, 0, 0, 210, 330));
        $this->addLeftSystem(19, new EmPulsar(3, 0, 0, 180, 360));
	$this->addLeftSystem(20, new MagGraviticThruster(4, 15, 0, 99, 3));
		

	$this->addRightSystem(21, new SurgeCannon(3, 0, 0, 30, 150));
	$this->addRightSystem(22, new SurgeCannon(3, 0, 0, 30, 150));
	$this->addRightSystem(23, new EmPulsar(3, 0, 0, 0, 180));
        $this->addRightSystem(24, new MagGraviticThruster(4, 15, 0, 99, 4));
		
		
        $this->addFrontSystem(25, new Structure(5, 45));
        $this->addAftSystem(26, new Structure(5, 45));
        $this->addLeftSystem(27, new Structure(5, 60));
        $this->addRightSystem(28, new Structure(5, 60));
        $this->addPrimarySystem(30, new Structure(5, 64));
		
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				10 => "Spark Field",
				12 => "Elint Scanner",
				14 => "Jump Engine",
				16 => "Engine",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "EM Pulsar",
				10 => "Surge Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				8 => "EM Pulsar",
				10 => "Surge Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				6 => "Thruster",
				8 => "EM Pulsar",
				10 => "Surge Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				6 => "Thruster",
				8 => "EM Pulsar",
				10 => "Surge Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}
?>

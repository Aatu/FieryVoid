<?php declare(strict_types=1);
class ShipCarrierCube extends BaseShip{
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
        $this->phpclass = "ShipCarrierCube";
        //$this->imagePath = "img/ships/IpshaCube.png";    
        $this->imagePath = "img/ships/IpshaBorgCube.png";
        $this->shipClass = "Carrier Cube";    
	    	    
        $this->shipSizeClass = 3;
        $this->fighters = array("heavy"=>12+12);
	        
	    //$this->limited = 33;
	    $this->isd = 2230;
	    $this->notes = 'EM hardened';	  
	    $this->EMHardened = true; //EM Hardening - some weapons would check for this value!
	    //$this->critRollMod = -1; //generalbonus to critical rolls! - FV's old stand-in for EM hardening, replaced by the tabletop rules (WeaponEM, OFFICERS_PLAN.md §9.22, 2026-10-18)
		
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
	$this->gravitic = true;
        
	$this->iniativebonus = 0 *5;
	    
		$this->enhancementOptionsEnabled[] = 'IPSH_EETH'; //can be refitted as Eethan Barony ship
		$this->enhancementOptionsEnabled[] = 'IPSH_ESSAN'; //can be refitted as Essan Barony ship
        
	    
       
	$this->addPrimarySystem(0, new MagGravReactor(4, 23, 0, 30+4));
	$this->addPrimarySystem(1, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 30, 0, 6, 4));
        //$this->addPrimarySystem(new Hangar(4, 6));
	$this->addPrimarySystem(4, new SparkField(4, 0, 0, 0, 360));	
	$this->addPrimarySystem(5, new SparkField(4, 0, 0, 0, 360));
        
      

	$this->addFrontSystem(6, new ResonanceGenerator(4, 0, 0, 270, 360));
        $this->addFrontSystem(7, new EmPulsar(3, 0, 0, 270, 90));
	$this->addFrontSystem(8, new EmPulsar(3, 0, 0, 270, 90));
	$this->addFrontSystem(9, new ResonanceGenerator(4, 0, 0, 0, 90));
        $this->addFrontSystem(10, new MagGraviticThruster(4, 13, 0, 99, 1));
        $this->addFrontSystem(11, new MagGraviticThruster(4, 13, 0, 99, 1));
		
	    
	$this->addAftSystem(12, new ResonanceGenerator(4, 0, 0, 180, 270, true));
        $this->addAftSystem(13, new EmPulsar(3, 0, 0, 90, 270));
	$this->addAftSystem(14, new EmPulsar(3, 0, 0, 90, 270));
	$this->addAftSystem(15, new ResonanceGenerator(4, 0, 0, 90, 180, true));
        $this->addAftSystem(16, new MagGraviticThruster(4, 15, 0, 99, 2));
        $this->addAftSystem(17, new MagGraviticThruster(4, 15, 0, 99, 2)); 
	    
	    
	$this->addLeftSystem(18, new SurgeCannon(3, 0, 0, 210, 330));
	$this->addLeftSystem(19, new SurgeCannon(3, 0, 0, 210, 330));
	$this->addLeftSystem(20, new SurgeCannon(3, 0, 0, 210, 330));
	$this->addLeftSystem(21, new SurgeCannon(3, 0, 0, 210, 330));
	//$this->addLeftSystem(new Hangar(4, 12));
		$hangar1 = new Hangar(4, 12);
		$hangar1->directions = array(0, 3); 
		$this->addLeftSystem(22, $hangar1);	
	$this->addLeftSystem(23, new MagGraviticThruster(4, 15, 0, 99, 3));
	    

	$this->addRightSystem(24, new SurgeCannon(3, 0, 0, 30, 150));
	$this->addRightSystem(25, new SurgeCannon(3, 0, 0, 30, 150));
	$this->addRightSystem(26, new SurgeCannon(3, 0, 0, 30, 150));
	$this->addRightSystem(27, new SurgeCannon(3, 0, 0, 30, 150));	
	//$this->addRightSystem(new Hangar(4, 12)); 
		$hangar2 = new Hangar(4, 12);
		$hangar2->directions = array(0, 3); 
		$this->addRightSystem(28, $hangar2);		   
        $this->addRightSystem(29, new MagGraviticThruster(4, 15, 0, 99, 4));
	    
		
		
        $this->addFrontSystem(30, new Structure(4, 45));
        $this->addAftSystem(31, new Structure(4, 45));
        $this->addLeftSystem(32, new Structure(4, 60));
        $this->addRightSystem(33, new Structure(4, 60));
        $this->addPrimarySystem(35, new Structure(4, 60));
		
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				12 => "Spark Field",
				14 => "Scanner",
				16 => "Engine",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				8 => "Resonance Generator",
				12 => "EM Pulsar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				4 => "Thruster",
				8 => "Resonance Generator",
				12 => "EM Pulsar",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				8 => "Surge Cannon",
				10 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				8 => "Surge Cannon",
				10 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}
?>

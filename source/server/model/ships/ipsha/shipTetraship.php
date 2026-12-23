<?php declare(strict_types=1);
class ShipTetraship extends MediumShipLeftRight{
    /*Ipsha general:
     - remember about EM hardening!
     - EM hardening follows the tabletop rules (WeaponEM, specialWeapons.php) - the old -1 overall crit/dropout stand-in is gone (2026-10-18)
     - remind player of the above in comments in fleet selection phase!
     - Singularity Drive replaced by standard engine
     - add Sensor power demand to Reactor output (it's considered 'baseline' for tabletop!)
    */
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 350;
        $this->faction = "Ipsha Baronies";
        $this->phpclass = "ShipTetraship";
        //$this->imagePath = "img/ships/IpshaTetra.png";    
        $this->imagePath = "img/ships/IpshaBorgTetra.png";
        	$this->canvasSize = 100;
        $this->shipClass = "Tetraship";    
	    	    
        //$this->shipSizeClass = 1;
        //$this->fighters = array("heavy"=>6);
	        
	//$this->limited = 33;
	$this->isd = 2230;
	$this->notes = 'EM hardened';	  
	$this->EMHardened = true; //EM Hardening - some weapons would check for this value!
	//$this->critRollMod = -1; //generalbonus to critical rolls! - FV's old stand-in for EM hardening, replaced by the tabletop rules (WeaponEM, OFFICERS_PLAN.md §9.22, 2026-10-18)
		
        $this->forwardDefense = 14;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1; // 1/2 by original SCS; I gave it just 1 but +2 base thrust
        $this->rollcost = 0;
        $this->pivotcost = 1;
	$this->gravitic = true;
        
	$this->iniativebonus = 12 *5;
	    
	    
		$this->enhancementOptionsEnabled[] = 'IPSH_EETH'; //can be refitted as Eethan Barony ship
		$this->enhancementOptionsEnabled[] = 'IPSH_ESSAN'; //can be refitted as Essan Barony ship
        
        

	$this->addPrimarySystem(0, new MagGravReactor(3, 15, 0, 12+4));
	$this->addPrimarySystem(1, new CnC(3, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 4, 5));
        $this->addPrimarySystem(3, new Engine(3, 16, 0, 5, 2));
        //$this->addPrimarySystem(new Hangar(4, 6));	
	$this->addPrimarySystem(4, new SurgeBlaster(3, 0, 0, 300, 60));
        $this->addPrimarySystem(5, new MagGraviticThruster(4, 15, 0, 99, 1)); 
        $this->addPrimarySystem(6, new MagGraviticThruster(3, 10, 0, 99, 2));
        $this->addPrimarySystem(7, new MagGraviticThruster(3, 10, 0, 99, 2));	    
	    
	$this->addLeftSystem(8, new EmPulsar(3, 0, 0, 180, 360));
	$this->addLeftSystem(9, new EmPulsar(3, 0, 0, 180, 360));
	$this->addLeftSystem(10, new MagGraviticThruster(3, 13, 0, 99, 3));
		
	$this->addRightSystem(11, new EmPulsar(3, 0, 0, 0, 180));
	$this->addRightSystem(12, new EmPulsar(3, 0, 0, 0, 180));
        $this->addRightSystem(13, new MagGraviticThruster(3, 13, 0, 99, 4));
		
		
        $this->addPrimarySystem(15, new Structure(3, 42));
		
		
		$this->hitChart = array(
			0=> array(
				6 => "Thruster",
				9 => "Surge Blaster",
				12 => "Scanner",
				15 => "Engine",
				18 => "Reactor",
				20 => "C&C",
			),
			3=> array(
				4 => "Thruster",
				7 => "EM Pulsar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				7 => "EM Pulsar",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}

?>

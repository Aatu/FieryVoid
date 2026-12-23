<?php declare(strict_types=1);
class ShipBoltglobe extends HeavyCombatVesselLeftRight{ //technically a Capital ship with HCV hull arrangement
	/*Variants-5; by fluff this ship has serious problems due to being overburdened and overpowered and overall unstable*/
    /*Ipsha general:
     - remember about EM hardening!
     - EM hardening follows the tabletop rules (WeaponEM, specialWeapons.php) - the old -1 overall crit/dropout stand-in is gone (2026-10-18)
     - remind player of the above in comments in fleet selection phase!
     - Singularity Drive replaced by standard engine
     - add Sensor power demand to Reactor output (it's considered 'baseline' for tabletop!)
    */
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 750;
        $this->faction = "Ipsha Baronies";
        $this->phpclass = "ShipBoltglobe";
        //$this->imagePath = "img/ships/IpshaBattleglobe.png";    
        $this->imagePath = "img/ships/IpshaBorgGlobe.png";
        $this->shipClass = "Boltglobe";    
        	$this->variantOf = "Battleglobe";    
	    	$this->occurence = 'rare';
	    	    
        $this->shipSizeClass = 3;
        //$this->fighters = array("heavy"=>6);
	        
	//$this->limited = 33;
	$this->isd = 2252;
	$this->notes = 'Eethan Barony only';	 
	$this->notes .= '<br>EM hardened';	  
	//$this->notes .= '<br>+3 critical roll penalty';
	$this->EMHardened = true; //EM Hardening - some weapons would check for this value!
	$this->critRollMod = 4; //critical roll penalty (was -1+4: the -1 was FV's old stand-in for EM hardening, replaced by the tabletop rules (WeaponEM, OFFICERS_PLAN.md §9.22, 2026-10-18))
	    //this ship has some serious problems by fluff - I try to show this by ading serious shipwide vulnerability to criticals
	    //so +4 to criticals (on top of usual Ipsha -1 , giving +3 total :) )
		
        $this->forwardDefense = 18;
        $this->sideDefense = 14;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 1;
        $this->rollcost = 0;
        $this->pivotcost = 2;
	$this->gravitic = true;
        
	$this->iniativebonus = 0 *5; //THIS IS A CAPITAL SHIP, despite HCV arrangement!
	    
	    
        
        //$this->addPrimarySystem(new MagGravReactor(4, 28, 0, 60));
	$this->addPrimarySystem(0, new MagGravReactor(4, 28, 0, 45+5));
	$this->addPrimarySystem(1, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 5, 7));
        $this->addPrimarySystem(3, new Engine(4, 30, 0, 4, 4));
        //$this->addPrimarySystem(new Hangar(4, 6));
	$this->addPrimarySystem(4, new SparkField(4, 0, 0, 0, 360));
        $this->addPrimarySystem(5, new MagGraviticThruster(4, 13, 0, 99, 1));
        $this->addPrimarySystem(6, new MagGraviticThruster(4, 13, 0, 99, 1));
        $this->addPrimarySystem(7, new MagGraviticThruster(4, 13, 0, 99, 2));
        $this->addPrimarySystem(8, new MagGraviticThruster(4, 13, 0, 99, 2));	    
	    	 
	$this->addLeftSystem(9, new EmBolter(4, 0, 0, 120, 240, true));
	$this->addLeftSystem(10, new EmBolter(4, 0, 0, 120, 240, true));
	$this->addLeftSystem(11, new EmBolter(4, 0, 0, 120, 240, true));
	$this->addLeftSystem(12, new EmBolter(4, 0, 0, 300, 60));
	$this->addLeftSystem(13, new EmBolter(4, 0, 0, 300, 60));
	$this->addLeftSystem(14, new EmBolter(4, 0, 0, 300, 60));   
	$this->addLeftSystem(15, new MagGraviticThruster(4, 15, 0, 99, 3));
		
	$this->addRightSystem(16, new EmBolter(4, 0, 0, 120, 240, true));
	$this->addRightSystem(17, new EmBolter(4, 0, 0, 120, 240, true));
	$this->addRightSystem(18, new EmBolter(4, 0, 0, 120, 240, true));
	$this->addRightSystem(19, new EmBolter(4, 0, 0, 300, 60));
	$this->addRightSystem(20, new EmBolter(4, 0, 0, 300, 60));
	$this->addRightSystem(21, new EmBolter(4, 0, 0, 300, 60));
        $this->addRightSystem(22, new MagGraviticThruster(4, 15, 0, 99, 4));
		
		
        $this->addLeftSystem(23, new Structure(4, 60));
        $this->addRightSystem(24, new Structure(4, 60));
        $this->addPrimarySystem(26, new Structure(4, 52));
		
		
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
				10 => "EM Bolter",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				10 => "EM Bolter",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}
?>

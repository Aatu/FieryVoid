<?php declare(strict_types=1);
class OsatStarsphere extends OSAT{
	/*Showdowns-7 unit*/
    /*Ipsha general:
     - remember about EM hardening!
     - EM hardening follows the tabletop rules (WeaponEM, specialWeapons.php) - the old -1 overall crit/dropout stand-in is gone (2026-10-18)
     - remind player of the above in comments in fleet selection phase!
     - Singularity Drive replaced by standard engine
     - add Sensor power demand to Reactor output (it's considered 'baseline' for tabletop!)
    */
  
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 200;
        $this->faction = "Ipsha Baronies";
        $this->phpclass = "OsatStarsphere";
        $this->imagePath = "img/ships/IpshaBorgOSAT.png";	    
        	$this->canvasSize = 100;
        $this->shipClass = 'Starsphere OSAT';
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->notes .= '<br>EM hardened';	  
        $this->EMHardened = true; //EM Hardening - some weapons would check for this value!
        //$this->critRollMod = -1; //generalbonus to critical rolls! - FV's old stand-in for EM hardening, replaced by the tabletop rules (WeaponEM, OFFICERS_PLAN.md §9.22, 2026-10-18)
      
        $this->isd = 2225;
      
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;
      
        
    $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));    
	$this->addPrimarySystem(1, new MagGravReactor(4, 12, 0, 14+2));
	$this->addPrimarySystem(2, new Scanner(4, 7, 2, 5));
	$this->addAftSystem(3, new MagGraviticThruster(3, 6, 0, 99, 2));    
	$this->addPrimarySystem(4, new SparkField(2, 0, 0, 0, 360));   
	$this->addFrontSystem(5, new SurgeCannon(3, 0, 0, 300, 60)); 
	$this->addFrontSystem(6, new SurgeCannon(3, 0, 0, 300, 60)); 
	$this->addFrontSystem(7, new SurgeCannon(3, 0, 0, 300, 60)); 
	$this->addFrontSystem(8, new SurgeCannon(3, 0, 0, 300, 60)); 
	    
      
      
      
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(10, new Structure(4, 26));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
      
      
	
        $this->hitChart = array(
          0=> array(
            9 => "Structure",
            11 => "2:Thruster",
            15 => "1:Surge Cannon",
            17 => "Scanner",
            19 => "Reactor",
            20 => "Spark Field",
          ),
        );
      
    }
}

?>

<?php declare(strict_types=1);
class BAEscortCarrierLCVRails extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 350;
        $this->faction = "Belt Alliance";
        $this->phpclass = "BAEscortCarrierLCVRails";
        $this->imagePath = "img/ships/BAEscortCarrier2.png";
        $this->shipClass = "BA Escort LCV Carrier";
			$this->variantOf = "BA Escort Carrier";
        $this->occurence = "common";
        $this->fighters = array("LCVs"=>2, "heavy"=>12); //"heavy" are external racks

        $this->isd = 2235;
        
		$this->notes = "This ship is intended to allow Belters to field LCVs in pickup battle."; //by the fluff such a ship is not needed for them! as they don't project power beyond areas where LCVs can get on their own
	    $this->unofficial = 'S'; //Semi-official - added as reasonably close to official ship, while expanding Belters options in regards to fielding LCVs
		
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
      
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 9, 2));
        $this->addPrimarySystem(4, new Thruster(4, 15, 0, 5, 3));
        $this->addPrimarySystem(5, new Thruster(4, 15, 0, 5, 4));
		$this->addPrimarySystem(6, new Hangar(4, 2, 1));
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addPrimarySystem(7, $LCVRail);
        $LCVRail = new DockingCollar(3, 8);
        $LCVRail->displayName = "LCV Rail";
        $this->addPrimarySystem(8, $LCVRail);
        
        $this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(4, 8, 0, 3, 1));
		$this->addFrontSystem(12, new MedBlastCannon(3, 0, 0, 240, 60));
		$this->addFrontSystem(13, new MedBlastCannon(3, 0, 0, 300, 120));
        $this->addFrontSystem(14, new BAInterceptorMkI(3, 4, 1, 270, 90));    
		$this->addFrontSystem(15, new StdParticleBeam(2, 4, 1, 240, 60));
		$this->addFrontSystem(16, new StdParticleBeam(2, 4, 1, 300, 120)); 
        $this->addFrontSystem(17, new FighterRail(4, 3, 3, 0, 'heavy'));
        $this->addFrontSystem(18, new FighterRail(4, 3, 3, 0, 'heavy'));        

        $this->addAftSystem(19, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(21, new Thruster(4, 10, 0, 3, 2));
        $this->addAftSystem(22, new StdParticleBeam(2, 4, 1, 120, 360));
        $this->addAftSystem(23, new StdParticleBeam(2, 4, 1, 0, 240));
        $this->addAftSystem(24, new BAInterceptorMkI(3, 4, 1, 90, 270));  
        $this->addAftSystem(25, new FighterRail(4, 3, 3, 0, 'heavy'));
        $this->addAftSystem(26, new FighterRail(4, 3, 3, 0, 'heavy'));         
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 4, 36));
        $this->addPrimarySystem(29, new Structure( 4, 45));
        $this->addAftSystem(30, new Structure( 4, 36));
        
        $this->hitChart = array(
        	0=> array(
        		5 => "Thruster",
        		10 => "Structure",
        		12 => "Engine",
        		14 => "Scanner",
        		15 => "Hangar",
                17 => "LCV Rail",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		6 => "Thruster",
        		8 => "Medium Blast Cannon",
        		10 => "Standard Particle Beam",
        		11 => "BA Interceptor I",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		8 => "Standard Particle Beam",
        		9 => "BA Interceptor I",
        		18 => "Structure",
        		20 => "Primary",           			
        	),
        );
    }
}
?>

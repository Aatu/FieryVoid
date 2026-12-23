<?php declare(strict_types=1);
class FessaRails extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 275;
		$this->faction = "Balosian Underdwellers";
        $this->phpclass = "FessaRails";
        $this->imagePath = "img/ships/Hassa.png";
        $this->shipClass = "Fessa Warship";
        $this->canvasSize = 200;
		$this->fighters = array("cargo shuttles"=>4);         
        
        $this->forwardDefense = 12;
        $this->sideDefense = 17;
        $this->fighters = array("heavy" => 6); //fighters on external racks!
        $this->occurence = "common";
        //$this->variantOf = 'Hassa Freighter'; //freighter will be in Civilians directory
       	$this->isd = 2239;        
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 0;
        $this->pivotcost = 0;
        
		$this->iniativebonus = -2 *5;

	//official SCS says that Ion Cannons and a pair of SPBs are on PRIMARY... but with hit chart saying they're hittable from the Front and Aft only, respectively.
	//I will change them to be shown on appropriate locations - this would be much more practical and intuitive
	///(SCS locations make sense due to where the weapons physically fit into the converted freighter, but do not make sense for hit chart)
		
        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new Scanner(3, 8, 2, 4));
 	    $this->addPrimarySystem(2, new Engine(3, 6, 0, 6, 4));
        $this->addPrimarySystem(3, new Hangar(3, 4, 1));
        $this->addAftSystem(4, new StdParticleBeam(2, 4, 1, 0, 360));
        $this->addAftSystem(5, new StdParticleBeam(2, 4, 1, 0, 360));  
        $this->addFrontSystem(6, new IonCannon(3, 6, 4, 240, 0));
        $this->addFrontSystem(7, new IonCannon(3, 6, 4, 0, 120));
        $this->addPrimarySystem(8, new Thruster(2, 10, 0, 2, 3));
        $this->addPrimarySystem(9, new Thruster(2, 10, 0, 2, 4));
		$this->addFrontSystem(10, new FighterRail(3, 3, 3, 0, 'heavy'));
		$this->addFrontSystem(11, new FighterRail(3, 3, 3, 0, 'heavy'));                

        $this->addFrontSystem(12, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(13, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(14, new CnC(3, 5, 0, 0));
        $this->addFrontSystem(15, new StdParticleBeam(2, 4, 1, 0, 360));
        $this->addFrontSystem(16, new StdParticleBeam(2, 4, 1, 0, 360));

        $this->addAftSystem(17, new Thruster(2, 8, 0, 2, 2));
		$this->addAftSystem(18, new Thruster(2, 8, 0, 2, 2));
		$this->addAftSystem(19, new Thruster(2, 8, 0, 2, 2));
  
        $this->addPrimarySystem(21, new Structure(3, 53+6)); //6 for external racks
		
        $this->hitChart = array(
            0 => array(
                10 => "Thruster",
                13 => "Scanner",
                16 => "Engine",
                18 => "Hangar",
                20 => "Reactor",
            ),
            1 => array(
                4 => "Thruster",
                7 => "Standard Particle Beam", //only front ones, correct - as I think by comparing with Hassa!
                9 => "C&C",                
                11 => "Ion Cannon",
                17 => "Structure",
                20 => "Primary",
            ),
            2 => array(
                4 => "Thruster",
				9 => "Standard Particle Beam",
                15 => "Structure",
                20 => "Primary",
            ),
        );
    }
}
?>

<?php declare(strict_types=1);
class QShip extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
		$this->faction = "Civilians";
        $this->phpclass = "QShip";
        $this->imagePath = "img/ships/civilianFreighter.png";
        $this->shipClass = "Commercial Freighter (Q-Ship)";
        $this->canvasSize = 100;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->isd = 2196;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 999;
        $this->pivotcost = 999;
		$this->iniativebonus = 0;
		$this->fighters = array("normal"=>6);
		         
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 3, 4));
        $this->addPrimarySystem(3, new Engine(3, 6, 0, 6, 3));
		$this->addPrimarySystem(4, new Hangar(3, 8));
		$this->addPrimarySystem(5, new StdParticleBeam(2, 4, 2, 0, 360));
		$this->addPrimarySystem(6, new Thruster(2, 10, 0, 3, 3));
		$this->addPrimarySystem(7, new Thruster(2, 10, 0, 3, 4));
		$this->addPrimarySystem(8, new ReloadRack(3, 9));
		
        $this->addFrontSystem(9, new Thruster(2, 8, 0, 5, 1));
        $this->addFrontSystem(10, new HeavyPlasma(2, 8, 5, 180, 360));
        $this->addFrontSystem(11, new HeavyPlasma(2, 8, 5, 0, 180));
        $this->addFrontSystem(12, new SMissileRack(2, 6, 0, 180, 360));
        $this->addFrontSystem(13, new SMissileRack(2, 6, 0, 0, 180));
        
        $this->addAftSystem(14, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(15, new HeavyPlasma(2, 8, 5, 180, 360));
        $this->addAftSystem(16, new HeavyPlasma(2, 8, 5, 0, 180));
        $this->addAftSystem(17, new SMissileRack(2, 6, 0, 180, 360));
        $this->addAftSystem(18, new SMissileRack(2, 6, 0, 0, 180));
        
        $this->addPrimarySystem(20, new Structure( 3, 56));
        
        $this->hitChart = array(
        		0=> array(
        				6 => "Thruster",
        				7 => "Reload Rack",
        				9 => "Standard Particle Beam",
        				12 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				6 => "Thruster",
        				8 => "Heavy Plasma Cannon",
        				10 => "Class-S Missile Rack",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Heavy Plasma Cannon",
        				10 => "Class-S Missile Rack",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>

<?php declare(strict_types=1);
class Brigantine extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Raiders";
        $this->phpclass = "Brigantine";
        $this->imagePath = "img/ships/RaiderBrigantine.png";
        $this->shipClass = "Brigantine";
        $this->occurence = "common";
        $this->fighters = array("normal"=>6);
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2243;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 5));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(3, 8));
        $this->addPrimarySystem(5, new CargoBay(3, 30));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(3, 13, 0, 4, 4));
        $this->addPrimarySystem(8, new MediumPlasma(3, 5, 3, 0, 360));
        $this->addPrimarySystem(9, new MediumPlasma(3, 5, 3, 0, 360));

        $this->addFrontSystem(10, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(12, new TwinArray(2, 6, 2, 270, 90));
        $this->addFrontSystem(13, new MediumPulse(3, 6, 3, 240, 360));
        $this->addFrontSystem(14, new StdParticleBeam(2, 4, 1, 240, 360));
        $this->addFrontSystem(15, new StdParticleBeam(2, 4, 1, 0, 120));
        $this->addFrontSystem(16, new MediumPulse(3, 6, 3, 0, 120));
        
        $this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addAftSystem(19, new TwinArray(2, 6, 2, 90, 270));
        $this->addAftSystem(20, new Thruster(3, 12, 0, 5, 2));
        $this->addAftSystem(21, new CargoBay(3, 30));
        $this->addAftSystem(22, new Thruster(3, 12, 0, 5, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 3, 38));
        $this->addPrimarySystem(25, new Structure( 4, 42));
        $this->addAftSystem(26, new Structure( 3, 30));

        $this->hitChart = array (
        		0=> array (
        				6=>"Structure",
        				8=>"Cargo Bay",
        				10=>"Thruster",
        				12=>"Medium Plasma Cannon",
        				14=>"Scanner",
        				16=>"Engine",
        				17=>"Hangar",
        				19=>"Reactor",
        				20=>"C&C",
        		),
        		1=> array (
        				4=>"Thruster",
        				6=>"Standard Particle Beam",
        				8=>"Twin Array",
        				10=>"Medium Pulse Cannon",
        				18=>"Structure",
        				20=>"Primary",
        		),
        		2=> array(
        				6=>"Thruster",
        				8=>"Standard Particle Beam",
        				10=>"Twin Array",
        				12=>"Cargo Bay",
        				18=>"Structure",
        				20=>"Primary",
        		),
        );
    }
}


?>

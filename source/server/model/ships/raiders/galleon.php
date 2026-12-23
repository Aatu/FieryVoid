<?php declare(strict_types=1);
class Galleon extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Raiders";
        $this->phpclass = "Galleon";
        $this->imagePath = "img/ships/Raidergalleon.png";
        $this->shipClass = "Galleon";
        $this->occurence = "common";
        $this->fighters = array("light"=>12);
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2197;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 4;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(4, 11, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(3, 8));
        $this->addPrimarySystem(5, new Hangar(3, 8));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(3, 13, 0, 4, 4));
        $this->addPrimarySystem(8, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addPrimarySystem(9, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addPrimarySystem(10, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addPrimarySystem(11, new StdParticleBeam(2, 4, 1, 0, 180));
        $cargoA = new CargoBay(3, 80);
        $cargoA->displayName = "Cargo Bay A";
        $cargoB = new CargoBay(3, 80);
        $cargoB->displayName = "Cargo Bay B";
        $this->addPrimarySystem(12, $cargoA); 
        $this->addPrimarySystem(13, $cargoB);

        $this->addFrontSystem(14, new Thruster(3, 14, 0, 6, 1));
        $this->addFrontSystem(15, new ParticleCannon(3, 8, 7, 240, 360));
        $this->addFrontSystem(16, new MediumPlasma(3, 5, 3, 240, 360));
        $this->addFrontSystem(17, new MediumPlasma(3, 5, 3, 0, 120));
        $this->addFrontSystem(18, new ParticleCannon(3, 8, 8, 0, 120));
       // $this->addFrontSystem(new CargoBay(3, 80));

        $this->addAftSystem(19, new Thruster(4, 20, 0, 8, 2));
        //$this->addAftSystem(new CargoBay(3, 80));
        $this->addAftSystem(20, new TwinArray(2, 6, 2, 180, 360));
        $this->addAftSystem(21, new TwinArray(2, 6, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 40));
        $this->addAftSystem(23, new Structure( 4, 40));
        $this->addPrimarySystem(25, new Structure( 4, 40));

        $this->hitChart = array (
        		0=> array (
        				5=>"Structure", //6 but then Cargo Bays can't be even
        				8=>"Cargo Bay A",
                        11=>"Cargo Bay B",
        				13=>"Scanner",
        				15=>"Engine",
        				17=>"Hangar",
        				19=>"Reactor",
        				20=>"C&C",
        		),
        		1=> array (
        				4=>"Thruster",
        				6=>"0:Standard Particle Beam",
        				8=>"Medium Plasma Cannon",
        				10=>"Particle Cannon",
        				13=>"0:Cargo Bay A",
        				18=>"Structure",
        				20=>"Primary",
        		),
        		2=> array(
        				4=>"Thruster",
        				6=>"0:Standard Particle Beam",
        				8=>"Twin Array",
        				11=>"0:Cargo Bay B",
        				18=>"Structure",
        				20=>"Primary",
        		),
        );
    }
}


?>

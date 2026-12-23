<?php declare(strict_types=1);
class torkoth extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 375;
        $this->faction = "Hurr Republic";
        $this->phpclass = "Torkoth";
        $this->imagePath = "img/ships/hurrOrak.png";
        $this->shipClass = "Torkoth Fast Frigate";
   
        $this->occurence = "uncommon";
        $this->variantOf = 'Orak Frigate';
        $this->isd = 2235;
	$this->fighters = array("normal"=>6);
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 5));
        $this->addPrimarySystem(3, new Thruster(3, 8, 0, 3, 3));
        $this->addPrimarySystem(4, new Thruster(3, 8, 0, 3, 4));
	$this->addPrimarySystem(5, new Hangar(2, 8));
        
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
	$this->addFrontSystem(8, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(9, new MediumPlasma(4, 5, 3, 300, 60));
	$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 270, 90));
        
        $this->addAftSystem(11, new Thruster(3, 16, 0, 6, 2));
	$this->addAftSystem(12, new Engine(4, 15, 0, 6, 5));
	$this->addAftSystem(13, new Engine(4, 8, 0, 2, 5));
        $this->addAftSystem(14, new StdParticleBeam(2, 4, 1, 90, 270));
        $this->addAftSystem(15, new StdParticleBeam(2, 4, 1, 90, 270));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(16, new Structure( 5, 42));
        $this->addPrimarySystem(18, new Structure( 5, 45));
        $this->addAftSystem(19, new Structure( 5, 50));
        
        $this->hitChart = array(
        	0=> array(
        		9 => "Structure",
        		12 => "Thruster",
        		15 => "Scanner",
        		16 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		4 => "Thruster",
        		8 => "Medium Plasma Cannon",
        		11 => "Standard Particle Beam",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		8 => "Standard Particle Beam",
			14 => "Engine",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        );
    }
}
?>

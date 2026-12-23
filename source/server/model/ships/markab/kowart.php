<?php declare(strict_types=1);
class Kowart extends BaseShip{
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        $this->pointCost = 300;
        $this->faction = "Markab Theocracy";
        $this->phpclass = "Kowart";
        $this->isd = 2010;        
        $this->imagePath = "img/ships/MarkabAssaultShip.png"; //needs to be changed
        $this->shipClass = "Kowart Rescue Cruiser";
        $this->shipSizeClass = 3;
        $this->canvasSize = 200;
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 6;
        $this->variantOf = 'Mafka Transport Cruiser';
        $this->occurence = "rare";
        $this->iniativebonus -15;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("medical shuttles"=>8);         
		//actually a very, very special humanitarian ship - see Variants 3 for details
        
        $this->addPrimarySystem(0, new Reactor(4, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 6, 5));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(4, 8, 2, 0, 'shuttles'));
        
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new ScatterGun(2, 0, 0, 270, 90));
        $this->addFrontSystem(8, new CargoBay(3, 36));
        $this->addFrontSystem(9, new Hangar(4, 4));
        
        $this->addAftSystem(10, new Thruster(3, 15, 0, 5, 2));
        $this->addAftSystem(11, new Thruster(3, 15, 0, 5, 2));
	$this->addAftSystem(12, new CargoBay(3, 16));
	$this->addAftSystem(13, new CargoBay(3, 40));
	$this->addAftSystem(14, new CargoBay(3, 16));
	$this->addAftSystem(15, new ScatterGun(2, 0, 0, 90, 270));
		
	$this->addLeftSystem(16, new ScatterGun(2, 0, 0, 180, 60));
        $this->addLeftSystem(17, new Thruster(3, 13, 0, 4, 3));
        
        $this->addRightSystem(18, new ScatterGun(2, 0, 0, 300, 180));
        $this->addRightSystem(19, new Thruster(3, 13, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(20, new Structure( 4, 48));
        $this->addAftSystem(21, new Structure( 4, 40));
        $this->addLeftSystem(22, new Structure( 4, 56));
        $this->addRightSystem(23, new Structure( 4, 56));
        $this->addPrimarySystem(25, new Structure( 4, 40));
    
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    12 => "Scanner",
                    15 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
            		6 => "Cargo Bay",
            		8 => "Hangar",
            		10 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
            		10 => "Cargo Bay",
            		12 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    5 => "Thruster",
                    7 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    5 => "Thruster",
                    7 => "Scattergun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}

<?php declare(strict_types=1);
class BrikortaEarly extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 470;
	$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "BrikortaEarly";
        $this->imagePath = "img/ships/ikorta.png";
        $this->shipClass = "Brikorta Light Carrier (Early)";
        $this->variantOf = "Ikorta Light Assault Cruiser";
        $this->occurence = "uncommon";
        $this->fighters = array("light"=>12);

		$this->notes = 'Ly-Nakir Industries';//Corporation producing the design
        $this->isd = 2232;
		
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(7, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(8, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 12, 6, 8));
        $this->addPrimarySystem(3, new Engine(6, 14, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(6, 14));
		$this->addPrimarySystem(5, new ShieldGenerator(6, 10, 2, 1));
        $this->addAftSystem(6, new GraviticThruster(6, 15, 0, 6, 1));
        $this->addAftSystem(7, new GraviticThruster(6, 18, 0, 10, 2));
        $this->addAftSystem(8, new GraviticBolt(4, 5, 2, 90, 270));

        $this->addLeftSystem(9, new GraviticBolt(4, 5, 2, 240, 60));
        $this->addLeftSystem(10, new MediumLaser(5, 6, 5, 240, 0));
        $this->addLeftSystem(11, new GraviticThruster(6, 15, 0, 6, 3));
        $this->addLeftSystem(12, new GraviticShield(0, 6, 0, 3, 180, 360));

        $this->addRightSystem(13, new GraviticBolt(4, 5, 2, 300, 120));
        $this->addRightSystem(14, new MediumLaser(5, 6, 5, 0, 120));
        $this->addRightSystem(15, new GraviticThruster(6, 15, 0, 6, 4));
        $this->addRightSystem(16, new GraviticShield(0, 6, 0, 3, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(18, new Structure(7, 40));
        $this->addLeftSystem(19, new Structure(6, 48));
        $this->addRightSystem(20, new Structure(6, 48));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "2:Thruster",
					11 => "2:Gravitic Bolt",
					14 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			3=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",
					8 => "Medium Laser",
					10 => "Gravitic Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",
					8 => "Medium Laser",
					10 => "Gravitic Bolt",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

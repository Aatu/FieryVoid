<?php declare(strict_types=1);
class wlcChlonasVaKan extends MediumShipLeftRight{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 525;
        $this->phpclass = "wlcChlonasVaKan";
        $this->imagePath = "img/ships/ChlonasVaKan.png";
        $this->canvasSize = 200;
        $this->shipClass = "Va'Kan Battle Frigate";
        $this->agile = true;
	    $this->limited = 33;
		$this->faction = "Ch'Lonas Cooperative";
		$this->isd = 2258;
		$this->unofficial = true;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 13 *5;
         
        $this->addPrimarySystem(0, new Reactor(5, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(3, 1));
      	$this->addFrontSystem(5, new CustomGatlingMattergunHeavy(4, 0, 0, 300, 60));  
      	$this->addAftSystem(6, new Thruster(4, 10, 0, 5, 1));
        $this->addAftSystem(7, new Thruster(4, 21, 0, 10, 2));


        $this->addLeftSystem(8, new AssaultLaser(3, 6, 4, 240, 360));
        $this->addLeftSystem(9, new CustomMatterStream(3, 0, 0, 240, 60));
        $this->addLeftSystem(10, new CustomGatlingMattergunLight(2, 0, 0, 180, 360));
        $this->addLeftSystem(11, new CustomGatlingMattergunLight(2, 0, 0, 180, 360));
       	$this->addLeftSystem(12, new Thruster(4, 11, 0, 6, 3));


        $this->addRightSystem(13, new AssaultLaser(3, 6, 4, 0, 120));
        $this->addRightSystem(14, new CustomMatterStream(3, 0, 0, 300, 120));
        $this->addRightSystem(15, new CustomGatlingMattergunLight(2, 0, 0, 0, 180));
        $this->addRightSystem(16, new CustomGatlingMattergunLight(2, 0, 0, 0, 180));
 		$this->addRightSystem(17, new Thruster(4, 11, 0, 6, 4));
 		      
        $this->addPrimarySystem(19, new Structure( 4, 44));


	//d20 hit chart
		$this->hitChart = array(
			
			0=> array(
				8 => "2:Thruster",
				11 => "1:Heavy Gatling Mattergun",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),

			3=> array(
				4 => "Thruster",
				6 => "Assault Laser",
				8 => "Matter Stream",
				10 => "Light Gatling Mattergun",
				16 => "Structure",
				20 => "Primary",
			),

			4=> array(
				4 => "Thruster",
				6 => "Assault Laser",
				8 => "Matter Stream",
				10 => "Light Gatling Mattergun",
				16 => "Structure",
				20 => "Primary",
			),


		);


    }
}
?>
<?php declare(strict_types=1);
class wlcChlonasOnKashiDD extends HeavyCombatVesselLeftRight{
    /*Ch'Lonas On'Kashi destroyer*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->phpclass = "wlcChlonasOnKashiDD";
        $this->imagePath = "img/ships/ChlonasEsKashi.png";
        $this->canvasSize = 200;
        $this->shipClass = "On'Kashi Support Destroyer";
        $this->fighters = array("light"=>6);
	    
	    
        $this->faction = "Ch'Lonas Cooperative";
        $this->variantOf = "Es'Kashi Destroyer";
	    $this->occurence = "uncommon";
		$this->isd = 2247;
		$this->unofficial = true;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 35;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(3, 10)); //for a flight of light fighters
        $this->addAftSystem(5, new Thruster(4, 15, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(4, 21, 0, 8, 2));
        $this->addFrontSystem(7, new CustomGatlingMattergunMedium(4, 0, 0, 270, 90));
        
        $this->addLeftSystem(8, new Thruster(4, 15, 0, 4, 3));
        $this->addLeftSystem(9, new CustomGatlingMattergunMedium(3, 0, 0, 240, 360));
        $this->addLeftSystem(10, new CustomGatlingMattergunLight(2, 0, 0, 180, 360));
        $this->addLeftSystem(11, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addLeftSystem(12, new LightParticleBeamShip(2, 2, 1, 180, 360));

        $this->addRightSystem(13, new Thruster(4, 15, 0, 4, 4));
        $this->addRightSystem(14, new CustomGatlingMattergunMedium(3, 0, 0, 0, 120));
        $this->addRightSystem(15, new CustomGatlingMattergunLight(2, 0, 0, 0, 180));
        $this->addRightSystem(16, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(17, new LightParticleBeamShip(2, 2, 1, 0, 180));

        
        
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addLeftSystem(18, new Structure( 4, 44));
        $this->addRightSystem(19, new Structure( 4, 44));
        $this->addPrimarySystem(21, new Structure( 5, 36 ));
        
        
		//d20 hit chart
		$this->hitChart = array(
			
			0=> array(
				5 => "Structure",
				7 => "1:Gatling Mattergun",
				11 => "2:Thruster",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			3=> array(
				6 => "Thruster",
				9 => "Gatling Mattergun",
				10 => "Light Gatling Mattergun",
				12 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				6 => "Thruster",
				9 => "Gatling Mattergun",
				10 => "Light Gatling Mattergun",
				12 => "Light Particle Beam",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}
?>

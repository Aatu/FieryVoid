<?php declare(strict_types=1);
class wlcChlonasOnThariCVA2253 extends BaseShipNoFwd{
    /*Ch'Lonas On'Thari Attack Carrier, 2253 refit*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        $this->pointCost = 770; //estimated by me, as value on SCS was clearly based on different pricing of base ship!
        $this->phpclass = "wlcChlonasOnThariCVA2253";
        $this->imagePath = "img/ships/ChlonasOnthari.png";
        $this->canvasSize = 200;
        $this->shipClass = "On'Thari Attack Carrier (2253)";
        $this->fighters = array("heavy" => 12, "light"=>12);
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        $this->turncost = 0.75;
        $this->turndelaycost = 0.75;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
	    
	    $this->faction = "Ch'Lonas Cooperative";
        $this->variantOf = "On'Thari Attack Carrier";
	    $this->occurence = "common";
        $this->limited = 33;
	    $this->isd = 2253;
	    $this->unofficial = true;
        
        $this->iniativebonus = 1*5;
        $this->addPrimarySystem(0, new Reactor(5, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 18, 5, 7));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(4, 14)); //hangar for a squadron of light fighters    
      
        $this->addLeftSystem(5, new Thruster(3, 10, 0, 3, 1)); //Retro
        $this->addLeftSystem(6, new Thruster(3, 15, 0, 5, 3)); //Port
        $this->addLeftSystem(7, new Hangar(4, 6));//hangar for a flight of heavy fighters
	    $this->addLeftSystem(8, new CustomGatlingMattergunLight(2, 0, 0, 240, 60));
	    $this->addLeftSystem(9, new CustomGatlingMattergunLight(2, 0, 0, 180, 0));
	    $this->addLeftSystem(10, new CustomPulsarLaser(4, 0, 0, 240, 0));
	    $this->addLeftSystem(11, new CustomMatterStream(4, 0, 0, 300, 60));
	    $this->addLeftSystem(12, new CustomGatlingMattergunHeavy(4, 0, 0, 240, 0));
      

        $this->addRightSystem(13, new Thruster(3, 10, 0, 3, 1)); //Retro
        $this->addRightSystem(14, new Thruster(3, 15, 0, 5, 4)); //Stbd
        $this->addRightSystem(15, new Hangar(4, 6));//hangar for a flight of heavy fighters
	    $this->addRightSystem(16, new CustomGatlingMattergunLight(2, 0, 0, 300, 120));
	    $this->addRightSystem(17, new CustomGatlingMattergunLight(2, 0, 0, 0, 180));
	    $this->addRightSystem(18, new CustomPulsarLaser(4, 0, 0, 0, 120));
	    $this->addRightSystem(19, new CustomMatterStream(4, 0, 0, 300, 60));
	    $this->addRightSystem(20, new CustomGatlingMattergunHeavy(4, 0, 0, 0, 120));
            
      
	      $this->addAftSystem(21, new CustomGatlingMattergunLight(2, 0, 0, 180, 0));
	      $this->addAftSystem(22, new CustomGatlingMattergunLight(2, 0, 0, 0, 180));
	      $this->addAftSystem(23, new CustomHeavyMatterCannon(4, 0, 0, 120, 240));
	      $this->addAftSystem(24, new CustomHeavyMatterCannon(4, 0, 0, 120, 240));
	      $this->addAftSystem(25, new JumpEngine(5, 10, 6, 40));
        $this->addAftSystem(26, new Thruster(3, 14, 0, 5, 2)); //Main
        $this->addAftSystem(27, new Thruster(3, 14, 0, 5, 2)); //Main
      
      
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addLeftSystem(28, new Structure( 4, 64));
        $this->addRightSystem(29, new Structure( 4, 64));
        $this->addAftSystem(30, new Structure( 4, 45));
        $this->addPrimarySystem(32, new Structure( 5, 50));
      
      
        //d20 hit chart
        $this->hitChart = array(		
          0=> array( //PRIMARY
            8 => "Structure",
            11 => "Scanner",
            13 => "Hangar",
            16 => "Engine",
            19 => "Reactor",
            20 => "C&C",
          ),
          2=> array( //Aft
            5 => "Thruster",
            8 => "Heavy Matter Cannon",
            10 => "Light Gatling Mattergun",
            12 => "Jump Engine",
            18 => "Structure",
            20 => "Primary",
          ),
          3=> array( //Port
            5 => "Thruster", //no differentiation Retro/side
            6 => "Hangar",
            7 => "Heavy Gatling Mattergun",
            8 => "Matter Stream",
            10 => "Pulsar Laser",
            12 => "Light Gatling Mattergun",
            18 => "Structure",
            20 => "Primary",
          ),
          4=> array( //Stbd
            5 => "Thruster", //no differentiation Retro/side
            6 => "Hangar",
            7 => "Heavy Gatling Mattergun",
            8 => "Matter Stream",
            10 => "Pulsar Laser",
            12 => "Light Gatling Mattergun",
            18 => "Structure",
            20 => "Primary",
          ),
        );
      
    }
}
?>

<?php declare(strict_types=1);

class Nightfalcon extends BaseShipNoAft{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 725;
        $this->faction = "Drazi Freehold";
        $this->phpclass = "Nightfalcon";
        $this->imagePath = "img/ships/drazi/DraziStormfalcon.png";
        $this->shipClass = "Nightfalcon Heavy Carrier";
        $this->fighters = array("light" => 12, "superheavy" => 3);
        $this->occurence = "rare";
        $this->variantOf = 'Stormfalcon Heavy Cruiser';
        $this->isd = 2243;
        $this->limited = 33;
        $this->canvasSize = 200;

        $this->forwardDefense = 15;
        $this->sideDefense = 14;

        $this->turncost = 0.5;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 5;
        $this->pivotcost = 3;
        
        $this->iniativebonus = 10;

        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 6, 8));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 8, 3));
        $this->addAftSystem(4, new JumpEngine(5, 10, 5, 36));
        $this->addPrimarySystem(5, new Hangar(4, 14, 12));
        $this->addPrimarySystem(6, new Catapult(5, 6, 1));
        $this->addAftSystem(7, new Thruster(5, 21, 0, 8, 2));

        $this->addFrontSystem(8, new ParticleCutter(3, 8, 3, 240, 0));
        $this->addFrontSystem(9, new ParticleCannon(4, 8, 7, 270, 90));
        $this->addFrontSystem(10, new ParticleCutter(3, 8, 3, 0, 120));
        $this->addFrontSystem(11, new Thruster(4, 13, 0, 4, 1));
        $this->addFrontSystem(12, new Thruster(4, 13, 0, 4, 1));
        $this->addFrontSystem(13, new Catapult(4, 6, 1));
        $this->addFrontSystem(14, new Catapult(4, 6, 1));

        $this->addLeftSystem(15, new ParticleCannon(3, 8, 7, 240, 0));
        $this->addLeftSystem(16, new ParticleCannon(3, 8, 7, 240, 0));
        $this->addLeftSystem(17, new TwinArray(3, 6, 2, 180, 0));
        $this->addLeftSystem(18, new Thruster(4, 15, 0, 5, 3));

        $this->addRightSystem(19, new ParticleCannon(3, 8, 7, 0, 120));
        $this->addRightSystem(20, new ParticleCannon(3, 8, 7, 0, 120));
        $this->addRightSystem(21, new TwinArray(3, 6, 2, 0, 180));
        $this->addRightSystem(22, new Thruster(4, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 56));
        $this->addLeftSystem(24, new Structure( 4, 44));
        $this->addRightSystem(25, new Structure( 4, 44));
        $this->addPrimarySystem(27, new Structure( 5, 44));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				9 => "2:Jump Engine",
        				11 => "2:Thruster",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				18 => "Catapult",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "Particle Cutter",
        				8 => "Catapult",
        				9 => "Particle Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				8 => "Particle Cannon",
        				9 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				8 => "Particle Cannon",
        				9 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>

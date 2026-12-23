<?php declare(strict_types=1);
class gaimOutpost extends SmallStarBaseFourSections{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 600;
		$this->base = true;
		$this->smallBase = true;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimOutpost";
		$this->shipClass = "Outpost";
		$this->imagePath = "img/ships/GaimOutpost.png";
		$this->fighters = array("medium"=>12); 


		$this->shipSizeClass = 3; 
		$this->iniativebonus = -200; //no voluntary movement anyway
		$this->turncost = 0;
		$this->turndelaycost = 0;

		$this->forwardDefense = 16;
		$this->sideDefense = 16;

		$this->canvasSize = 200; 

		$this->isd = 2260;

		$this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 16, 0, 0)); 
		$this->addPrimarySystem(2, new Scanner(5, 20, 5, 8));
		$this->addPrimarySystem(3, new Hangar(5, 14, 12));

		$this->addFrontSystem(4, new ScatterGun(4, 8, 3, 300, 60));
		$this->addFrontSystem(5, new ScatterGun(4, 8, 3, 300, 60));
		$this->addFrontSystem(6, new ParticleConcentrator(4, 9, 7, 300, 60));
		$this->addFrontSystem(7, new ParticleConcentrator(4, 9, 7, 300, 60));
		$this->addFrontSystem(8, new PacketTorpedo(4, 6, 5, 300, 60));
		$this->addFrontSystem(9, new Bulkhead(0, 4));
		$this->addFrontSystem(10, new Bulkhead(0, 4));

		$this->addAftSystem(11, new ScatterGun(4, 8, 3, 120, 240));
		$this->addAftSystem(12, new ScatterGun(4, 8, 3, 120, 240));
		$this->addAftSystem(13, new ParticleConcentrator(4, 9, 7, 120, 240));
		$this->addAftSystem(14, new ParticleConcentrator(4, 9, 7, 120, 240));
		$this->addAftSystem(15, new PacketTorpedo(4, 6, 5, 120, 240));
		$this->addAftSystem(16, new Bulkhead(0, 4));
		$this->addAftSystem(17, new Bulkhead(0, 4));
		
		$this->addLeftSystem(18, new ScatterGun(4, 8, 3, 210, 330));
		$this->addLeftSystem(19, new ScatterGun(4, 8, 3, 210, 330));
		$this->addLeftSystem(20, new ParticleConcentrator(4, 9, 7, 210, 330));
		$this->addLeftSystem(21, new ParticleConcentrator(4, 9, 7, 210, 330));
		$this->addLeftSystem(22, new PacketTorpedo(4, 6, 5, 210, 330));
		$this->addLeftSystem(23, new Bulkhead(0, 4));
		$this->addLeftSystem(24, new Bulkhead(0, 4));
		
		$this->addRightSystem(25, new ScatterGun(4, 8, 3, 30, 150));
		$this->addRightSystem(26, new ScatterGun(4, 8, 3, 30, 150));
		$this->addRightSystem(27, new ParticleConcentrator(4, 9, 7, 30, 150));
		$this->addRightSystem(28, new ParticleConcentrator(4, 9, 7, 30, 150));
		$this->addRightSystem(29, new PacketTorpedo(4, 6, 5, 30, 150));
		$this->addRightSystem(30, new Bulkhead(0, 4));
		$this->addRightSystem(31, new Bulkhead(0, 4));
		/*replaced by TAGed versions!
		$this->addFrontSystem(new Structure( 4, 60));
		$this->addAftSystem(new Structure( 4, 60));
		$this->addLeftSystem(new Structure( 4, 60));
		$this->addRightSystem(new Structure( 4, 60));
		$this->addPrimarySystem(new Structure( 5, 60));
		*/
		$this->addPrimarySystem(33, new Structure( 5, 60));//needs to be called first for some reason - static call apparently fails for the first time...
		$this->addFrontSystem(34, Structure::createAsOuter(4, 60, 270,90));
		$this->addAftSystem(35, Structure::createAsOuter(4, 60, 90, 270));
		$this->addLeftSystem(36, Structure::createAsOuter(4, 60, 180, 360));
		$this->addRightSystem(37, Structure::createAsOuter(4, 60, 0, 180));
		
		$this->hitChart = array(			
			0=> array(
				12 => "Structure",
				14 => "Scanner",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "TAG:Packet Torpedo",
				8 => "TAG:Scattergun",
				10 => "TAG:Particle Concentrator",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				4 => "TAG:Packet Torpedo",
				8 => "TAG:Scattergun",
				10 => "TAG:Particle Concentrator",
				18 => "Structure",
				20 => "Primary",
			),	
			3=> array(
				4 => "TAG:Packet Torpedo",
				8 => "TAG:Scattergun",
				10 => "TAG:Particle Concentrator",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "TAG:Packet Torpedo",
				8 => "TAG:Scattergun",
				10 => "TAG:Particle Concentrator",
				18 => "Structure",
				20 => "Primary",
			),
		);



		
		}
    }
?>

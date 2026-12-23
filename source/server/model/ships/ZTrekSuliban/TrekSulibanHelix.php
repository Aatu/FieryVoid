<?php declare(strict_types=1);
class TrekSulibanHelix extends VreeCapital{

	function __construct(int $id, int $userid, string $name,  int $slot){
		parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 1100;
        $this->faction = "StarTrek (early) Suliban";
        $this->phpclass = "TrekSulibanHelix";
        $this->imagePath = "img/ships/StarTrek/SulibanHelix.png";
        $this->shipClass = "Suliban Helix";

	$this->unofficial = true;
	$this->isd = 2125;
        $this->fighters = array("normal"=>72);	

		$this->shipSizeClass = 3;
		$this->iniativebonus = -20;
		
        $this->turncost = 2;
        $this->turndelaycost = 2;
        $this->accelcost = 6;
        $this->rollcost = 999;
        $this->pivotcost = 0;	
        $this->gravitic = true;        	

		$this->forwardDefense = 19;
		$this->sideDefense = 19;

//--section--
		$this->addPrimarySystem(0, new Reactor(4, 40, 0, 0));
		$this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 12, 6, 6));
		$impulseDrive = new TrekImpulseDrive(4,30,0,2,7); //Impulse Drive is an engine in its own right, in addition to serving as hub for Nacelle output: $armour, $maxhealth, $powerReq, $output, $boostEfficiency
		$primaryCargo = new CargoBay(3, 40);
			$primaryCargo->startArc = 0;
			$primaryCargo->endArc = 360;
			$primaryCargo->repairPriority = 3; //higher repair priority = lower hit priority compared to outer cargo
		$this->addPrimarySystem(3, $primaryCargo);

//--section--
		$cargoBay = new CargoBay(2, 15);
			$cargoBay->startArc = 300;
			$cargoBay->endArc = 60;
			$this->addFrontSystem(4, $cargoBay);
		$this->addFrontSystem(5, new AntimatterTorpedo(2, 0, 0, 300, 60));		
		$cutter = new ParticleCutter(3, 8, 3, 300, 60);
		$cutter->addTag("Weapon");
        $this->addFrontSystem(6, $cutter);		
	$lightgun = new SWMediumLaser(2, 270, 90, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addFrontSystem(7, $lightgun);
	$lightgun = new SWMediumLaser(2, 270, 90, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addFrontSystem(8, $lightgun);
	
		$projection = new TrekShieldProjection(0, 15, 6, 300, 60, 'F');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 8, 2, 3, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(9, $projector);
			$projector = new TrekShieldProjector(1, 8, 2, 3, 300, 60, 'F'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addFrontSystem(10, $projector);
		$this->addFrontSystem(11, $projection);



//--section--
		$cargoBay = new CargoBay(2, 15);
			$cargoBay->startArc = 120;
			$cargoBay->endArc = 240;
			$this->addAftSystem(12, $cargoBay);
        $this->addAftSystem(13, new AntimatterTorpedo(2, 0, 0, 120, 240));
		$cutter = new ParticleCutter(3, 8, 3, 120, 240);
		$cutter->addTag("Weapon");
        $this->addAftSystem(14, $cutter);
	$lightgun = new SWMediumLaser(2, 90, 270, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addAftSystem(15, $lightgun);  
	$lightgun = new SWMediumLaser(2, 90, 270, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addAftSystem(16, $lightgun);  
	
		$projection = new TrekShieldProjection(0, 15, 6, 120, 240, 'A');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 8, 2, 3, 120, 240, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(17, $projector);
			$projector = new TrekShieldProjector(1, 8, 2, 3, 120, 240, 'A'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addAftSystem(18, $projector);
		$this->addAftSystem(19, $projection);      
     

//--section--
		$cargoBay = new CargoBay(2, 15);
			$cargoBay->startArc = 240;
			$cargoBay->endArc = 360;
			$this->addLeftFrontSystem(20, $cargoBay);
        $this->addLeftFrontSystem(21, new AntimatterTorpedo(2, 0, 0, 240, 360));
		$cutter = new ParticleCutter(3, 8, 3, 240, 360);
		$cutter->addTag("Weapon");
        $this->addLeftFrontSystem(22, $cutter);
	$lightgun = new SWMediumLaser(2, 210, 30, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addLeftFrontSystem(23, $lightgun);
	$lightgun = new SWMediumLaser(2, 210, 30, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addLeftFrontSystem(24, $lightgun);
	
		$projection = new TrekShieldProjection(0, 15, 6, 240, 360, 'L');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 8, 2, 3, 240, 360, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addLeftFrontSystem(25, $projector);
			$projector = new TrekShieldProjector(1, 8, 2, 3, 240, 360, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addLeftFrontSystem(26, $projector);
		$this->addLeftFrontSystem(27, $projection);		
				
				
//--section--
		$cargoBay = new CargoBay(2, 15);
			$cargoBay->startArc = 180;
			$cargoBay->endArc = 300;
			$this->addLeftAftSystem(28, $cargoBay);
        $this->addLeftAftSystem(29, new AntimatterTorpedo(2, 0, 0, 180, 300));
		$cutter = new ParticleCutter(3, 8, 3, 180, 300);
		$cutter->addTag("Weapon");
        $this->addLeftAftSystem(30, $cutter);
	$lightgun = new SWMediumLaser(2, 150, 330, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addLeftAftSystem(31, $lightgun);
	$lightgun = new SWMediumLaser(2, 150, 330, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addLeftAftSystem(32, $lightgun);	
	
		$projection = new TrekShieldProjection(0, 15, 6, 180, 300, 'L');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 8, 2, 3, 180, 300, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addLeftAftSystem(33, $projector);
			$projector = new TrekShieldProjector(1, 8, 2, 3, 180, 300, 'L'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addLeftAftSystem(34, $projector);
		$this->addLeftAftSystem(35, $projection);		
	
		$warpNacelle = new TrekWarpDrive(3, 24, 0, 3); //armor, structure, power usage, impulse output
			$warpNacelle->startArc = 120;
			$warpNacelle->endArc = 360;
		$impulseDrive->addThruster($warpNacelle);
		$this->addLeftAftSystem(36, $warpNacelle);	
		
		
//--section--
		$cargoBay = new CargoBay(2, 15);
			$cargoBay->startArc = 0;
			$cargoBay->endArc = 120;
			$this->addRightFrontSystem(37, $cargoBay);
        $this->addRightFrontSystem(38, new AntimatterTorpedo(2, 0, 0, 0, 120));
		$cutter = new ParticleCutter(3, 8, 3, 0, 120);
		$cutter->addTag("Weapon");
        $this->addRightFrontSystem(39, $cutter);
	$lightgun = new SWMediumLaser(2, 330, 150, 4);
	$lightgun->displayName = "Defense Guns";
	$lightgun->addTag("Weapon");
	$this->addRightFrontSystem(40, $lightgun);
	$lightgun = new SWMediumLaser(2, 330, 150, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addRightFrontSystem(41, $lightgun);
	
		$projection = new TrekShieldProjection(0, 15, 6, 0, 120, 'R');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 8, 2, 3, 0, 120, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addRightFrontSystem(42, $projector);
			$projector = new TrekShieldProjector(1, 8, 2, 3, 0, 120, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addRightFrontSystem(43, $projector);
		$this->addRightFrontSystem(44, $projection);					
	
//--section--
		$cargoBay = new CargoBay(2, 15);
			$cargoBay->startArc = 60;
			$cargoBay->endArc = 180;
			$this->addRightAftSystem(45, $cargoBay);
        $this->addRightAftSystem(46, new AntimatterTorpedo(2, 0, 0, 60, 180));
		$cutter = new ParticleCutter(3, 8, 3, 60, 180);
		$cutter->addTag("Weapon");
        $this->addRightAftSystem(47, $cutter);
	$lightgun = new SWMediumLaser(2, 30, 210, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addRightAftSystem(48, $lightgun);
	$lightgun = new SWMediumLaser(2, 30, 210, 4);
	$lightgun->addTag("Weapon");
	$lightgun->displayName = "Defense Guns";
	$this->addRightAftSystem(49, $lightgun);	
	
		$projection = new TrekShieldProjection(0, 15, 6, 60, 180, 'R');//parameters: $armor, $maxhealth, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projector = new TrekShieldProjector(1, 8, 2, 3, 60, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addRightAftSystem(50, $projector);
			$projector = new TrekShieldProjector(1, 8, 2, 3, 60, 180, 'R'); //parameters: $armor, $maxhealth, $power used, $rating, $arc from/to - F/A/L/R suggests whether to use left or right graphics
			$projection->addProjector($projector);
			$this->addRightAftSystem(51, $projector);
		$this->addRightAftSystem(52, $projection);			
	
		$warpNacelle = new TrekWarpDrive(3, 24, 0, 3); //armor, structure, power usage, impulse output
			$warpNacelle->startArc = 0;
			$warpNacelle->endArc = 240;
		$impulseDrive->addThruster($warpNacelle);
		$this->addRightAftSystem(53, $warpNacelle);
       
	   
	   
	//technical thrusters - unlimited, like for LCVs		
	$this->addPrimarySystem(54, new InvulnerableThruster(1, 1, 0, 99, 3)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(55, new InvulnerableThruster(1, 1, 0, 99, 1)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(56, new InvulnerableThruster(1, 1, 0, 99, 2)); //unhitable and with unlimited thrust allowance
	$this->addPrimarySystem(57, new InvulnerableThruster(1, 1, 0, 99, 4)); //unhitable and with unlimited thrust allowance  
        $this->addPrimarySystem(58, $impulseDrive);
	
	   
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
		$structArmor = 4;
		$structHP = 45;
		
		$struct = new Structure( $structArmor, $structHP);
		$struct->addTag("Outer Structure");
		$struct->startArc = 300;
		$struct->endArc = 60;
        $this->addFrontSystem(59, $struct);
		
		$struct = new Structure( $structArmor, $structHP);
		$struct->addTag("Outer Structure");
		$struct->startArc = 120;
		$struct->endArc = 240;
        $this->addAftSystem(60, $struct);
		
		$struct = new Structure( $structArmor, $structHP);
		$struct->addTag("Outer Structure");
		$struct->startArc = 240;
		$struct->endArc = 0;
        $this->addLeftFrontSystem(61, $struct);
		
		$struct = new Structure( $structArmor, $structHP);
		$struct->addTag("Outer Structure");
		$struct->startArc = 180;
		$struct->endArc = 300;
        $this->addLeftAftSystem(62, $struct);
		
		$struct = new Structure( $structArmor, $structHP);
		$struct->addTag("Outer Structure");
		$struct->startArc = 0;
		$struct->endArc = 120;
        $this->addRightFrontSystem(63, $struct);
		
		$struct = new Structure( $structArmor, $structHP);
		$struct->addTag("Outer Structure");
		$struct->startArc = 60;
		$struct->endArc = 180;
        $this->addRightAftSystem(64, $struct);  
		
        $this->addPrimarySystem(66, new Structure( 5, 63));
	    
	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    13 => "Cargo Bay",
                    16 => "Scanner",
                    18 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
           		 ),
            1=> array(
                    4 => "TAG:Cargo Bay",
					6 => "TAG:Shield Projector",
                    10 => "TAG:Weapon",                    
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            2=> array(
                    4 => "TAG:Cargo Bay",
					6 => "TAG:Shield Projector",
                    9 => "TAG:Weapon",            
                    11 => "TAG:Nacelle",                     
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            31=> array(
                    4 => "TAG:Cargo Bay",
					6 => "TAG:Shield Projector",
                    9 => "TAG:Weapon",            
                    11 => "TAG:Nacelle",                     
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            32=> array(
                    4 => "TAG:Cargo Bay",
					6 => "TAG:Shield Projector",
                    9 => "TAG:Weapon",            
                    11 => "TAG:Nacelle",                     
                    17 => "Structure",
                    20 => "Primary",
           		 ),
            41=> array(
                    4 => "TAG:Cargo Bay",
					6 => "TAG:Shield Projector",
                    9 => "TAG:Weapon",            
                    11 => "TAG:Nacelle",                     
                    17 => "Structure",
                    20 => "Primary",
           		 ),
       		42=> array(
                    4 => "TAG:Cargo Bay",
					6 => "TAG:Shield Projector",
                    9 => "TAG:Weapon",            
                    11 => "TAG:Nacelle",                     
                    17 => "Structure",
                    20 => "Primary",
           		 ),
           	);
	
		}
	}
		
?>		

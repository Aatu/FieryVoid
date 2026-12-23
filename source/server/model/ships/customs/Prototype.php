<?php declare(strict_types=1);
class Prototype extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 2600;
        $this->faction = "Custom Ships";
        $this->phpclass = "Prototype";
        $this->imagePath = "img/ships/Prototype.png";
        $this->shipClass = "Advanced Cruiser Prototype";
        $this->shipSizeClass = 3;
        $this->canvasSize = 280;
        $this->fighters = array("normal"=>30);
		$this->customFighter = array("Thunderbolt"=>30);
	    $this->notes = 'Thunderbolt capable.';
	    $this->notes .= "<br>This is a custom ship only intended for use in a specific scenario, please do not use unless you've agreed it with your opponent first!";
	    
		$this->isd = 2262;
		$this->unofficial = true; 
        
		
		$this->enhancementOptionsDisabled[] = 'SHAD_DIFF'; //no diffuser upgrades for EA ships - they don't have know how to tamper with Shadow systems to that extent!
		$this->advancedArmor = true; 		
		
        $this->forwardDefense = 15;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	    
		$this->iniativebonus = 1*5; 
         
        $this->addPrimarySystem(0, new Reactor(7, 36, 0, 0));
        $this->addPrimarySystem(1, new CnC(8, 24, 0, 0));
  //      $this->addPrimarySystem(new Scanner(6, 24, 5, 9));
		$sensors = new Scanner(6, 24, 5, 9);
		$sensors->markImproved();
		$this->addPrimarySystem(2, $sensors);        
        $this->addPrimarySystem(3, new Engine(6, 28, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(6, 34));
        $this->addPrimarySystem(5, new JumpEngine(6, 24, 3, 24));
	    
		
		
		$diffuserPort = new EnergyDiffuser(5, 12, 4, 270, 0);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addFrontSystem(6, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addFrontSystem(7, $tendril);
        $this->addFrontSystem(8, $diffuserPort);		
		
		$diffuserStbd = new EnergyDiffuser(5, 12, 4, 0, 90);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addFrontSystem(9, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addFrontSystem(10, $tendril);
        $this->addFrontSystem(11, $diffuserStbd);
		
        $this->addFrontSystem(12, new Thruster(4, 15, 0, 5, 1));
        $this->addFrontSystem(13, new Thruster(4, 15, 0, 5, 1));
		$this->addFrontSystem(14, new MolecularSlicerBeamL(5, 0, 0, 300, 0));
		$this->addFrontSystem(15, new MolecularSlicerBeamL(5, 0, 0, 330, 30));
		$this->addFrontSystem(16, new MolecularSlicerBeamL(5, 0, 0, 0, 60));		
		$this->addFrontSystem(17, new PhasingPulseCannonH(4, 0, 0, 300, 0));
		$this->addFrontSystem(18, new PhasingPulseCannonH(4, 0, 0, 0, 60));
        $this->addFrontSystem(19, new InterceptorMkII(2, 4, 2, 240, 60));
        $this->addFrontSystem(20, new InterceptorMkII(2, 4, 2, 300, 120));
	    

		$this->addAftSystem(21, new Thruster(4, 12, 0, 3, 2));
		$this->addAftSystem(22, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(23, new Thruster(3, 7, 0, 2, 2));
		$this->addAftSystem(24, new Thruster(3, 7, 0, 2, 2));		
        $this->addAftSystem(25, new Thruster(4, 12, 0, 3, 2));
		$this->addAftSystem(26, new Thruster(4, 12, 0, 3, 2));
		
		$this->addAftSystem(27, new MolecularSlicerBeamL(5, 0, 0, 150, 210));
		$this->addAftSystem(28, new PhasingPulseCannonH(4, 0, 0, 180, 240));
		$this->addAftSystem(29, new PhasingPulseCannonH(4, 0, 0, 120, 180));
        $this->addAftSystem(30, new InterceptorMkII(2, 4, 2, 120, 300));
        $this->addAftSystem(31, new InterceptorMkII(2, 4, 2, 60, 240));
				
		$diffuserPort = new EnergyDiffuser(5, 12, 4, 180, 270);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addAftSystem(32, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addAftSystem(33, $tendril);
        $this->addAftSystem(34, $diffuserPort);		
		
		$diffuserStbd = new EnergyDiffuser(5, 12, 4, 90, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addAftSystem(35, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addAftSystem(36, $tendril);
        $this->addAftSystem(37, $diffuserStbd);
		
        
		$this->addLeftSystem(38, new Thruster(5, 24, 0, 6, 3));
        $this->addLeftSystem(39, new MultiphasedCutterL(3, 0, 0, 180, 0));
        $this->addLeftSystem(40, new MultiphasedCutterL(3, 0, 0, 180, 0));
        $this->addLeftSystem(41, new MultiphasedCutterL(3, 0, 0, 180, 0));
        $this->addLeftSystem(42, new MultiphasedCutterL(3, 0, 0, 180, 0));
        $this->addLeftSystem(43, new MultiphasedCutterL(3, 0, 0, 180, 0));
        $this->addLeftSystem(44, new MultiphasedCutterL(3, 0, 0, 180, 0));
        $this->addLeftSystem(45, new MultiphasedCutterL(3, 0, 0, 180, 0));
        $this->addLeftSystem(46, new MultiphasedCutterL(3, 0, 0, 180, 0));
        $this->addLeftSystem(47, new InterceptorMkII(2, 4, 2, 180, 0));
	    
        $this->addRightSystem(48, new Thruster(5, 24, 0, 6, 4));
        $this->addRightSystem(49, new MultiphasedCutterL(3, 0, 0, 0, 180));
        $this->addRightSystem(50, new MultiphasedCutterL(3, 0, 0, 0, 180));
        $this->addRightSystem(51, new MultiphasedCutterL(3, 0, 0, 0, 180));
        $this->addRightSystem(52, new MultiphasedCutterL(3, 0, 0, 0, 180));
        $this->addRightSystem(53, new MultiphasedCutterL(3, 0, 0, 0, 180));
        $this->addRightSystem(54, new MultiphasedCutterL(3, 0, 0, 0, 180));
        $this->addRightSystem(55, new MultiphasedCutterL(3, 0, 0, 0, 180));
        $this->addRightSystem(56, new MultiphasedCutterL(3, 0, 0, 0, 180));                
        $this->addRightSystem(57, new InterceptorMkII(2, 4, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(58, new Structure( 6, 72));
        $this->addAftSystem(59, new Structure( 5, 60 ));
        $this->addLeftSystem(60, new Structure( 5, 85));
        $this->addRightSystem(61, new Structure( 5, 85));
        $this->addPrimarySystem(63, new Structure( 6, 66));
		
		
		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "Jump Engine",
                        14 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        3 => "Thruster",
                        6 => "Light Slicer Beam",
                        8 => "Heavy Phasing Pulse Cannon",
                        10 => "Interceptor II",
                        12 => "Energy Diffuser",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        7 => "Light Slicer Beam",
                        9 => "Heavy Phasing Pulse Cannon",
                        10 => "Interceptor II",
                        11 => "Energy Diffuser",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        10 => "Light Multiphased Cutter",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        10 => "Light Multiphased Cutter",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );		
    }
}
?>
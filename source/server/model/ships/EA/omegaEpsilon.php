<?php declare(strict_types=1);
class OmegaEpsilon  extends BaseShip{
	/*Shadow Omega - AoG rendering*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 2200;
        $this->faction = "Earth Alliance";
        $this->phpclass = "omegaEpsilon";
        $this->imagePath = "img/ships/omegaShadow.png";
        $this->shipClass = "Shadow Omega Destroyer (Epsilon)";
        $this->shipSizeClass = 3;
        $this->canvasSize = 280;
        $this->fighters = array("normal"=>24);
		$this->customFighter = array("Thunderbolt"=>24);
	    $this->notes = 'Thunderbolt capable.';
	    $this->notes .= "<br>This is OFFICIAL AoG ship, but with deployment restrictions of custom unit (eg. requiring opponent's consent).";
	    
		$this->isd = 2260;
		//$this->variantOf = 'Omega Destroyer (Alpha)'; //by SCS it's NOT an Omega variant, but a separate hull!
		//$this->occurence = 'common'; 
		$this->unofficial = true; //this is OFFICIAL AoG unit, but its deployment requires opponent consent - which is essentially the same as custom unit...
     	
		$this->enhancementOptionsDisabled[] = 'SHAD_DIFF'; //no diffuser upgrades for EA ships - they don't have know how to tabper with Shadow systems to that extent!
		$this->advancedArmor = true;   
		
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	    
		$this->iniativebonus = 0*5; 
         
        $this->addPrimarySystem(0, new Reactor(6, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0)); //I'm afraid to put in second C&C, so I combine their structure and increase armor
        $this->addPrimarySystem(2, new Scanner(6, 20, 4, 8));
        $this->addPrimarySystem(3, new Engine(6, 23, 0, 9, 3));
		$this->addPrimarySystem(4, new Hangar(6, 26, 12));
        $this->addPrimarySystem(5, new JumpEngine(6, 20, 3, 20));
	    
		
		
		$diffuserPort = new EnergyDiffuser(4, 9, 2, 270, 0);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addFrontSystem(6, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addFrontSystem(7, $tendril);
        $this->addFrontSystem(8, $diffuserPort);		
		
		$diffuserStbd = new EnergyDiffuser(4, 9, 2, 0, 90);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addFrontSystem(9, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addFrontSystem(10, $tendril);
        $this->addFrontSystem(11, $diffuserStbd);
		
        $this->addFrontSystem(12, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(13, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(14, new MolecularSlicerBeamL(4, 0, 0, 300, 0));
		$this->addFrontSystem(15, new MolecularSlicerBeamL(4, 0, 0, 0, 60));
		$this->addFrontSystem(16, new PhasingPulseCannonH(4, 0, 0, 300, 0));
		$this->addFrontSystem(17, new PhasingPulseCannonH(4, 0, 0, 0, 60));
        $this->addFrontSystem(18, new InterceptorMkII(2, 4, 2, 240, 60));
        $this->addFrontSystem(19, new InterceptorMkII(2, 4, 2, 300, 120));
	    
        $this->addAftSystem(20, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(21, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(22, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(23, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(24, new PhasingPulseCannonH(4, 0, 0, 180, 240));
		$this->addAftSystem(25, new PhasingPulseCannonH(4, 0, 0, 120, 180));
        $this->addAftSystem(26, new InterceptorMkII(2, 4, 2, 120, 300));
        $this->addAftSystem(27, new InterceptorMkII(2, 4, 2, 60, 240));
				
		$diffuserPort = new EnergyDiffuser(4, 9, 2, 180, 270);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addAftSystem(28, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addAftSystem(29, $tendril);
        $this->addAftSystem(30, $diffuserPort);		
		
		$diffuserStbd = new EnergyDiffuser(4, 9, 2, 90, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addAftSystem(31, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addAftSystem(32, $tendril);
        $this->addAftSystem(33, $diffuserStbd);
		
        
		$this->addLeftSystem(34, new Thruster(3, 15, 0, 5, 3));
        $this->addLeftSystem(35, new MultiphasedCutterL(2, 0, 0, 180, 0));
        $this->addLeftSystem(36, new MultiphasedCutterL(2, 0, 0, 180, 0));
        $this->addLeftSystem(37, new MultiphasedCutterL(2, 0, 0, 180, 0));
        $this->addLeftSystem(38, new MultiphasedCutterL(2, 0, 0, 180, 0));
        $this->addLeftSystem(39, new MultiphasedCutterL(2, 0, 0, 180, 0));
        $this->addLeftSystem(40, new MultiphasedCutterL(2, 0, 0, 180, 0));
        $this->addLeftSystem(41, new InterceptorMkII(2, 4, 2, 180, 0));
	    
        $this->addRightSystem(42, new Thruster(3, 15, 0, 5, 4));
        $this->addRightSystem(43, new MultiphasedCutterL(2, 0, 0, 0, 180));
        $this->addRightSystem(44, new MultiphasedCutterL(2, 0, 0, 0, 180));
        $this->addRightSystem(45, new MultiphasedCutterL(2, 0, 0, 0, 180));
        $this->addRightSystem(46, new MultiphasedCutterL(2, 0, 0, 0, 180));
        $this->addRightSystem(47, new MultiphasedCutterL(2, 0, 0, 0, 180));
        $this->addRightSystem(48, new MultiphasedCutterL(2, 0, 0, 0, 180));
        $this->addRightSystem(49, new InterceptorMkII(2, 4, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(50, new Structure( 6, 64));
        $this->addAftSystem(51, new Structure( 5, 54 ));
        $this->addLeftSystem(52, new Structure( 5, 75));
        $this->addRightSystem(53, new Structure( 5, 75));
        $this->addPrimarySystem(55, new Structure( 6,65));
		
		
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
                        6 => "Thruster",
                        9 => "Heavy Phasing Pulse Cannon",
                        11 => "Interceptor II",
                        13 => "Energy Diffuser",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        9 => "Light Multiphased Cutter",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        9 => "Light Multiphased Cutter",
                        12 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );		
    }
}
?>

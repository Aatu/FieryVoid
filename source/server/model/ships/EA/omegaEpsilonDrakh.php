<?php declare(strict_types=1);
/*
Shadow Omega as rendered by Marcin Sawicki - assuming it was a conversion of standard Omega using technology received from Shadows, and that SHadows didn't give their very best to the EA.
My Shadow Omega got:
 - Improved Sensors (that would be a major thing for hte EA - ability to counter Jammer, at least partially)
 - Energy Diffusers (obviously they were there in the show :) ; I made them stronger than AoG, too, and gave them overlap to the sides - but also made room for them by removing Pulses and half of hangar capacity)
 - Drakh weapons (rather than true Shadow weapons - in the show Shadow Omega's blue beams were quite different from purple of Shadow slicers! powerful concentrated beam option on Concentrators would fit well observed reliance on light beam weapons to fight White Star fleet)
 	Concentrators aren't switched 1:1, being larger and more potent weapons than SPBs. They don't have immense range of Light Multiphased Cutters, too (but would almost match them against WS due to Improved Sensors!) . I gave them a bit more armor and reduced hit chance, too.
 - NO improvements to profile or system ratings, sied/aft armor improved on account of Shadow skin growths (but not made Advanced)
*/
class OmegaEpsilonDrakh  extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 1500;
        $this->faction = "Earth Alliance";
        $this->phpclass = "OmegaEpsilonDrakh";
        $this->imagePath = "img/ships/omegaShadow.png";
        $this->shipClass = "Shadow Omega Destroyer (Drakh)";
        $this->shipSizeClass = 3;
        $this->canvasSize = 280;
        $this->fighters = array("normal"=>12);
		$this->customFighter = array("Thunderbolt"=>12);
	    $this->notes = 'Thunderbolt capable.';
	    $this->notes .= "<br>Special deployment: if deployed as Clark's elite force rather than general EA, treated as Common.";
	    $this->notes .= "<br>CUSTOM rendering of Shadow Omega - with assumption Shadows didn't give EA their very best.";
	    
	    
	$this->isd = 2261;
	//$this->variantOf = 'Omega Destroyer (Alpha)'; //marked as base hull when moving to Customs directory
	$this->occurence = 'uncommon';
	    
	$this->unofficial = true; 
        $this->enhancementOptionsDisabled[] = 'SHAD_DIFF'; //no diffuser upgrades for EA ships - they don't have know how to tamper with Shadow systems to that extent!

	$this->variantOf = 'Shadow Omega Destroyer (Epsilon)';
	$this->occurence = 'common';		
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
	$scanner = new Scanner(6, 20, 4, 8);	    
	$scanner->markImproved();
        $this->addPrimarySystem(2, $scanner);
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 8, 3));
	$this->addPrimarySystem(4, new Hangar(6, 16, 12));//let's make extra room for more shuttles ;) - they're highly experimental and may have increased needs in this regard
        $this->addPrimarySystem(5, new JumpEngine(6, 20, 3, 20));

	    

	$diffuserPort = new EnergyDiffuser(4, 10, 4, 240, 0);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
	$tendril=new DiffuserTendril(12,'L');//absorbtion capacity,side
	$diffuserPort->addTendril($tendril);
	$this->addFrontSystem(6, $tendril);
	$tendril=new DiffuserTendril(8,'L');//absorbtion capacity,side
	$diffuserPort->addTendril($tendril);
	$this->addFrontSystem(7, $tendril);
	$tendril=new DiffuserTendril(4,'L');//absorbtion capacity,side
	$diffuserPort->addTendril($tendril);
	$this->addFrontSystem(8, $tendril);
        $this->addFrontSystem(9, $diffuserPort);		
		
	$diffuserStbd = new EnergyDiffuser(4, 10, 4, 0, 120);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
	$tendril=new DiffuserTendril(12,'R');//absorbtion capacity,side
	$diffuserStbd->addTendril($tendril);
	$this->addFrontSystem(10, $tendril);
	$tendril=new DiffuserTendril(8,'R');//absorbtion capacity,side
	$diffuserStbd->addTendril($tendril);
	$this->addFrontSystem(11, $tendril);
	$tendril=new DiffuserTendril(4,'R');//absorbtion capacity,side
	$diffuserStbd->addTendril($tendril);
	$this->addFrontSystem(12, $tendril);
        $this->addFrontSystem(13, $diffuserStbd);
	    
        $this->addFrontSystem(14, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(15, new Thruster(3, 10, 0, 4, 1));
	$this->addFrontSystem(16, new customMphasedBeamAcc(4, 0, 0, 300, 0));
	$this->addFrontSystem(17, new customMphasedBeamAcc(4, 0, 0, 0, 60));
        $this->addFrontSystem(18, new InterceptorMkII(2, 4, 2, 240, 60));
        $this->addFrontSystem(19, new InterceptorMkII(2, 4, 2, 300, 120));

        $this->addAftSystem(20, new Thruster(4, 9, 0, 2, 2));
	$this->addAftSystem(21, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(22, new Thruster(4, 9, 0, 2, 2));
	$this->addAftSystem(23, new Thruster(4, 9, 0, 2, 2));
	$this->addAftSystem(24, new customMphasedBeamAcc(4, 0, 0, 180, 240));
	$this->addAftSystem(25, new customMphasedBeamAcc(4, 0, 0, 120, 180));
        $this->addAftSystem(26, new InterceptorMkII(2, 4, 2, 120, 300));
        $this->addAftSystem(27, new InterceptorMkII(2, 4, 2, 60, 240));
        
	
	$diffuserPort = new EnergyDiffuser(4, 10, 4, 180, 300);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
	$tendril=new DiffuserTendril(12,'L');//absorbtion capacity,side
	$diffuserPort->addTendril($tendril);
	$this->addAftSystem(28, $tendril);
	$tendril=new DiffuserTendril(8,'L');//absorbtion capacity,side
	$diffuserPort->addTendril($tendril);
	$this->addAftSystem(29, $tendril);
	$tendril=new DiffuserTendril(4,'L');//absorbtion capacity,side
	$diffuserPort->addTendril($tendril);
	$this->addAftSystem(30, $tendril);
        $this->addAftSystem(31, $diffuserPort);		
		
	$diffuserStbd = new EnergyDiffuser(4, 10, 4, 60, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
	$tendril=new DiffuserTendril(12,'R');//absorbtion capacity,side
	$diffuserStbd->addTendril($tendril);
	$this->addAftSystem(32, $tendril);
	$tendril=new DiffuserTendril(8,'R');//absorbtion capacity,side
	$diffuserStbd->addTendril($tendril);
	$this->addAftSystem(33, $tendril);
	$tendril=new DiffuserTendril(4,'R');//absorbtion capacity,side
	$diffuserStbd->addTendril($tendril);
	$this->addAftSystem(34, $tendril);
        $this->addAftSystem(35, $diffuserStbd);
	    
	    
	$this->addLeftSystem(36, new Thruster(3, 15, 0, 5, 3));
        $this->addLeftSystem(37, new customLtPhaseDisruptorShip(3, 0, 0, 180, 0));
        $this->addLeftSystem(38, new customLtPhaseDisruptorShip(3, 0, 0, 180, 0));
        $this->addLeftSystem(39, new customLtPhaseDisruptorShip(3, 0, 0, 180, 0));
        $this->addLeftSystem(40, new customLtPhaseDisruptorShip(3, 0, 0, 180, 0));
        $this->addLeftSystem(41, new InterceptorMkII(2, 4, 2, 180, 0));


        $this->addRightSystem(42, new Thruster(3, 15, 0, 5, 4));
        $this->addRightSystem(43, new customLtPhaseDisruptorShip(3, 0, 0, 0, 180));
        $this->addRightSystem(44, new customLtPhaseDisruptorShip(3, 0, 0, 0, 180));
        $this->addRightSystem(45, new customLtPhaseDisruptorShip(3, 0, 0, 0, 180));
        $this->addRightSystem(46, new customLtPhaseDisruptorShip(3, 0, 0, 0, 180));
        $this->addRightSystem(47, new InterceptorMkII(2, 4, 2, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(48, new Structure( 6, 60));
        $this->addAftSystem(49, new Structure( 5, 50 ));
        $this->addLeftSystem(50, new Structure( 5, 70));
        $this->addRightSystem(51, new Structure( 5, 70));
        $this->addPrimarySystem(53, new Structure( 6, 60));
		
		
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
                        6 => "Multiphased Beam Accelerator",
                        8 => "Energy Diffuser",
                        11 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        8 => "Multiphased Beam Accelerator",
                        10 => "Energy Diffuser",
                        13 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        8 => "Light Phase Disruptor",
                        11 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        8 => "Light Phase Disruptor",
                        11 => "Interceptor II",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );		
    }
}
?>

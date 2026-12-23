<?php declare(strict_types=1);
class gaimRaxas extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1500;
		$this->faction = 'Custom Ships';
		$this->phpclass = "gaimRaxas";
		$this->imagePath = "img/ships/GaimRaxas.png";
		$this->shipClass = "S-Raxas Experimental Platform";
		$this->shipSizeClass = 3;
		$this->fighters = array("normal"=>12);
		$this->occurence = "unique";
		$this->unofficial = true;
	    $this->notes = 'Unique ship created for the Queens Gambit campaign';				
	    
        $this->isd = 2266;

		$this->forwardDefense = 15;
		$this->sideDefense = 15;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 5;
		$this->rollcost = 3;
		$this->pivotcost = 4;

		$this->iniativebonus = 0*5;

		$this->advancedArmor = true;  		
		
		$this->enhancementOptionsDisabled[] = 'SHAD_DIFF'; //no diffuser upgrades for non-Shadow ships - they don't have know how to tamper with Shadow systems to that extent!		


		$this->addPrimarySystem(0, new Reactor(5, 24, 0, 0));
		$this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
		$this->addPrimarySystem(2, new Scanner(5, 16, 3, 6));
		$this->addPrimarySystem(3, new Engine(5, 13, 0, 8, 4));
		$this->addPrimarySystem(4, new JumpEngine(4, 20, 5, 48));
		$this->addPrimarySystem(5, new MultiphasedCutterL(3, 0, 0, 0, 360));
		$this->addPrimarySystem(6, new MultiphasedCutterL(3, 0, 0, 0, 360));
		
		
		$diffuserPort = new EnergyDiffuser(4, 9, 2, 270, 0);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addFrontSystem(7, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addFrontSystem(8, $tendril);
        $this->addFrontSystem(9, $diffuserPort);		
		
		$diffuserStbd = new EnergyDiffuser(4, 9, 2, 0, 90);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addFrontSystem(10, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addFrontSystem(11, $tendril);
        $this->addFrontSystem(12, $diffuserStbd);
        		

		$this->addFrontSystem(13, new Thruster(4, 20, 0, 5, 1));
		$this->addFrontSystem(14, new MolecularSlicerBeamL(4, 12, 10, 300, 60));
		$this->addFrontSystem(15, new MolecularSlicerBeamL(4, 12, 10, 300, 60));
		$this->addFrontSystem(16, new PhasingPulseCannonH(4, 9, 5, 240, 60));
		$this->addFrontSystem(17, new PhasingPulseCannonH(4, 9, 5, 300, 120));				
		$this->addFrontSystem(18, new Bulkhead(0, 2));
		$this->addFrontSystem(19, new Bulkhead(0, 2));

		$this->addAftSystem(20, new Thruster(4, 20, 0, 5, 2));
		$this->addAftSystem(21, new PhasingPulseCannonH(4, 9, 5, 120, 240));
		$this->addAftSystem(22, new PhasingPulseCannonH(4, 9, 5, 120, 240));
		$this->addAftSystem(23, new Bulkhead(0, 2));
		$this->addAftSystem(24, new Bulkhead(0, 2));
		
		$diffuserPort = new EnergyDiffuser(4, 9, 2, 180, 270);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addAftSystem(25, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addAftSystem(26, $tendril);
        $this->addAftSystem(27, $diffuserPort);		
		
		$diffuserStbd = new EnergyDiffuser(4, 9, 2, 90, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addAftSystem(28, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addAftSystem(29, $tendril);
        $this->addAftSystem(30, $diffuserStbd);		

		$this->addLeftSystem(31, new Thruster(4, 15, 0, 3, 3));
		$this->addLeftSystem(32, new MultiphasedCutter(4, 8, 3, 180, 360));
		$this->addLeftSystem(33, new MultiphasedCutter(4, 8, 3, 180, 360));
		$this->addLeftSystem(34, new Bulkhead(0, 2));
		$this->addLeftSystem(35, new Bulkhead(0, 2));

		$this->addRightSystem(36, new Thruster(4, 15, 0, 3, 4));
		$this->addRightSystem(37, new MultiphasedCutter(4, 8, 3, 0, 180));
		$this->addRightSystem(38, new MultiphasedCutter(4, 8, 3, 0, 180));
		$this->addRightSystem(39, new Bulkhead(0, 2));
		$this->addRightSystem(40, new Bulkhead(0, 2));
        
        $this->addFrontSystem(41, new Structure( 5, 56));
        $this->addAftSystem(42, new Structure( 5, 44));
        $this->addLeftSystem(43, new Structure( 6, 65));
        $this->addRightSystem(44, new Structure( 6, 65));
        $this->addPrimarySystem(46, new Structure( 6, 65));
		
		
		$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        11 => "Light Multiphased Cutter",
                        13 => "Scanner",
                        15 => "Engine",
                        17 => "Jump Engine",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        7 => "Light Slicer Beam",
                        10 => "Heavy Phasing Pulse Cannon",
						12 => "Energy Diffuser",         
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        9 => "Heavy Phasing Pulse Cannon",
						11 => "Energy Diffuser",                           
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        9 => "Multiphased Cutter",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        9 => "Multiphased Cutter",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>

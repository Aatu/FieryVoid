<?php declare(strict_types=1);
class ShadowCruiserPrimordialBomb extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = round(2750*1.2+10*15);//Primordial: +20%; Additional Tendril: Tendril capacity * Diffuser output
		$this->faction = "Shadow Association";
        $this->phpclass = "ShadowCruiserPrimordialBomb";
        $this->imagePath = "img/ships/ShadowCruiser.png";
        $this->shipClass = "Cruiser (Primordial)";
        $this->variantOf = "Cruiser";
        $this->canvasSize = 200;
	    $this->isd = 'Primordial';
		$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->shipSizeClass = 3; //it's actually a Capital ship using MCV layout	
       
        $this->forwardDefense = 16;
        $this->sideDefense = 15;
        
		$this->halfPhaseThrust = 6; //needed for half phasing; equal to thrust from two BioThrusters on a given ship
        //$this->gravitic = true;
		$this->advancedArmor = true;   
        $this->turncost = 1;
        $this->turndelaycost = 0.33;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 2 *5;
		
		$this->fighters = array("normal"=>6);
		$this->notes = "Atmospheric capable";//even largest Shadow ships are atmospheric capable
        
		
		/*
		$this->enhancementOptionsEnabled[] = 'SHAD_FTRL'; //can launch Shadow fighters (IF hangar capacity allows!)
		$this->enhancementOptionsDisabled[] = 'POOR_CREW'; //no crew ;)
		$this->enhancementOptionsDisabled[] = 'ELITE_CREW'; //no crew ;)
		$this->enhancementOptionsDisabled[] = 'IMPR_ENG'; //no Engine ;)
		*/
		Enhancements::nonstandardEnhancementSet($this, 'ShadowShip');
		
		
		
		//BioDrive - first so javascript routines can easily find biothrusters they'll be looking for a lot!
		$bioDrive = new BioDrive(); //BioDrive just is, all parameters needed are calculated automatically
		
		$bioThruster = new BioThruster(5,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(0, $bioThruster);
		
		$bioThruster = new BioThruster(5,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(1, $bioThruster);
		
		$bioThruster = new BioThruster(5,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(2, $bioThruster);
		
		$bioThruster = new BioThruster(5,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(3, $bioThruster);
		
		$bioThruster = new BioThruster(5,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(4, $bioThruster);
		
		$bioThruster = new BioThruster(5,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(5, $bioThruster);
		
        $this->addPrimarySystem(6, $bioDrive);
		
		
        //Primary systems
        $this->addPrimarySystem(7, new Reactor(6, 24, 0, 0));
        $this->addPrimarySystem(8, new ShadowPilot(6, 12, 0, 0));
		$scanner = new Scanner(6, 20, 4, 14);
		$scanner->markAdvanced();
        $this->addPrimarySystem(9, $scanner);
		$this->addPrimarySystem(10, new PhasingDrive(6, 20, 4, 8));
		//$hangar = new Hangar(5, 6, 6);
		$this->addPrimarySystem(11, new ShadowHangar(5, 6, 6));
		//Stage S (S-f): Fighter Bomb — the integrated hangar's ONLY launch path.
		//Bursts the ShadowHangar's held fighters out at a target hex (arc 300..60,
		//range 10). A Weapon, NOT a Hangar (sibling classes), mounted ALONGSIDE the
		//ShadowHangar above. Not on the hitChart — Shadow systems are untargetable anyway (set below).	
		$this->addPrimarySystem(12, new ShadowFighterBomb(0, 1, 0, 300, 60)); //armour, maxhealth, powerReq(0), startArc, endArc	
        $this->addPrimarySystem(13, new SelfRepair(3, 3, 2)); //armor, structure, output
        $this->addPrimarySystem(14, new SelfRepair(3, 3, 2)); //armor, structure, output
		
		
		//EnergyDiffuser		
		$diffuserPort = new EnergyDiffuser(5, 21, 15, 180, 0);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(30,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(15, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(16, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(17, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(18, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(19, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(20, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(21, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(22, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(23, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(24, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(25, $tendril);
        $this->addPrimarySystem(26, $diffuserPort);
		
		$diffuserStbd = new EnergyDiffuser(5, 21, 15, 0, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(30,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(27, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(28, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(29, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(30, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(31, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(32, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(33, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(34, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(35, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(36, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(37, $tendril);
        $this->addPrimarySystem(38, $diffuserStbd);
		
		
		
		
		
		
		//weapons - Forward for visual reasons!
        $this->addFrontSystem(39, new MolecularSlicerBeamH(5, 0, 0, 300, 60));
        $this->addFrontSystem(40, new VortexDisruptor(5, 0, 0, 300, 60));
        
		
		//technical thrusters - unlimited, like for MCVs		
		$this->addAftSystem(41, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(42, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(43, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(44, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance

       	   
	    //Structure
        $this->addPrimarySystem(46, new Structure( 6, 40));
		
		/*systems on Shadow ships CANNOT be targeted by called shots!*/
		$this->notes .= "<br>Cannot be targeted by called shots.";
		foreach ($this->systems as $sys){
			$sys->isPrimaryTargetable = false; 
			$sys->isTargetable = false; //cannot be targeted ever!
		}
				
	
		$this->hitChart = array(
			0=> array(
				6 => "Structure",
				9 => "0:Energy Diffuser",
				11 => "2:BioThruster",
				12 => "0:Self Repair",
				13 => "1:Heavy Slicer Beam",
				14 => "1:Vortex Disruptor",
				15 => "0:Hangar",
				16 => "0:Scanner",
				17 => "0:Reactor",
				18 => "0:Phasing Drive",
				20 => "C&C", //the only difference between sections - outer 19-20 hits are rerolled on Primary table, which is the only chance to hit Pilot
			),
			1=> array(
				6 => "Structure",
				9 => "0:Energy Diffuser",
				11 => "2:BioThruster",
				12 => "0:Self Repair",
				13 => "1:Heavy Slicer Beam",
				14 => "1:Vortex Disruptor",
				15 => "0:Hangar",
				16 => "0:Scanner",
				17 => "0:Reactor",
				18 => "0:Phasing Drive",
				20 => "Primary",
			),
			2=> array(
				6 => "Structure",
				9 => "0:Energy Diffuser",
				11 => "2:BioThruster",
				12 => "0:Self Repair",
				13 => "1:Heavy Slicer Beam",
				14 => "1:Vortex Disruptor",
				15 => "0:Hangar",
				16 => "0:Scanner",
				17 => "0:Reactor",
				18 => "0:Phasing Drive",
				20 => "Primary",
			),
		);				
    }
}



?>
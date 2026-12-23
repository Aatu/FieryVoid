<?php declare(strict_types=1);
class ShadowPatrolCruiserPrimordial extends MediumShip{
  /*Shadow Patrol Cruiser with Primordial and Additional Tendril upgrades*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = round(950*1.2+10*10);//Primordial: +20%; Additional Tendril: Tendril capacity * Diffuser output
		$this->faction = "Shadow Association";
        $this->phpclass = "ShadowPatrolCruiserPrimordial";
        $this->imagePath = "img/ships/ShadowPatrolCruiser.png";
        $this->shipClass = "Patrol Cruiser (Primordial)";
        $this->variantOf = "Patrol Cruiser";
        $this->canvasSize = 200;
	    $this->isd = 'Primordial';
        $this->shipSizeClass = 2; //it's actually a HCV using MCV layout
		$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial    	
		
        $this->forwardDefense = 14;
        $this->sideDefense = 13;
        
		$this->halfPhaseThrust = 6; //needed for half phasing; equal to thrust from two BioThrusters on a given ship
        //$this->gravitic = true;
		$this->advancedArmor = true;   
        $this->turncost = 0.50;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = (8+1) *5;
		
		//$this->fighters = array("normal"=>12);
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
		
        $this->addPrimarySystem(5, $bioDrive);
		
		
        //Primary systems
        $this->addPrimarySystem(6, new Reactor(6, 16, 0, 0));
        $this->addPrimarySystem(7, new ShadowPilot(6, 12, 0, 0));
		$scanner = new Scanner(6, 16, 4, 12);
		$scanner->markAdvanced();
        $this->addPrimarySystem(8, $scanner);
		$this->addPrimarySystem(9, new PhasingDrive(6, 16, 4, 8));		
		//$this->addPrimarySystem(new Hangar(3, 1));
        $this->addPrimarySystem(10, new SelfRepair(3, 4, 3)); //armor, structure, output
		
		
		//EnergyDiffuser		
		$diffuserPort = new EnergyDiffuser(5, 17, 10, 180, 0);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(11, $tendril);
		$tendril=new DiffuserTendril(15,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(12, $tendril);		
		$tendril=new DiffuserTendril(15,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(13, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(14, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(15, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(16, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(17, $tendril);
        $this->addPrimarySystem(18, $diffuserPort);
		
		$diffuserStbd = new EnergyDiffuser(5, 17, 10, 0, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(19, $tendril);
		$tendril=new DiffuserTendril(15,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(20, $tendril);		
		$tendril=new DiffuserTendril(15,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(21, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(22, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(23, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(24, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(25, $tendril);
        $this->addPrimarySystem(26, $diffuserStbd);
		
		
		
		
		
		
		//weapons - Forward for visual reasons!
        $this->addFrontSystem(27, new MolecularSlicerBeamM(5, 0, 0, 300, 60));	
        
		
		//technical thrusters - unlimited, like for MCVs		
		$this->addAftSystem(28, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(29, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(30, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(31, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance

       	   
	    //Structure
        $this->addPrimarySystem(33, new Structure( 6, 32));
		
		/*systems on Shadow ships CANNOT be targeted by called shots!*/
		$this->notes .= "<br>Cannot be targeted by called shots.";
		foreach ($this->systems as $sys){
			$sys->isPrimaryTargetable = false; 
			$sys->isTargetable = false; //cannot be targeted ever!
		}
		
				
	
		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				10 => "0:Energy Diffuser",
				12 => "2:BioThruster",
				13 => "0:Self Repair",
				15 => "1:Slicer Beam",
				16 => "0:Scanner",
				17 => "0:Reactor",
				18 => "0:Phasing Drive",
				20 => "C&C", //the only difference between sections - outer 19-20 hits are rerolled on Primary table, which is the only chance to hit Pilot
			),
			1=> array(
				7 => "Structure",
				10 => "0:Energy Diffuser",
				12 => "2:BioThruster",
				13 => "0:Self Repair",
				15 => "1:Slicer Beam",
				16 => "0:Scanner",
				17 => "0:Reactor",
				18 => "0:Phasing Drive",
				20 => "Primary",
			),
			2=> array(
				7 => "Structure",
				10 => "0:Energy Diffuser",
				12 => "2:BioThruster",
				13 => "0:Self Repair",
				15 => "1:Slicer Beam",
				16 => "0:Scanner",
				17 => "0:Reactor",
				18 => "0:Phasing Drive",
				20 => "Primary",
			),
		);				
    }
}



?>

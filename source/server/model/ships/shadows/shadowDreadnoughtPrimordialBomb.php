<?php declare(strict_types=1);
class ShadowDreadnoughtPrimordialBomb extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 4250*1.2+15*25;//Primordial: +20%; Additional Tendril: Tendril capacity * Diffuser output
		$this->faction = "Shadow Association";
        $this->phpclass = "ShadowDreadnoughtPrimordialBomb";
        $this->imagePath = "img/ships/ShadowDreadnought.png";
        $this->shipClass = "Dreadnought (Primordial)";
        $this->variantOf = "Dreadnought";
        $this->canvasSize = 265;
	    $this->isd = 'Primordial';
		$this->factionAge = 4; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->shipSizeClass = 3; //it's actually a Capital ship using MCV layout
	    
        $this->limited = 33;
       
        $this->forwardDefense = 18;
        $this->sideDefense = 17;
        
		$this->halfPhaseThrust = 6; //needed for half phasing; equal to thrust from two BioThrusters on a given ship
        //$this->gravitic = true;
		$this->advancedArmor = true;   
        $this->turncost = 1.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 4;
		$this->iniativebonus = (2+1) *5;
		
		$this->fighters = array("normal"=>12);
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
		
		$bioThruster = new BioThruster(6,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(0, $bioThruster);
		
		$bioThruster = new BioThruster(6,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(1, $bioThruster);
	    
		$bioThruster = new BioThruster(6,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(2, $bioThruster);
	    
		$bioThruster = new BioThruster(6,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(3, $bioThruster);
	    
		$bioThruster = new BioThruster(6,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(4, $bioThruster);
	    
		$bioThruster = new BioThruster(6,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(5, $bioThruster);
	    
		$bioThruster = new BioThruster(6,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(6, $bioThruster);
	    
		$bioThruster = new BioThruster(6,8,3); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(7, $bioThruster);
		
        $this->addPrimarySystem(8, $bioDrive);
		
		
        //Primary systems
        $this->addPrimarySystem(9, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(10, new ShadowPilot(7, 18, 0, 0));
		$scanner = new Scanner(6, 24, 5, 14);
		$scanner->markAdvanced();
        $this->addPrimarySystem(11, $scanner);
		$this->addPrimarySystem(12, new PhasingDrive(6, 20, 5, 8));
        //$this->addPrimarySystem(new Hangar(5, 12,12));
		$this->addPrimarySystem(13, new ShadowHangar(5, 12, 12));
		//Stage S (S-f): Fighter Bomb — the integrated hangar's ONLY launch path.
		//Bursts the ShadowHangar's held fighters out at a target hex (arc 300..60,
		//range 10). A Weapon, NOT a Hangar (sibling classes), mounted ALONGSIDE the
		//ShadowHangar above. Added LAST on purpose: system ids are construction-order
		//positional, so appending after Structure keeps every existing system id
		//stable on in-use ShadowCruiser games (the positional-system-id trap). Not
		//on the hitChart — Shadow systems are untargetable anyway (set below).		
		$this->addPrimarySystem(14, new ShadowFighterBomb(0, 1, 0, 300, 60)); //armour, maxhealth, powerReq(0), startArc, endArc			
        $this->addPrimarySystem(15, new SelfRepair(3, 6, 4)); //armor, structure, output
        $this->addPrimarySystem(16, new SelfRepair(3, 6, 4)); //armor, structure, output
		
		
		//EnergyDiffuser		
		$diffuserPort = new EnergyDiffuser(6, 28, 25, 180, 0);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(17, $tendril);
		$tendril=new DiffuserTendril(30,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(18, $tendril);
		$tendril=new DiffuserTendril(30,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(19, $tendril);
		$tendril=new DiffuserTendril(25,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(20, $tendril);
		$tendril=new DiffuserTendril(25,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(21, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(22, $tendril);
		$tendril=new DiffuserTendril(15,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(23, $tendril);
		$tendril=new DiffuserTendril(15,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(24, $tendril);
		$tendril=new DiffuserTendril(15,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(25, $tendril);
		$tendril=new DiffuserTendril(15,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(26, $tendril);
		$tendril=new DiffuserTendril(15,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(27, $tendril);
        	$this->addPrimarySystem(28, $diffuserPort);
		
		$diffuserStbd = new EnergyDiffuser(6, 28, 25, 0, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(29, $tendril);
		$tendril=new DiffuserTendril(30,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(30, $tendril);
		$tendril=new DiffuserTendril(30,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(31, $tendril);
		$tendril=new DiffuserTendril(25,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(32, $tendril);
		$tendril=new DiffuserTendril(25,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(33, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(34, $tendril);
		$tendril=new DiffuserTendril(15,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(35, $tendril);
		$tendril=new DiffuserTendril(15,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(36, $tendril);
		$tendril=new DiffuserTendril(15,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(37, $tendril);
		$tendril=new DiffuserTendril(15,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(38, $tendril);
		$tendril=new DiffuserTendril(15,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(39, $tendril);
        $this->addPrimarySystem(40, $diffuserStbd);
		
		
		
		
		
		
		//weapons - Forward for visual reasons!
        $this->addFrontSystem(41, new MolecularSlicerBeamH(5, 0, 0, 240, 0));
        $this->addFrontSystem(42, new MolecularSlicerBeamH(5, 0, 0, 0, 120));
        $this->addFrontSystem(43, new VortexDisruptor(5, 0, 0, 240, 0));
        $this->addFrontSystem(44, new VortexDisruptor(5, 0, 0, 0, 120));
        
		
		//technical thrusters - unlimited, like for MCVs		
		$this->addAftSystem(45, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(46, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(47, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(48, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance

       	   
	    //Structure
        $this->addPrimarySystem(50, new Structure( 6, 72));
		
		/*systems on Shadow ships CANNOT be targeted by called shots!*/
		$this->notes .= "<br>Cannot be targeted by called shots.";
		foreach ($this->systems as $sys){
			$sys->isPrimaryTargetable = false; 
			$sys->isTargetable = false; //cannot be targeted ever!
		}
				
	
		$this->hitChart = array(
			0=> array(
				5 => "Structure",
				7 => "0:Energy Diffuser",
				9 => "2:BioThruster",
				10 => "0:Self Repair",
				12 => "1:Heavy Slicer Beam",
				14 => "1:Vortex Disruptor",
				15 => "0:Hangar",
				16 => "0:Scanner",
				17 => "0:Reactor",
				18 => "0:Phasing Drive",
				20 => "C&C", //the only difference between sections - outer 19-20 hits are rerolled on Primary table, which is the only chance to hit Pilot
			),
			1=> array(
				5 => "Structure",
				7 => "0:Energy Diffuser",
				9 => "2:BioThruster",
				10 => "0:Self Repair",
				12 => "1:Heavy Slicer Beam",
				14 => "1:Vortex Disruptor",
				15 => "0:Hangar",
				16 => "0:Scanner",
				17 => "0:Reactor",
				18 => "0:Phasing Drive",
				20 => "Primary",
			),
			2=> array(
				5 => "Structure",
				7 => "0:Energy Diffuser",
				9 => "2:BioThruster",
				10 => "0:Self Repair",
				12 => "1:Heavy Slicer Beam",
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

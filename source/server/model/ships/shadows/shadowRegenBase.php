<?php declare(strict_types=1);
class shadowRegenBase extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 10000;
        $this->faction = "Shadow Association";       
        $this->phpclass = "shadowRegenBase";
        $this->imagePath = "img/ships/ShadowRegenBase.png";
        $this->canvasSize = 280;
        $this->shipClass = "Regeneration Outpost";
        $this->isd = 'Ancient';
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
		$this->variantOf = 'NONE';		

	    $this->notes = 'Enormous Unit';
		$this->base = true;		
		$this->notes .= '<br>Ignores Manoeuvre Hit Modifiers';			

        $this->Enormous = true;
        
        $this->forwardDefense = 21;
        $this->sideDefense = 21;

		$this->advancedArmor = true;   

        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 5;	
		$this->iniativebonus = 2 *5;
		$this->ignoreManoeuvreMods = true;         

		$this->fighters = array("normal"=>24);

		Enhancements::nonstandardEnhancementSet($this, 'ShadowShip');
		
		//BioDrive - first so javascript routines can easily find biothrusters they'll be looking for a lot!
		$bioDrive = new BioDrive(); //BioDrive just is, all parameters needed are calculated automatically
		
		$bioThruster = new BioThruster(5,12,5); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(0, $bioThruster);
		
		$bioThruster = new BioThruster(5,12,5); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(1, $bioThruster);
		
		$bioThruster = new BioThruster(5,12,5); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(2, $bioThruster);
		
		$bioThruster = new BioThruster(5,12,5); //armour, health, output
		$bioDrive->addThruster($bioThruster);
		$this->addAftSystem(3, $bioThruster);

        $this->addPrimarySystem(4, $bioDrive);
		
        //Primary systems
        $this->addPrimarySystem(5, new Reactor(6, 30, 0, 0));
        $this->addPrimarySystem(6, new ShadowPilot(6, 30, 0, 0));
		$scanner = new Scanner(6, 20, 4, 14);
			$scanner->markAdvanced();
			$this->addPrimarySystem(7, $scanner);
		$scanner = new Scanner(6, 20, 4, 14);
			$scanner->markAdvanced();
			$this->addPrimarySystem(8, $scanner);

		$hangar1 = new Hangar(5, 6, 6);
		$hangar1->directions = array(0, 1, 4, 5);
		$this->addPrimarySystem(9, $hangar1);		

		$hangar2 = new Hangar(5, 6, 6);
		$hangar2->directions = array(0, 1, 2, 5);
		$this->addPrimarySystem(10, $hangar2);	

		$hangar3 = new Hangar(5, 6, 6);
		$hangar3->directions = array(1, 2, 3, 4);
		$this->addPrimarySystem(11, $hangar3);	

		$hangar4 = new Hangar(5, 6, 6);
		$hangar4->directions = array(2, 3, 4, 5);
		$this->addPrimarySystem(12, $hangar4);	

        $this->addPrimarySystem(13, new SelfRepair(6, 16, 8)); //armor, structure, output
        $this->addPrimarySystem(14, new SelfRepair(6, 16, 8)); //armor, structure, output

		//EnergyDiffuser		
		$diffuserPort = new EnergyDiffuser(6, 21, 20, 270, 360);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(15, $tendril);
		$tendril=new DiffuserTendril(30,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(16, $tendril);
		$tendril=new DiffuserTendril(30,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(17, $tendril);
		$tendril=new DiffuserTendril(25,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(18, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(19, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(20, $tendril);
		$tendril=new DiffuserTendril(15,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(21, $tendril);
        $this->addPrimarySystem(22, $diffuserPort);

		$diffuserPort = new EnergyDiffuser(6, 21, 20, 180, 270);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(23, $tendril);
		$tendril=new DiffuserTendril(30,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(24, $tendril);
		$tendril=new DiffuserTendril(30,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(25, $tendril);
		$tendril=new DiffuserTendril(25,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(26, $tendril);
		$tendril=new DiffuserTendril(20,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(27, $tendril);
		$tendril=new DiffuserTendril(20,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(28, $tendril);
		$tendril=new DiffuserTendril(15,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(29, $tendril);
        $this->addPrimarySystem(30, $diffuserPort);

		$diffuserStbd = new EnergyDiffuser(6, 21, 20, 0, 90);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(31, $tendril);
		$tendril=new DiffuserTendril(30,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(32, $tendril);
		$tendril=new DiffuserTendril(30,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(33, $tendril);
		$tendril=new DiffuserTendril(25,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(34, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(35, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(36, $tendril);
		$tendril=new DiffuserTendril(15,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(37, $tendril);
        $this->addPrimarySystem(38, $diffuserStbd);

		$diffuserStbd = new EnergyDiffuser(6, 21, 20, 90, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(39, $tendril);
		$tendril=new DiffuserTendril(30,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(40, $tendril);
		$tendril=new DiffuserTendril(30,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(41, $tendril);
		$tendril=new DiffuserTendril(25,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(42, $tendril);
		$tendril=new DiffuserTendril(20,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(43, $tendril);
		$tendril=new DiffuserTendril(20,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(44, $tendril);
		$tendril=new DiffuserTendril(15,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(45, $tendril);
        $this->addPrimarySystem(46, $diffuserStbd);

		//weapons - In sections for visual reasons!
        $this->addFrontSystem(47, new MolecularSlicerBeamM(5, 0, 0, 270, 90));
        $this->addFrontSystem(48, new MolecularSlicerBeamM(5, 0, 0, 90, 270));
        $this->addFrontSystem(49, new MolecularSlicerBeamM(5, 0, 0, 180, 360));
        $this->addFrontSystem(50, new MolecularSlicerBeamM(5, 0, 0, 0, 180));

		//technical thrusters - unlimited, like for MCVs		
		$this->addAftSystem(51, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(52, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(53, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(54, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
        
	    //Structure
        $this->addPrimarySystem(56, new Structure( 6, 140));
		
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
				10 => "2:BioThruster",
				12 => "0:Self Repair",
				14 => "1:Slicer Beam",
				16 => "0:Hangar",
				17 => "0:Scanner",
				18 => "0:Reactor",
				20 => "C&C", 
			),
        );
    }
}

?>

<?php declare(strict_types=1);
class shadowRegenBaseBomb extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 10000;
        $this->faction = "Shadow Association";       
        $this->phpclass = "shadowRegenBaseBomb";
        $this->imagePath = "img/ships/ShadowRegenBase.png";
        $this->canvasSize = 280;
        $this->shipClass = "Regeneration Outpost";
        $this->isd = 'Ancient';
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial

	    $this->notes = 'Enormous Unit';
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

		//Stage S (multi-bay integrated fighters): four ShadowHangars, each served by its
		//OWN Fighter Bomb (added below). bombGroupIndex pairs a bay to its bomb so the bomb
		//launches/drains ONLY that bay's 6 integrated fighters. The structure coupling is
		//carrier-wide (one Structure binds all 24). Each bomb's firing arc matches its
		//hangar's launch sides (a contiguous 240° fan). Side->deg: 0=330..30, 1=30..90,
		//2=90..150, 3=150..210, 4=210..270, 5=270..330.
		$hangar1 = new ShadowHangar(5, 6, 6);
		//$hangar1->directions = array(0, 1, 4, 5);   //sides 4,5,0,1 -> 210..90 fan
		$hangar1->bombGroupIndex = 0;
		$this->addPrimarySystem(9, $hangar1);

		$hangar2 = new ShadowHangar(5, 6, 6);
		//$hangar2->directions = array(0, 1, 2, 5);   //sides 5,0,1,2 -> 270..150 fan
		$hangar2->bombGroupIndex = 1;
		$this->addPrimarySystem(10, $hangar2);

		$hangar3 = new ShadowHangar(5, 6, 6);
		//$hangar3->directions = array(1, 2, 3, 4);   //sides 1,2,3,4 -> 30..270 fan
		$hangar3->bombGroupIndex = 2;
		$this->addPrimarySystem(11, $hangar3);

		$hangar4 = new ShadowHangar(5, 6, 6);
		//$hangar4->directions = array(2, 3, 4, 5);   //sides 2,3,4,5 -> 90..330 fan
		$hangar4->bombGroupIndex = 3;
		$this->addPrimarySystem(12, $hangar4);

		//Stage S (S-f): one Fighter Bomb per ShadowHangar — each launches that bay's pool
		//at a target hex within its arc. ($armour, $maxhealth, $powerReq, $startArc, $endArc,
		//$bombHangarIndex). Arcs mirror each hangar's 240° launch fan; bombHangarIndex pairs
		//to the matching hangar's bombGroupIndex.
		$this->addPrimarySystem(13, new ShadowFighterBomb(0, 1, 0, 240,  60, 0)); //bay 1 fan
		$this->addPrimarySystem(14, new ShadowFighterBomb(0, 1, 0, 300, 120, 1)); //bay 2 fan
		$this->addPrimarySystem(15, new ShadowFighterBomb(0, 1, 0,  60, 240, 2)); //bay 3 fan
		$this->addPrimarySystem(16, new ShadowFighterBomb(0, 1, 0,  120, 300, 3)); //bay 4 fan

        $this->addPrimarySystem(17, new SelfRepair(6, 16, 8)); //armor, structure, output
        $this->addPrimarySystem(18, new SelfRepair(6, 16, 8)); //armor, structure, output

		//EnergyDiffuser		
		$diffuserPort = new EnergyDiffuser(6, 21, 20, 270, 360);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(19, $tendril);
		$tendril=new DiffuserTendril(30,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(20, $tendril);
		$tendril=new DiffuserTendril(30,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(21, $tendril);
		$tendril=new DiffuserTendril(25,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(22, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(23, $tendril);
		$tendril=new DiffuserTendril(20,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(24, $tendril);
		$tendril=new DiffuserTendril(15,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(25, $tendril);
        $this->addPrimarySystem(26, $diffuserPort);

		$diffuserPort = new EnergyDiffuser(6, 21, 20, 180, 270);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(27, $tendril);
		$tendril=new DiffuserTendril(30,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(28, $tendril);
		$tendril=new DiffuserTendril(30,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(29, $tendril);
		$tendril=new DiffuserTendril(25,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(30, $tendril);
		$tendril=new DiffuserTendril(20,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(31, $tendril);
		$tendril=new DiffuserTendril(20,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(32, $tendril);
		$tendril=new DiffuserTendril(15,'LR');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(33, $tendril);
        $this->addPrimarySystem(34, $diffuserPort);

		$diffuserStbd = new EnergyDiffuser(6, 21, 20, 0, 90);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(35, $tendril);
		$tendril=new DiffuserTendril(30,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(36, $tendril);
		$tendril=new DiffuserTendril(30,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(37, $tendril);
		$tendril=new DiffuserTendril(25,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(38, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(39, $tendril);
		$tendril=new DiffuserTendril(20,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(40, $tendril);
		$tendril=new DiffuserTendril(15,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(41, $tendril);
        $this->addPrimarySystem(42, $diffuserStbd);

		$diffuserStbd = new EnergyDiffuser(6, 21, 20, 90, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(40,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(43, $tendril);
		$tendril=new DiffuserTendril(30,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(44, $tendril);
		$tendril=new DiffuserTendril(30,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(45, $tendril);
		$tendril=new DiffuserTendril(25,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(46, $tendril);
		$tendril=new DiffuserTendril(20,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(47, $tendril);
		$tendril=new DiffuserTendril(20,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(48, $tendril);
		$tendril=new DiffuserTendril(15,'RR');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(49, $tendril);
        $this->addPrimarySystem(50, $diffuserStbd);

		//weapons - In sections for visual reasons!
        $this->addFrontSystem(51, new MolecularSlicerBeamM(5, 0, 0, 270, 90));
        $this->addFrontSystem(52, new MolecularSlicerBeamM(5, 0, 0, 90, 270));
        $this->addFrontSystem(53, new MolecularSlicerBeamM(5, 0, 0, 180, 360));
        $this->addFrontSystem(54, new MolecularSlicerBeamM(5, 0, 0, 0, 180));

		//technical thrusters - unlimited, like for MCVs		
		$this->addAftSystem(55, new InvulnerableThruster(99, 99, 0, 99, 3)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(56, new InvulnerableThruster(99, 99, 0, 99, 1)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(57, new InvulnerableThruster(99, 99, 0, 99, 2)); //unhitable and with unlimited thrust allowance
		$this->addAftSystem(58, new InvulnerableThruster(99, 99, 0, 99, 4)); //unhitable and with unlimited thrust allowance
        
	    //Structure
        $this->addPrimarySystem(60, new Structure( 6, 140));
		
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

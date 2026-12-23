<?php declare(strict_types=1);
class shadowHeavyOSAT extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 850;
        $this->faction = "Custom Ships";       
        $this->phpclass = "shadowHeavyOSAT";
        $this->imagePath = "img/ships/ShadowDestroyer.png";
        $this->shipClass = "Shadow Heavy OSAT";
			$this->canvasSize = 110; 
        $this->isd = 'Ancient';
        $this->shipSizeClass = 1; //it's actually an MCV :)
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
		$this->advancedArmor = true;   
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 70;

		Enhancements::nonstandardEnhancementSet($this, 'ShadowShip');

	    $this->notes = 'For All Alone in the Night campaign';

       	//Primary systems
		$this->addPrimarySystem(0, new Reactor(6, 20, 0, 0));
		$scanner = new Scanner(6, 20, 4, 14);
		$scanner->markAdvanced();
       		$this->addPrimarySystem(1, $scanner);
       	$this->addPrimarySystem(2, new SelfRepair(2, 3, 2)); //armor, structure, output
       	$this->addPrimarySystem(3, new SelfRepair(2, 3, 2)); //armor, structure, output

		//EnergyDiffuser		
		$diffuserPort = new EnergyDiffuser(4, 12, 10, 180, 360);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(4, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(5, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(6, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(7, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(8, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addLeftSystem(9, $tendril);
        	$this->addPrimarySystem(10, $diffuserPort);

		$diffuserStbd = new EnergyDiffuser(4, 12, 10, 0, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(11, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(12, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(13, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(14, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(15, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addRightSystem(16, $tendril);
        	$this->addPrimarySystem(17, $diffuserStbd);

		//weapons - Forward for visual reasons!
        	$this->addFrontSystem(18, new MolecularSlicerBeamA(5, 0, 0, 300, 60));

		//thruster - Aft for visual reasons!
		//NOTE: Used a standard thruster as this is an OSAT and functionally works like a bio thruster
			$this->addAftSystem(19, new Thruster(5, 20, 0, 0, 2)); 

        $this->addPrimarySystem(20, new OSATCnC(0, 1, 0, 0));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(22, new Structure(6, 33));

		/*systems on Shadow ships CANNOT be targeted by called shots!*/
		$this->notes .= "<br>Cannot be targeted by called shots.";
		foreach ($this->systems as $sys){
			$sys->isPrimaryTargetable = false; 
			$sys->isTargetable = false; //cannot be targeted ever!
		}

		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        11 => "0:Energy Diffuser",
                        12 => "2:Thruster",
                        14 => "0:Self Repair",
						16 => "1:Advanced Slicer Beam",
                        18 => "Scanner",
						20 => "Reactor",
                ),
        );
    }
}

?>

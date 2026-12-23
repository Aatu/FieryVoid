<?php declare(strict_types=1);
class VeiledSaber extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 2850;
		$this->faction = "Torvalus Speculators";
        $this->phpclass = "VeiledSaber";
        $this->shipClass = "Veiled Saber";
            $this->variantOf = "Shrouded Saber";
			$this->occurence = "uncommon";
        $this->imagePath = "img/ships/TorvalusShroudedSaber.png";
        $this->canvasSize = 128;
	    $this->isd = 'Ancient';

		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        $this->agile = true;
        $this->jinkinglimit = 2; //Can jink!
				
        $this->gravitic = true;
		$this->advancedArmor = true;   
        
        $this->forwardDefense = 8;
        $this->sideDefense = 9;
        
        $this->turncost = 0.25;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 1;
		$this->iniativebonus = 16 *5;

		$this->trueStealth = true; //For ships that can actually be hidden, not just jammer from range.  Important for Front End.		
		$this->canPreOrder = true;        
		/*Torvalus use their own enhancement set */		
		Enhancements::nonstandardEnhancementSet($this, 'TorvalusShip');
		
         
		$this->addPrimarySystem(0, new Reactor( 5, 20, 0, 0));//armor, structure, power req, output
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
		$scanner = new ElintScanner(5, 18, 0, 8);
		$scanner->markAdvanced();
		$this->addPrimarySystem(2, $scanner);			
		$this->addPrimarySystem(3, new Engine(5, 15, 0, 12, 2));
        $this->addPrimarySystem(4, new SelfRepair(5, 6, 4)); //armor, structure, output
		$this->addPrimarySystem(5, new ShadingField(5, 16, 5, 4, 0, 360)); 
		$this->addPrimarySystem(6, new TransverseDrive(5, 16, 5, 0, 360));
		$this->addPrimarySystem(7, new GraviticThruster(5, 15, 0, 6, 3));
		$this->addPrimarySystem(8, new GraviticThruster(5, 15, 0, 6, 4));		
        
        $this->addFrontSystem(9, new VolleyLaser(5, 0, 0, 240, 120));         
        $this->addFrontSystem(10, new VolleyLaser(5, 0, 0, 240, 120));         
        $this->addFrontSystem(11, new GraviticThruster(5, 10, 0, 4, 1));		
        $this->addFrontSystem(12, new MedPowerLaser(5, 0, 0, 270, 90));          
        $this->addFrontSystem(13, new GraviticThruster(5, 10, 0, 4, 1));

		$this->addAftSystem(14, new ShadeModulator(5, 16, 15, 0, 360, 8));	
		$this->addAftSystem(15, new GraviticThruster(5, 12, 0, 4, 2));
		$this->addAftSystem(16, new GraviticThruster(5, 12, 0, 4, 2));
		$this->addAftSystem(17, new GraviticThruster(5, 12, 0, 4, 2));        
		$this->addAftSystem(18, (new JumpEngine(5, 15, 4, 10))->markAncient());
		

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(20, new Structure( 5, 100 ));
		
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				8 => "TAG:Thruster",
				9 => "Shading Field",
				10 => "Transverse Drive",
				11 => "Self Repair",
				13 => "ELINT Scanner",                
				16 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array( //Fwd
				4 => "TAG:Thruster",
				7 => "Medium Power Laser", 
				9 => "Volley Laser",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				4 => "TAG:Thruster",
				6 => "Shade Modulator",                
				8 => "Jump Engine",
				18 => "Structure",                                
				20 => "Primary",
			),
		);
		
    }
}



?>

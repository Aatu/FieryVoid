<?php declare(strict_types=1);
class ShadowMollantaAM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 1800;
		$this->faction = "Custom Ships";
        $this->phpclass = "ShadowMollantaAM";
        $this->imagePath = "img/ships/ShadowMollanta.png";
        $this->shipClass = "Shadow Mollanta Heavy Cruiser";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>12);
	    $this->isd = 2260;
		$this->notes = "Corillani People's Navy (CPN)";
		$this->notes .= "<br>Just a joke";

		$this->unofficial = true; 

		$this->enhancementOptionsDisabled[] = 'SHAD_DIFF'; //no diffuser upgrades for EA ships - they don't have know how to tabper with Shadow systems to that extent!
		$this->advancedArmor = true;   
		
        $this->forwardDefense = 13;
        $this->sideDefense = 18;
        
        $this->turncost = 1.66;
        $this->turndelaycost = 1.66;
        $this->accelcost = 6;
        $this->rollcost = 2;
        $this->pivotcost = 4;


        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(40); //pass magazine capacity - 12 rounds per class-SO rack, 20 most other shipborne racks, 60 class-B rack and 80 Reload Rack
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 40); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		$this->enhancementOptionsEnabled[] = 'AMMO_I';//add enhancement options for other missiles - Class-I	    
	    $this->enhancementOptionsEnabled[] = 'AMMO_K';//add enhancement options for other missiles - Class-K   
	    $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
	    $this->enhancementOptionsEnabled[] = 'AMMO_M';//add enhancement options for other missiles - Class-M	    
		$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
		$this->enhancementOptionsEnabled[] = 'AMMO_X';//add enhancement options for other missiles - Class-X
		$this->enhancementOptionsEnabled[] = 'AMMO_Z';//add enhancement options for other missiles - Class-Z   					
        
        $this->addPrimarySystem(1, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 16, 4, 8));
        $this->addPrimarySystem(4, new Engine(4, 20, 0, 16, 4));
        $this->addPrimarySystem(5, new JumpEngine(4, 15, 4, 36));
        $this->addPrimarySystem(6, new Hangar(2, 2));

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
            
        $this->addFrontSystem(13, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(14, new Thruster(4, 10, 0, 3, 1));      
        $this->addFrontSystem(15, new MolecularSlicerBeamL(4, 0, 0, 300, 60)); 
        $this->addFrontSystem(16, new MolecularSlicerBeamL(4, 0, 0, 300, 60));
		
        $this->addAftSystem(17, new AmmoMissileRackS(3, 0, 0, 180, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(18, new AmmoMissileRackS(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(19, new PhasingPulseCannonH(4, 0, 0, 120, 240));
        $this->addAftSystem(20, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(21, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(22, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(23, new Thruster(4, 10, 0, 4, 2));       
		
		$diffuserPort = new EnergyDiffuser(4, 9, 2, 180, 270);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addAftSystem(24, $tendril);
		$tendril=new DiffuserTendril(10,'L');//absorbtion capacity,side
		$diffuserPort->addTendril($tendril);
		$this->addAftSystem(25, $tendril);
        $this->addAftSystem(26, $diffuserPort);		
		
		$diffuserStbd = new EnergyDiffuser(4, 9, 2, 90, 180);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addAftSystem(27, $tendril);
		$tendril=new DiffuserTendril(10,'R');//absorbtion capacity,side
		$diffuserStbd->addTendril($tendril);
		$this->addAftSystem(28, $tendril);
        $this->addAftSystem(29, $diffuserStbd);
        
 		$this->addLeftSystem(30, new PhasingPulseCannonH(4, 0, 0, 300, 60));
        $this->addLeftSystem(31, new MultiphasedCutterL(2, 0, 0, 180, 360));
        $this->addLeftSystem(32, new MultiphasedCutterL(2, 0, 0, 180, 360));
        $this->addLeftSystem(33, new MultiphasedCutterL(2, 0, 0, 180, 360));        
        $this->addLeftSystem(34, new Thruster(4, 10, 0, 3, 3));
        $this->addLeftSystem(35, new Thruster(4, 10, 0, 3, 3));
        $this->addLeftSystem(36, new Hangar(2, 6));
		
 		$this->addRightSystem(37, new PhasingPulseCannonH(4, 0, 0, 300, 60));
        $this->addRightSystem(38, new MultiphasedCutterL(2, 0, 0, 0, 180));
        $this->addRightSystem(39, new MultiphasedCutterL(2, 0, 0, 0, 180));
        $this->addRightSystem(40, new MultiphasedCutterL(2, 0, 0, 0, 180));        
        $this->addRightSystem(41, new Thruster(4, 10, 0, 3, 4));
        $this->addRightSystem(42, new Thruster(4, 10, 0, 3, 4));
        $this->addRightSystem(43, new Hangar(2, 6));        
		
        $this->addFrontSystem(44, new Structure(4, 48));
        $this->addAftSystem(45, new Structure(4, 40));
        $this->addLeftSystem(46, new Structure(4, 60));
        $this->addRightSystem(47, new Structure(4, 60));
        $this->addPrimarySystem(49, new Structure(4, 60));
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				11 => "Jump Engine",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				9 => "Light Slicer Beam",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				7 => "Thruster",
				9 => "Class-S Missile Rack",
				10 => "Heavy Phasing Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				7 => "Thruster",
				9 => "Heavy Phasing Pulse Cannon",
				12 => "Light Multiphased Cutter",
				13 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				7 => "Thruster",
				9 => "Heavy Phasing Pulse Cannon",
				12 => "Light Multiphased Cutter",
				13 => "Hangar",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}



?>

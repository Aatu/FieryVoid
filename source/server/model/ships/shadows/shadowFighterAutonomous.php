<?php declare(strict_types=1);
class ShadowFighterAutonomous extends FighterFlight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 150*6;
		$this->faction = "Shadow Association";
		$this->phpclass = "ShadowFighterAutonomous";
		$this->shipClass = "Medium Fighters (Autonomous)";
		$this->imagePath = "img/ships/ShadowFighter.png";
	    
		$this->isd = 'Ancient';
		$this->factionAge = 3; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial
        /*
		$this->enhancementOptionsDisabled[] = 'POOR_TRAIN'; //there are no poorly trained Shadow fighters
		$this->enhancementOptionsDisabled[] = 'EXP_MOTIV'; //no crew - and no dropouts anyway ;)
		$this->enhancementOptionsEnabled[] = 'SHAD_CTRL'; //can be deployed as uncontrolled
		*/
		Enhancements::nonstandardEnhancementSet($this, 'ShadowFighter');
		
		$this->notes = "Shadow fighters that are not intergrated with a ship, suffer OB and Initiative Penalties.";
		
		$this->forwardDefense = 7;
		$this->sideDefense = 7;
		$this->freethrust = 15;
		$this->offensivebonus = 6;
		$this->jinkinglimit = 8;
		$this->turncost = 0.33;
        
		
	    $this->advancedArmor = true; 
        //$this->gravitic = true;
		$this->critRollMod = -100; //cannot drop out 
		
		$this->iniativebonus = 15 *5;
		$this->populate();
    }


    public function populate(): void{

        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;

        for ($i = 0; $i < $toAdd; $i++){			
			$armour = array(4, 3, 3, 3);
			$fighter = new Fighter("ShadowMediumFighterFlight", $armour, 12, $this->id);
			$fighter->displayName = "Medium Fighter";
			$fighter->imagePath = "img/ships/ShadowFighter.png";
			$fighter->iconPath = "img/ships/ShadowFighter_LARGE.png";
						
			//ramming attack - no room to show it cleanly on Aft, Diffuser and Tendrils take a lot of room...			
			$fighter->addFrontSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
			$fighter->addFrontSystem(new ftrPolarityCannon(330, 30, 1));//arcfrom, arcto, numberofguns	
			
			//Advanced Sensors
            $fighter->addFrontSystem(new Fighteradvsensors(0, 1, 0));			
			
			$diffuser = new EnergyDiffuser(0, 1, 1, 0, 360);//($armour, $maxhealth, $dissipation, $startArc, $endArc)
			$tendril=new DiffuserTendrilFtr(3,'L');//absorbtion capacity,side
			$diffuser->addTendril($tendril);
			$fighter->addAftSystem($tendril);
			$fighter->addAftSystem($diffuser);
			$tendril=new DiffuserTendrilFtr(3,'R');//absorbtion capacity,side
			$diffuser->addTendril($tendril);
			$fighter->addAftSystem($tendril);
			
			$this->addSystem($fighter);			
		}	
    }//endof function populate


/*RENAME TO _OLD - actually current state of default hit handling should be able to handle Shadow fighter just as well*/
	/*remaking damage allocation routine - this fighter is special enough (no dropouts, Diffuser) that it should actually have different priorities when handling damage allocation*/

}



?>

<?php declare(strict_types=1);
class Shipyard extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 500;//Nominal value as important and costly structure, even if with zero actual combat value!
		$this->faction = "Civilians";
        $this->phpclass = "Shipyard";
        $this->imagePath = "img/ships/Shipyard.png";
        $this->canvasSize = 200;
        $this->shipClass = "Shipyard";
        $this->variantOf = "OBSELETE";             
        $this->shipSizeClass = 3;
        $this->Enormous = false; //classify it as a Capital just so it doesn't auto-ram passing units!
		$this->iniativebonus = -200; //no voluntary movement anyway
        $this->isd = 'Variable';
	            
		$this->base = true;
		$this->smallBase = true;
		$this->nonRotating = true;  //completely immobile, doesn't even rotate
		
        $this->forwardDefense = 20;
        $this->sideDefense = 20;
        
        $this->turncost = 99;
        $this->turndelaycost = 99;
        $this->accelcost = 99;
        $this->rollcost = 99;
        $this->pivotcost = 99;	
	    
         
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 6, 2, 1));
        $this->addPrimarySystem(3, new Hangar(3, 1, 1));
		
		//Structures are not displayed properly if there are no systems - using Vree Technical Structure system :)

        $this->addFrontSystem(4, new StructureTechnical(0, 0, 0, 0));	

        $this->addAftSystem(5, new StructureTechnical(0, 0, 0, 0));

        $this->addLeftSystem(6, new StructureTechnical(0, 0, 0, 0));
        
        $this->addRightSystem(7, new StructureTechnical(0, 0, 0, 0));
				
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(8, new Structure(1, 150));
        $this->addAftSystem(9, new Structure(1, 150));
        $this->addLeftSystem(10, new Structure(1, 150));
        $this->addRightSystem(11, new Structure(1, 150));
        $this->addPrimarySystem(13, new Structure(2, 100));

        $this->hitChart = array(
                0=> array(
                        13 => "Structure",
                        15 => "Scanner",
                        17 => "Hangar",
                        19 => "Reactor",
                		20 => "C&C",
                ),
                1=> array(
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}
?>

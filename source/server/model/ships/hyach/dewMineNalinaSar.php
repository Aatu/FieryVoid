<?php declare(strict_types=1);
class dewMineNalinaSar extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 60;
	    $this->faction = "Hyach Gerontocracy";
        $this->phpclass = "dewMineNalinaSar";
        $this->imagePath = "img/ships/hyachMine.png";
        $this->shipClass = "Nalina Sar DEW Mine";
		$this->occurence = "common";
		$this->variantOf = "Aval Sar DEW Mine";
        $this->isd = 2200;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 4;
        $this->detectedSignature = 0;           
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->mineType = 'DEW';         
       		    	    	    	    
        //Block all enhancements for Mine units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Mines');	 

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new MagGravReactorTechnical(0, 1, 0, 2));
        $this->addPrimarySystem(2, new mineStealth(0, 1, 1));
        $this->addPrimarySystem(3, new MineControllerDEW(0, 1, 0, 15, 4)); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range/output, $accuracy 
        $this->addPrimarySystem(4, new BlastLaser(0, 1, 1, 0, 360));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(6, new Structure(1, 10));
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    20 => "Structure",
            )
        );
        
    }
}
?>

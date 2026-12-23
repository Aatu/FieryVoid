<?php declare(strict_types=1);
class captorMineKLH extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 16;
		$this->faction = "Kor-Lyan Kingdoms";
        $this->phpclass = "captorMineKLH";
        $this->imagePath = "img/ships/korlyan_mine.png";
        $this->shipClass = "Kovost-H Captor Mine";
		$this->occurence = "common";
		$this->variantOf = "Kovost Captor Mine";
		//$this->variantOf = 'NONE';        
        $this->isd = 2208;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 0;       
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->mineType = 'Captor';         
       		    	    	    	    
        //Block all enhancements for Terrain units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Mines');	 

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new MagGravReactorTechnical(0, 1, 0, 2));
        $this->addPrimarySystem(2, new mineStealth(0, 1, 1));
        $this->addPrimarySystem(3, new CaptorMine(0, 1, 1, 0, 360, 2, 5, 10, 1, 24)); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range, $accuracy, $diceType, $dice, $damageBonus
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(5, new Structure(0, 1));
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    20 => "Structure",
            )
        );
        
    }
}
?>

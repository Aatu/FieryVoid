<?php declare(strict_types=1);
class proxMineRakir extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 10;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "proxMineRakir";
        $this->imagePath = "img/ships/centauriMine.png";
        $this->shipClass = "Rakir Proximity Mine";
		$this->occurence = "common";
		//$this->variantOf = "Intavi-A Proximity Mine";
        $this->isd = 2200;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 4;        
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->mineType = 'Proximity';         
       		    	    	    	    
        //Block all enhancements for Mine units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Mines');	 

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new MagGravReactorTechnical(0, 1, 0, 2));
        $this->addPrimarySystem(2, new mineStealth(0, 1, 1));
        $this->addPrimarySystem(3, new ProximityMine(0, 1, 1, 0, 360, 1, 1, 0, 16)); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range, $diceType, $dice, $damageBonus 
        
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

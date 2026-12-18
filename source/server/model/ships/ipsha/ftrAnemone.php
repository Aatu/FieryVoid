<?php declare(strict_types=1);
class FtrAnemone extends FighterFlight{
  /*non-canon, older Ipsha fighters from The Great Machine*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 38*6;
        $this->faction = "Ipsha Baronies";
        $this->phpclass = "FtrAnemone";
        $this->shipClass = "Anemone Medium flight";
        //$this->imagePath = "img/ships/IpshaUrchin.png";
        $this->imagePath = "img/ships/IpshaBorgUrchin.png";
        $this->isd = 2165;
        
        $this->unofficial = true;
        
        $this->notes = 'EM hardened';	  
		//no need to make a note, this is commented in standard now
        //$this->notes .= '<br>-2 critical roll bonus'; //Anemone should have -1, and additional -1 replaces bonus vs EM weapons for all Ipsha
        $this->EMHardened = true; //EM Hardening - some weapons would check for this value!
        $this->critRollMod = -1; //generalbonus to critical/dropout rolls! (was -2: the extra -1 was FV's old stand-in for EM hardening, replaced by the tabletop rules (WeaponEM, OFFICERS_PLAN.md §9.22, 2026-10-18))
        
        $this->forwardDefense = 8;
        $this->sideDefense = 8;
        $this->freethrust = 9;
        $this->offensivebonus = 4;
        $this->jinkinglimit = 8;
        $this->turncost = 0.33;
        
	$this->gravitic = true;

    	$this->iniativebonus = 18 *5;
        $this->populate();
    }
    
    public function populate(): void{
        $current = count($this->systems);
        $new = $this->flightSize;
        $toAdd = $new - $current;
        for ($i = 0; $i < $toAdd; $i++){
            $armour = array(2, 2, 1, 1);
            $fighter = new Fighter("FtrAnemone", $armour, 11, $this->id);
            $fighter->displayName = "Anemone";
            /*
            $fighter->imagePath = "img/ships/IpshaUrchin.png";
            $fighter->iconPath = "img/ships/IpshaUrchin_large.png";
            */
            $fighter->imagePath = "img/ships/IpshaBorgUrchin.png";
            $fighter->iconPath = "img/ships/IpshaBorgUrchin_large.png";
            $frontGun = new LtSurgeBlaster(330, 30, 1); //1 gun - dmg bonus not selectable
            $fighter->addFrontSystem($frontGun);
			
			$fighter->addAftSystem(new RammingAttack(0, 0, 360, $fighter->getRammingFactor(), 0)); //ramming attack
			
			
            $this->addSystem($fighter);
       }
    }
}
?>

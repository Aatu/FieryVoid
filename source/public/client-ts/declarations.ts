import { getSystemArray, getSystemAt } from './model/accessors';
import type { Ship } from './model/ship';
import type { Slot } from './types/gamedata';
type RuleTag = { kind: string; text: string }; // scenarioCard.ruleChips entry
// Port of client/declarations.js (published as window.declarations on game.php).
//
// One object literal, as in the legacy file, same keys and order; createDeclarations() builds a fresh one
// per load (it holds the panel's mode). registerDeclarationsBootstrap() is the jQuery ready handler the legacy
// file registered after the object. The inner constructor functions (dispShipNew...) are called as
// `new (X as unknown as new () => T)()`, a type-only change.

/** Fields both card builders set on a unit (the inner dispShipNew constructors). */
interface DeclShipBase {
  id: number;
  name: string;
  class: string;
  value: number | string; // "" from the constructor, then pointCost || 0
  flight: boolean | undefined; // false from the constructor, then ship.flight (absent on ships)
  rail?: string; // getShipLogColorCss, set after construction
}
/** One EW line on a unit's card (readDeclarationsEW's dispEWNew). */
interface DeclEWEntry {
  name: string;
  targetName: string; // '' for passive DEW / jinking
  targetClass: string;
  value: number;
}
interface DeclEWShip extends DeclShipBase {
  EW: DeclEWEntry[];
}
/** One salvo line, weapons of one name at one unit counted together (readDeclarationsFire's dispFireNew). */
interface DeclFireEntry {
  wpnName: string;
  oppName: string;
  oppClass: string;
  oppId: number; // TYPE-ODDITY: the by-target sweep stores the firing Ship here (compared only by ==)
  calledid: number;
  count: number;
  chanceMin: number;
  chanceMax: number;
}
interface DeclFireShip extends DeclShipBase {
  fire: DeclFireEntry[];
}

export function createDeclarations() {
return {
   GlobalSide : '',
   GlobalContent : '',
   GlobalDisplay : '',
   //What SHOW was on before the Briefing button was pressed, so pressing it again comes
   //back to the same view rather than to a default.
   lastDataContent : 'EW',

  //reads appropriate EW declarations into table
  readDeclarationsEW: function readDeclarationsEW(){
	function dispShipNew(this: DeclEWShip) {
		this.id = -1;
		this.name = "";
		this.class = "";
		this.value = "";
		this.flight = false;
		this.EW = new Array();
	}
	function dispEWNew(this: DeclEWEntry) {
		this.name = "";
		this.targetName = "";
		this.targetClass = "";
		this.value = 0;
	}
	
    let dispShips: DeclEWShip[] = new Array(); 
    let dispShip = new (dispShipNew as unknown as new () => DeclEWShip)();
    let dispEWEntry = new (dispEWNew as unknown as new () => DeclEWEntry)();
    for (const ship of window.gamedata.ships || []){
	  if(window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) continue;
	  if(window.shipManager.shouldBeHidden(ship)) continue; //Enemy, stealth equipped and undetected, or not deployed yet.	  
      if ( (!window.shipManager.isDestroyed(ship)) || ((window.shipManager.getTurnDestroyed(ship) as number)>=window.gamedata.turn) /* TYPE-ODDITY: null when not destroyed (null >= turn is false) */ ) if( (window.declarations.GlobalSide=='Own' && window.declarations.GlobalDisplay=='Source' && window.gamedata.isMyShip(ship)) //own ship, own ew, by source
        || (window.declarations.GlobalSide!='Own' && window.declarations.GlobalDisplay=='Source' && !window.gamedata.isMyShip(ship)) //enemy ship, enemy EW, by source
        || (window.declarations.GlobalSide=='Own' && window.declarations.GlobalDisplay!='Source' && !window.gamedata.isMyShip(ship)) //enemy ship, own ew, by target
        || (window.declarations.GlobalSide!='Own' && window.declarations.GlobalDisplay!='Source' && window.gamedata.isMyShip(ship)) //own ship, enemy EW, by target
      ){
	dispShip = new (dispShipNew as unknown as new () => DeclEWShip)();
        dispShip.id = ship.id;
        dispShip.name = ship.name;
        dispShip.class = ship.shipClass;
        dispShip.value = ship.pointCost || 0;
        //Allegiance rail for the card, from the same helper the combat log uses - so it
        //follows all three of that helper's arms rather than being a CSS-class colour that
        //only 2-team participants would ever see (arch_team_colour_logic).
        dispShip.rail = window.gamedata.getShipLogColorCss(ship);
        dispShip.EW = new Array();
        //now all EW entries...either own or incoming!
        if (ship.flight || ship.jinkinglimit > 0){//for fighters (or jinking ships), show jinking in all circumstances
	  dispShip.flight = ship.flight;
	  dispEWEntry = new (dispEWNew as unknown as new () => DeclEWEntry)();	
          dispEWEntry.name = 'jinking';
          dispEWEntry.targetName = '';
          dispEWEntry.targetClass = '';
          dispEWEntry.value = window.shipManager.movement.getJinking(ship);
          dispShip.EW.push(dispEWEntry);
        }else{//for ships, show DEW in all circumstances
          dispEWEntry = new (dispEWNew as unknown as new () => DeclEWEntry)();	
          dispEWEntry.name = 'DEW';
          dispEWEntry.targetName = '';
          dispEWEntry.targetClass = '';
          dispEWEntry.value = window.ew.getDefensiveEW(ship);
          dispShip.EW.push(dispEWEntry);
        }
        if(window.declarations.GlobalDisplay=='Source'){ //by source - display EW dished out by self!
          if (!ship.flight){ //fighters do not emit any EW            
            for (const EWentry of ship.EW || []) {
		if (EWentry.turn != window.gamedata.turn) continue;
		  if (EWentry.type != 'DEW'){ //DEW already listed
		      dispEWEntry = new (dispEWNew as unknown as new () => DeclEWEntry)();		    
		      dispEWEntry.name = EWentry.type;
		      dispEWEntry.value = EWentry.amount;
		      if (EWentry.targetid>0){
			let targetUnit = window.gamedata.getShip(EWentry.targetid);
			dispEWEntry.targetName = targetUnit.name;
			dispEWEntry.targetClass = targetUnit.shipClass;
		      }else{//targetless EW                
			dispEWEntry.targetName = '';
			dispEWEntry.targetClass = '';
		      }              
		      dispShip.EW.push(dispEWEntry);
	      }
            }
          }
        }else{ //by target - display EW dished out at self BY OPPONENT! (for fighters - CCEW)
          for (const srcShip of window.gamedata.ships || []){
            if (srcShip.team != ship.team){ //enemy ships only
              for (const EWentry of srcShip.EW || []) {
		if (EWentry.turn != window.gamedata.turn) continue;
                if (EWentry.targetid == ship.id //self is target
                  || (ship.flight && EWentry.type == 'CCEW') //self is fighter and EWentry is CCEW
                ){
		  dispEWEntry = new (dispEWNew as unknown as new () => DeclEWEntry)();	 	
                  dispEWEntry.name = EWentry.type;
                  dispEWEntry.value = EWentry.amount;
                  dispEWEntry.targetName = srcShip.name; //source, in this case
                  dispEWEntry.targetClass = srcShip.shipClass;
		  dispShip.EW.push(dispEWEntry);
                }
              }
            }
          }
        }
        dispShips.push(dispShip);
      }
    }
      //sort ships by value
      dispShips.sort(function(a, b){
	if (a.flight && !b.flight){//fighters always after ships
		return 1;
	      }else if (!a.flight && b.flight){
		return -1;
	      }else if (a.value > b.value){ //more valuable units first
		return -1;
	      }else if (a.value < b.value){
		return 1;
	      }
	      else return 0;
        });

    return window.declarations.renderEWCards(dispShips);
  }, //endof function readDeclarationsEW

  /* ── RENDERING (LOG_PANEL_REDESIGN_PLAN.md Stage 4) ─────────────────────────────
     Per-unit cards in the .fv-card grammar, replacing the <big><b>/<br> dump. Same
     information, same reads out of gamedata - only the shape changes.

     The relation word ("at" / "by") is its own dim span with a real gap after it: run
     together with the name, "OEW 3 at Vorchan Talon" reads as one token rather than as
     three fields. */
  railStyle: function railStyle(logColorCss?: string) {
    let m = /color\s*:\s*([^;]+)/.exec(logColorCss || '');
    return m ? 'border-left-color:' + m[1] + ';' : '';
  },

  cardHead: function cardHead(shpEntry: DeclShipBase, readout: string) {
    return '<div class="decl-card-top">'
      + '<span class="decl-name">' + shpEntry.name + '</span>'
      + '<span class="decl-class">' + shpEntry.class + '</span>'
      + '<span class="decl-total">' + readout + '</span>'
      + '</div>';
  },

  renderEWCards: function renderEWCards(dispShips: DeclEWShip[]) {
    let out: string[] = [];
    let relation = (window.declarations.GlobalDisplay == 'Source') ? 'at' : 'by';

    for (const shpEntry of dispShips || []) { // was for...in: a no-op on null/undefined (the comparison test passes both)

      /* PER-UNIT TOTALS - currently a mental sum. Passive DEW/jinking is reported on its
         own because it is a property of the unit, not something aimed anywhere; the
         directed total is what the player is actually comparing between units. */
      let directed = 0;
      let passive = 0;
      let passiveName = '';
      for (const entry of shpEntry.EW || []) {
        let amount = parseFloat(entry.value) || 0;
        if (entry.targetName === '') {
          passive += amount;
          passiveName = entry.name;
        } else {
          directed += amount;
        }
      }

      let readout: string[] = [];
      if (passiveName) readout.push(passiveName.toUpperCase() + ' ' + passive);
      readout.push((relation === 'at' ? 'EMITTED ' : 'RECEIVED ') + directed);

      let rows = '';
      for (const EWentry of shpEntry.EW || []) {
        rows += '<li><span class="decl-what">' + EWentry.name + '</span>'
          + '<span class="decl-val">' + EWentry.value + '</span>';
        if (EWentry.targetName != '') {
          rows += '<span class="decl-rel">' + relation + '</span>'
            + '<span class="decl-who">' + EWentry.targetName
            + ' <i>(' + EWentry.targetClass + ')</i></span>';
        } else {
          rows += '<span class="decl-rel"></span><span class="decl-who"></span>';
        }
        rows += '</li>';
      }

      out.push('<div class="decl-card" style="' + window.declarations.railStyle(shpEntry.rail) + '">'
        + window.declarations.cardHead(shpEntry, readout.join(' · '))
        + '<ul class="decl-rows">' + rows + '</ul></div>');
    }

    if (out.length === 0) return '<div class="decl-empty">Nothing declared.</div>';
    return out.join('');
  },

  renderFireCards: function renderFireCards(dispShips: DeclFireShip[]) {
    let out: string[] = [];
    let relation = (window.declarations.GlobalDisplay == 'Source') ? 'at' : 'by';

    for (const shpEntry of dispShips || []) { // was for...in: a no-op on null/undefined (the comparison test passes both)

      /* PER-TARGET ROLL-UP: the salvos are grouped by the unit at the other end, so
         "everything shooting at my Vorchan" is one heading rather than a scan down a flat
         list. Insertion order is preserved so the grouping never reorders the salvos
         themselves. */
      let groups: Record<string, DeclFireEntry[]> = {};
      let order: string[] = [];
      let salvos = 0;
      let weapons = 0;

      for (const salvo of shpEntry.fire) {
        let key = salvo.oppName !== '' ? (salvo.oppName + ' \u0001 ' + salvo.oppClass) : '\u0001hex';
        if (!groups[key]) { groups[key] = []; order.push(key); }
        (groups[key] as DeclFireEntry[]).push(salvo); // set just above when missing
        salvos++;
        weapons += (parseInt(salvo.count, 10) || 0);
      }

      let body = '';
      for (let g = 0; g < order.length; g++) {
        let list = groups[order[g] as string] as DeclFireEntry[]; // g < length; every key in order has a group
        let head = (order[g] as string).split(' \u0001 ');

        if (order[g] !== '\u0001hex') {
          body += '<div class="decl-group">'
            + '<span class="decl-rel">' + relation + '</span>'
            + '<span class="decl-who">' + head[0] + ' <i>(' + head[1] + ')</i></span>'
            + '<span class="decl-group-count">' + list.length
            + (list.length === 1 ? ' salvo' : ' salvos') + '</span></div>';
        } else {
          body += '<div class="decl-group"><span class="decl-who">at hex</span></div>';
        }

        body += '<ul class="decl-rows">';
        for (let s = 0; s < list.length; s++) {
          let sal = list[s] as DeclFireEntry; // s < length
          let chance = '';
          let meter = '';
          if (sal.oppName !== '') {
            chance = sal.chanceMin + (sal.chanceMax > sal.chanceMin ? '–' + sal.chanceMax : '') + '%';
            //A small meter off the LOW end of the range, which is the number a player
            //plans against. Clamped: to-hit can be reported below 0 and above 100.
            let pct = Math.max(0, Math.min(100, parseFloat(sal.chanceMin) || 0));
            meter = '<span class="decl-meter"><span style="width:' + pct + '%"></span></span>';
          }
          body += '<li><span class="decl-what">' + sal.count + 'x ' + sal.wpnName + '</span>'
            + '<span class="decl-val">' + chance + '</span>'
            + meter + '</li>';
        }
        body += '</ul>';
      }

      let readout = salvos + (salvos === 1 ? ' SALVO' : ' SALVOS') + ' · ' + weapons + ' WPN';

      out.push('<div class="decl-card" style="' + window.declarations.railStyle(shpEntry.rail) + '">'
        + window.declarations.cardHead(shpEntry, readout)
        + body + '</div>');
    }

    if (out.length === 0) return '<div class="decl-empty">Nothing declared.</div>';
    return out.join('');
  },
  
	
 
  //reads appropriate Fire declarations into table
  readDeclarationsFire: function readDeclarationsEW(){
	function dispShipNew(this: DeclFireShip) {
		this.id = -1;
		this.name = "";
		this.class = "";
		this.value = "";
		this.flight = false;
		this.fire = new Array();
	}
	function dispFireNew(this: DeclFireEntry) {
		this.wpnName = "";
		this.oppName = "";
		this.oppClass = "";
		this.oppId = -1;
		this.calledid = -1;
		this.count = 0;
		this.chanceMin = 1000;
		this.chanceMax = -1000;
	}
	  
    let dispShips: DeclFireShip[] = new Array(); 
    let dispShip = new (dispShipNew as unknown as new () => DeclFireShip)();    
    for (const ship of window.gamedata.ships || []){
      if ( (!window.shipManager.isDestroyed(ship)) || ((window.shipManager.getTurnDestroyed(ship) as number)>=window.gamedata.turn) /* TYPE-ODDITY: null when not destroyed (null >= turn is false) */ ) if( (window.declarations.GlobalSide=='Own' && window.declarations.GlobalDisplay=='Source' && window.gamedata.isMyShip(ship)) //own ship, own fire, by source
        || (window.declarations.GlobalSide!='Own' && window.declarations.GlobalDisplay=='Source' && !window.gamedata.isMyShip(ship)) //enemy ship, enemy fire, by source
        || (window.declarations.GlobalSide=='Own' && window.declarations.GlobalDisplay!='Source' && !window.gamedata.isMyShip(ship)) //enemy ship, own fire, by target
        || (window.declarations.GlobalSide!='Own' && window.declarations.GlobalDisplay!='Source' && window.gamedata.isMyShip(ship)) //own ship, enemy fire, by target
      ){
	dispShip = new (dispShipNew as unknown as new () => DeclFireShip)();
        dispShip.id = ship.id;
        dispShip.name = ship.name;
        dispShip.class = ship.shipClass;
        dispShip.value = ship.pointCost || 0;
	dispShip.flight = ship.flight;
        dispShip.rail = window.gamedata.getShipLogColorCss(ship); //see the note in readDeclarationsEW
        //now all fire entries...either own or incoming!
        if(window.declarations.GlobalDisplay=='Source'){ //by source - display fire dished out by self!  
 	  for (let sysNo = 0; sysNo < getSystemArray(ship).length; sysNo++){
            if (getSystemAt(ship, sysNo) === undefined) continue; // a gap in the system ids
            let systemsTab = new Array();
            if (!ship.flight){ //actual ship system
	      systemsTab = [getSystemAt(ship, sysNo)];
            }else{ //fighter - with subsystems!
              //BUT both fighter and subsystem numeration is strange (eg. 10-elements table with only 1 or 2 elements)
	      systemsTab = new Array(); //if fighter does not exist, this will be just left empty
	      if (getSystemAt(ship, sysNo)){ //such fighter exists
			for (let subSysNo = 0;subSysNo<getSystemArray(getSystemAt(ship, sysNo)).length;subSysNo++){
			  if (getSystemAt(getSystemAt(ship, sysNo), subSysNo) === undefined) continue; // a gap in the system ids
			  if ( getSystemAt(getSystemAt(ship, sysNo), subSysNo)) {  
			    systemsTab.push(getSystemAt(getSystemAt(ship, sysNo), subSysNo)); //creating table with actual systems only...
			  }
			}
	      }
            }
	    for (let actSysNo = 0; actSysNo < systemsTab.length; actSysNo++){
	      let actSys = systemsTab[actSysNo];	    
	      if (actSys.fireOrders.length > 0){
		for (let fireNo = 0; fireNo < actSys.fireOrders.length; fireNo++){
		  let weapon = actSys;
		  let order = actSys.fireOrders[fireNo]; 
		  if (order.turn != window.gamedata.turn) continue;
		  if (order.type === 'meteorDefence') continue; //a Meteor Defence declaration aims at nothing - it would list as fire at itself
		  if (order.damageclass === 'EMStorm') continue; //an EM storm's log line, filed under the turn it is in force (EM_STORM_PLAN.md) - not fire either
		  if (order.damageclass === 'GravityWellPull') continue; //a Gravity Well's pull line, written as Movement closed (GRAVITY_WELL_PLAN.md) - nor this
		  if (order.type.indexOf('ntercept') == -1){ //this is actual offensive fire! skip 'intercept' and 'selfIntercept' orders
		    let dispFireEntry = new (dispFireNew as unknown as new () => DeclFireEntry)();
		    dispFireEntry.wpnName = weapon.displayName + ' ('+ weapon.firingModes[order.firingMode] +')';
	            if (order.calledid > -1 ){
		      dispFireEntry.wpnName += ' CALLED';
		      dispFireEntry.calledid = order.calledid;
		    }
		    dispFireEntry.oppId = order.targetid;
	            //if such order exists, on list, find it; else fill basic data and add to list
	            let alreadyExists = false;
	            for (const extEntry of dispShip.fire){
		      if ( extEntry.wpnName == dispFireEntry.wpnName && extEntry.oppId == dispFireEntry.oppId ){
			dispFireEntry = extEntry;    
			alreadyExists = true;
		      }
		    }
	            let targetUnit;
	            if (dispFireEntry.oppId > -1){
		      targetUnit = window.gamedata.getShip(dispFireEntry.oppId);
		    }
	            if(!alreadyExists){ //fill initial data
		      if (dispFireEntry.oppId > -1){
			dispFireEntry.oppName = targetUnit!.name; // set above under the same oppId > -1 test
                  	dispFireEntry.oppClass = targetUnit!.shipClass;
		      }
		      dispFireEntry.calledid = order.calledid;
		      dispShip.fire.push(dispFireEntry);
		    }
	            dispFireEntry.count++;
	            if(dispFireEntry.oppId > -1){ //fire at actual target
		      //Read the shot in the mode it was DECLARED in, then put the weapon back: `weapon`
		      //is the live system object a new declaration reads firingMode off, so an unrestored
		      //switch re-arms it behind the player's back - see weaponManager.setModeForFireOrder.
		      let restoreMode = window.weaponManager.setModeForFireOrder(weapon, order);
		      //`order` passed so a ballistic resolves ITS OWN launch hex - a homing missile on a
		      //later pass flies in from its target's previous hex, not from its launcher.
		      let toHit = window.weaponManager.calculateHitChange(ship, targetUnit as Ship, weapon, order.calledid, order).hitChance; // targetUnit: set above when oppId > -1, as here
		      window.weaponManager.restoreFiringMode(weapon, restoreMode);
		      if (toHit < dispFireEntry.chanceMin) dispFireEntry.chanceMin = toHit;
		      if (toHit > dispFireEntry.chanceMax) dispFireEntry.chanceMax = toHit;
		    }			  
		  }
		}    
	      }
	    }
	  }		
        }else{ //by target - display EW dished out at self BY OPPONENT! (for fighters - CCEW)
	  for (const srcShip of window.gamedata.ships || []){
            if (srcShip.team != ship.team) { //enemy units only!		    
		  for (let sysNo = 0; sysNo < getSystemArray(srcShip).length; sysNo++){
		    if (getSystemAt(srcShip, sysNo) === undefined) continue; // a gap in the system ids
		    let systemsTab = new Array();
		    if (!srcShip.flight){ //actual ship system
		      systemsTab = [getSystemAt(srcShip, sysNo)];
		    }else{ //fighter - with subsystems!
		      //BUT both fighter and subsystem numeration is strange (eg. 10-elements table with only 1 or 2 elements)
		      systemsTab = new Array(); //if fighter does not exist, this will be just left empty
		      if (getSystemAt(srcShip, sysNo)){ //such fighter exists
			for (let subSysNo = 0;subSysNo<getSystemArray(getSystemAt(srcShip, sysNo)).length;subSysNo++){
			  if (getSystemAt(getSystemAt(srcShip, sysNo), subSysNo) === undefined) continue; // a gap in the system ids
			  if ( getSystemAt(getSystemAt(srcShip, sysNo), subSysNo)) {  
			    systemsTab.push(getSystemAt(getSystemAt(srcShip, sysNo), subSysNo)); //creating table with actual systems only...
			  }
			}
		      }
		    }
		    for (let actSysNo = 0; actSysNo < systemsTab.length; actSysNo++){
		      let actSys = systemsTab[actSysNo];	      
		      if (actSys.fireOrders.length > 0){
			for (let fireNo = 0; fireNo < actSys.fireOrders.length; fireNo++){
			  let weapon = actSys;
			  let order = actSys.fireOrders[fireNo]; 
		  	  if (order.turn != window.gamedata.turn) continue;
			  if (order.type.indexOf('ntercept') == -1 && order.targetid == ship.id){ //fire at self! skip 'intercept' and 'selfIntercept' orders
			    let dispFireEntry = new (dispFireNew as unknown as new () => DeclFireEntry)();
			    dispFireEntry.wpnName = weapon.displayName + ' ('+ weapon.firingModes[order.firingMode] +')';
			    if (order.calledid > -1 ){
			      dispFireEntry.wpnName += ' CALLED';
			      dispFireEntry.calledid = order.calledid;
			    }
			    dispFireEntry.oppId = srcShip as unknown as number; //actually, here firing ship id! TYPE-ODDITY: the Ship itself, not its id
			    //if such order exists, on list, find it; else fill basic data and add to list
			    let alreadyExists = false;
			    for (const extEntry of dispShip.fire){
			      if ( extEntry.wpnName == dispFireEntry.wpnName && extEntry.oppId == dispFireEntry.oppId ){
				dispFireEntry = extEntry;    
				alreadyExists = true;
			      }
			    }
			    if(!alreadyExists){ //fill initial data
			      dispFireEntry.oppName = srcShip.name; 
			      dispFireEntry.oppClass = srcShip.shipClass;
			      dispFireEntry.calledid = order.calledid;
			      dispShip.fire.push(dispFireEntry);
			    }
			    dispFireEntry.count++;		
			      //Mode saved and restored - see the matching call in the outgoing sweep above.
			      let restoreMode = window.weaponManager.setModeForFireOrder(weapon, order);
			      //`order` passed - see the matching call in the outgoing sweep above.
			      let toHit = window.weaponManager.calculateHitChange(srcShip, ship, weapon, order.calledid, order).hitChance;
			      window.weaponManager.restoreFiringMode(weapon, restoreMode);
			      if (toHit < dispFireEntry.chanceMin) dispFireEntry.chanceMin = toHit;
			      if (toHit > dispFireEntry.chanceMax) dispFireEntry.chanceMax = toHit;
			  }
			}    
		      }
		    }
		  }
		    
	    }
	  }
        }
        dispShips.push(dispShip);
      }
    }    
      //sort ships by value
      dispShips.sort(function(a, b){
	if (a.flight && !b.flight){//fighters always after ships
		return 1;
	      }else if (!a.flight && b.flight){
		return -1;
	      }else if (a.value > b.value){ //more valuable units first
		return -1;
	      }else if (a.value < b.value){
		return 1;
	      }
	      else return 0;
        });
    
    return window.declarations.renderFireCards(dispShips);
  }, //endof function readDeclarationsFire
	
	
  
  //writes actual content to declarationsActual div
  fillDeclarationsActual: function fillDeclarationsActual() {
    //fix data (if not done yet)
    if(window.declarations.GlobalSide=='') window.declarations.GlobalSide = 'Own';
    if(window.declarations.GlobalContent=='') window.declarations.GlobalContent = 'EW';
    if(window.declarations.GlobalDisplay=='') window.declarations.GlobalDisplay = 'Source';
    
    /* BRIEFING IS A MODE. It used to be a button that overwrote this div while the SIDE
       and BY chips carried on claiming the panel showed, say, "Own EW by Source" - the
       controls lied about what was on screen. Routing it through the same dispatch is what
       fixes that, and syncControls dims the two groups that mean nothing for it. */
    if (window.declarations.GlobalContent == 'Briefing') {
      window.declarations.callGameDescriptionActual();
      window.declarations.syncControls();
      return;
    }

    //prepare data (actually text!)
    let srcData = '';
    if(window.declarations.GlobalContent=='EW'){ //display EW declarations
      srcData = window.declarations.readDeclarationsEW();
    }else{ //display fire declarations
      srcData = window.declarations.readDeclarationsFire();
    }

    //display text. The mode used to be restated as an underlined <big> heading above the
    //data; the chips say it, and the panel readout says it again, so a third copy was one
    //line of a 150px panel spent repeating the controls.
    let targetDiv = document.getElementById("declarationsActual") as HTMLElement; //$(".declarationsActual"); always on game.php
    targetDiv.style.display = "block";
    targetDiv.innerHTML = srcData;

    window.declarations.syncControls();
  }, //endof function fillDeclarationsActual

  /* Paint the chips from the state and write the panel readout. Called after every mode
     change and when the tab is shown, so the controls can never disagree with the content
     the way the old "Show description" button did. */
  syncControls: function syncControls() {
    let briefing = (window.declarations.GlobalContent == 'Briefing');

    window.$("#declSide .fv-log-chip").each(function () {
      window.$(this).attr("aria-pressed", window.$(this).data("side") === window.declarations.GlobalSide ? "true" : "false");
    });
    window.$("#declContent .fv-log-chip").each(function () {
      window.$(this).attr("aria-pressed", window.$(this).data("content") === window.declarations.GlobalContent ? "true" : "false");
    });
    window.$("#declBriefing").attr("aria-pressed", briefing ? "true" : "false");
    window.$("#declDisplay .fv-log-chip").each(function () {
      window.$(this).attr("aria-pressed", window.$(this).data("display") === window.declarations.GlobalDisplay ? "true" : "false");
    });

    /* BRIEFING IS ITS OWN CONTROL (user, 2026-08-31), sitting apart from the filters on the
       far right, because it is not a filter - it replaces the whole panel. So all THREE
       filter groups dim while it is on, not just two: none of them means anything for a
       briefing, including SHOW, which no longer carries Briefing as a third value. */
    window.$("#declSide, #declContent, #declDisplay").toggleClass("is-disabled", briefing);

    if (window.botPanel && window.botPanel.setMeta) {
      window.botPanel.setMeta('declarations', briefing
        ? 'BRIEFING'
        : (window.declarations.GlobalSide + ' ' + window.declarations.GlobalContent
           + ' BY ' + window.declarations.GlobalDisplay).toUpperCase());
    }
  },

  callOwn: function callOwn() {
    window.declarations.GlobalSide = 'Own';
    window.declarations.fillDeclarationsActual();
  },
  callEnemy: function callEnemy() {
    window.declarations.GlobalSide = 'Enemy';
    window.declarations.fillDeclarationsActual();
  },
  callEW: function callEW() {
    window.declarations.GlobalContent = 'EW';
    window.declarations.fillDeclarationsActual();
  },
  callFire: function callFire() {
    window.declarations.GlobalContent = 'Fire';
    window.declarations.fillDeclarationsActual();
  },
  callBriefing: function callBriefing() {
    window.declarations.GlobalContent = 'Briefing';
    window.declarations.fillDeclarationsActual();
  },
  callSource: function callSource() {
    window.declarations.GlobalDisplay = 'Source';
    window.declarations.fillDeclarationsActual();
  },
  callTarget: function callTarget() {
    window.declarations.GlobalDisplay = 'Target';
    window.declarations.fillDeclarationsActual();
  },

  /* THE BRIEFING, in the log panel's own grammar (user, 2026-08-31). Same three pieces as
     before - game name, rules of engagement, scenario text - but as a card with a micro-cap
     head and the rules as .fv-tag chips rather than a run of "<br>Xxx enabled." lines. The
     rules read better as chips: a player wants to know at a glance WHICH of the optional
     rules are on, and a few short tags answer that in one scan.
     The chip list is one-sided by design, exactly as the old list was: only a rule that IS
     in play gets a tag, and a rule that is off is simply absent.
     The tags ARE the lobby's Game Rules chips (user, 2026-10-30): scenarioCard.ruleChips, so
     a rule reads the same words and colour before the game and in it. Each tag's `kind` is
     its colour (logPanel.css). In-Service Date and Private Game never appear here: both are
     page-level reads on gamelobby.php, not part of gamedata. */
  callGameDescriptionActual: function callGameDescriptionActual() {
    let slots: Slot[] = [];
    for (let s in window.gamedata.slots) slots.push(window.gamedata.slots[s] as Slot); // s is a key of slots
    let tags = window.scenarioCard.ruleChips(window.gamedata.rules, {
      unlimitedPoints: slots.length > 0 && slots.every(function (slot) { return slot.points == -1; })
    });

    let html = '<div class="decl-briefing">';
    if (window.gamedata.name) {
      html += '<div class="decl-briefing-name">' + window.gamedata.name + '</div>';
    }

    html += '<div class="decl-briefing-rules">'
      + '<span class="fv-decl-rules">Rules of engagement:</span>';
    if (tags.length) {
      for (let i = 0; i < tags.length; i++) {
        //Escaped: a Terrain Map chip carries the creator's template name.
        html += '<span class="fv-tag fv-tag--' + (tags[i] as RuleTag).kind + '">' + window.scenarioCard.escapeHtml((tags[i] as RuleTag).text) + '</span>'; // i < length
      }
    } else {
      html += '<span class="fv-tag">Standard</span>';
    }
    html += '</div>';

    if (window.gamedata.description) {
      html += '<div class="decl-briefing-text">'
        + window.gamedata.description.replace(/\n/g, "<br>") + '</div>';
    }
    html += '</div>';

    let targetDiv = document.getElementById("declarationsActual") as HTMLElement; // always on game.php
    targetDiv.style.display = "block";
    targetDiv.innerHTML = html;
  }

};
}

/* The declarations control bar (LOG_PANEL_REDESIGN_PLAN.md Stage 4). Three segmented chip
   groups replacing four rows of <input type="button"> and their <br>s. Each chip just sets
   its axis and re-runs the same dispatch the old buttons did. */
export function registerDeclarationsBootstrap(): void {
    window.jQuery(function () {   //legacy: $(function ...); the same function on the page
        window.$("#declSide").on("click", ".fv-log-chip", function (this: HTMLElement) {
            if (window.$("#declSide").hasClass("is-disabled")) return;
            window.declarations.GlobalSide = String(window.$(this).data("side"));
            window.declarations.fillDeclarationsActual();
        });

        window.$("#declContent").on("click", ".fv-log-chip", function (this: HTMLElement) {
            if (window.$("#declContent").hasClass("is-disabled")) return;
            window.declarations.GlobalContent = String(window.$(this).data("content"));
            window.declarations.fillDeclarationsActual();
        });

        /* Briefing TOGGLES: pressing it again returns to whichever EW/Fire view was up before,
           so it can never strand the panel in a mode whose only way out is a guess. */
        window.$("#declBriefing").on("click", function () {
            if (window.declarations.GlobalContent === 'Briefing') {
                window.declarations.GlobalContent = window.declarations.lastDataContent || 'EW';
            } else {
                window.declarations.lastDataContent = window.declarations.GlobalContent;
                window.declarations.GlobalContent = 'Briefing';
            }
            window.declarations.fillDeclarationsActual();
        });

        window.$("#declDisplay").on("click", ".fv-log-chip", function (this: HTMLElement) {
            if (window.$("#declDisplay").hasClass("is-disabled")) return;
            window.declarations.GlobalDisplay = String(window.$(this).data("display"));
            window.declarations.fillDeclarationsActual();
        });

        /* The panel used to open blank until a button was pressed. It has three defaults
           already (Own / EW / Source, applied at the top of fillDeclarationsActual), so
           drawing them on first show costs nothing and gives the tab something to say. */
        window.$("#declarations").on("onshow", function () {
            window.declarations.fillDeclarationsActual();
        });
    });
}

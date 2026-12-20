<?php declare(strict_types=1);

	class ShipLoader{
	
		private static $factionDirMap = null;

		/* Resolve a cache file path, creating the directory if needed. Returns null when the cache
		   is unusable, in which case the caller must simply do without one.

		   The directory is scoped PER USER because the writers run as different ones: CLI scripts
		   (generateStaticShipFile.php, the test harness) run as root under `docker exec`, php-fpm
		   runs as www-data. A single shared directory is owned by whoever creates it first, and the
		   other user then gets "Permission denied" on every write forever after - which is not just
		   a lost cache, it is a fatal (see writeCacheFile). Scoping the directory rather than the
		   file means each user owns its own and both get a working cache. */
		private static function getCacheFile(string $name): ?string{
			$scope = function_exists('posix_getuid') ? posix_getuid() : (php_sapi_name() === 'cli' ? 'cli' : 'web');
			$cacheDir = sys_get_temp_dir() . '/fv_cache_' . $scope;
			if (!is_dir($cacheDir)) {
				if (!is_writable(sys_get_temp_dir())) return null;
				@mkdir($cacheDir, 0755, true);
			}
			if (!is_dir($cacheDir)) return null;

			return $cacheDir . '/' . $name . '.cache';
		}

		/* Write a cache file, or give up quietly. A cache write must never be able to take a page
		   down, and the `@` is NOT enough on its own to guarantee that: Manager.php installs an
		   error handler that throws ErrorException for every warning WITHOUT checking
		   error_reporting(), so a suppressed warning still becomes a fatal in any request that has
		   loaded Manager - which is every game and lobby page. Check before writing. */
		private static function writeCacheFile(string $cacheFile, string $data): bool{
			if ($cacheFile === null) return false;
			$isNew = !file_exists($cacheFile);
			if ($isNew ? !is_writable(dirname($cacheFile)) : !is_writable($cacheFile)) return false;
			@file_put_contents($cacheFile, $data, LOCK_EX);
			return true;
		}

		/**
		 * Build a mapping of faction names to directories containing their ships.
		 * Cached for 1 hour. Handles edge cases where ships might be in wrong directories.
		 *
		 * EXPENSIVE - this constructs every ship class in the tree (~6s, ~170MB). Never call it on
		 * a page-load path that is not already paying for a full faction list.
		 */
		public static function getFactionDirMap(): array{
			if (self::$factionDirMap !== null) return self::$factionDirMap;

			$cacheFile = self::getCacheFile('faction_dir_map');
			$cacheMaxAge = 3600; // 1 hour

			// Check for cached mapping (skip if debug mode or local server)
			if (php_sapi_name() === 'cli') {
				$isLocal = true; // or false, depending on your intention
			} else {
				$serverName = $_SERVER['SERVER_NAME'] ?? '';
				$isLocal = in_array($serverName, ['localhost', '127.0.0.1', 'fieryvoid.docker']); //fieryvoid.docker: the local Docker nginx's server_name
			}
			if (!$isLocal && $cacheFile !== null && file_exists($cacheFile) && (time() - filemtime($cacheFile)) < $cacheMaxAge) {
				$cached = @unserialize(file_get_contents($cacheFile));
				if ($cached !== false) {
					self::$factionDirMap = $cached;

					return self::$factionDirMap;
				}
			}
			
			// Build mapping by scanning all ships
			$dir = dirname(__DIR__) . "/model/ships/";
			$map = [];
			
			$handle = opendir($dir);
			while ($handle !== false && false !== ($subdir = readdir($handle))) {
				if ($subdir[0] === '.' || !is_dir($dir . $subdir)) continue;
				
				$handle2 = opendir($dir . $subdir);
				while ($handle2 !== false && false !== ($file = readdir($handle2))) {
					if ($file === '.' || $file === '..' || substr($file, -4) !== '.php') continue;
					
					$className = substr($file, 0, -4);
					if (class_exists($className)) {
						try {
							$ship = new $className(1, 0, "", 0, 0, false, false, []);
							$faction = $ship->faction;
							if (!isset($map[$faction])) {
								$map[$faction] = [];
							}
							if (!in_array($subdir, $map[$faction])) {
								$map[$faction][] = $subdir;
							}
						} catch (Exception $e) {
							// Skip problematic ship classes
						}
					}
				}
				if ($handle2 !== false) closedir($handle2);
			}
			if ($handle !== false) closedir($handle);
			
			// Cache the mapping
			self::writeCacheFile($cacheFile, serialize($map));
			self::$factionDirMap = $map;
			return $map;
		}
		
		/**
		 * Get ship class names, optionally filtered by faction for performance.
		 */
		public static function getShipClassnames(?string $faction = null): array{
			$dir = dirname(__DIR__) . "/model/ships/";
			$list = [];
			
			// If faction specified, only scan relevant directories
			$dirsToScan = null;
			if ($faction) {
				$map = self::getFactionDirMap();
				if (isset($map[$faction])) {
					$dirsToScan = $map[$faction];
				}
			}
			
			$handle = opendir($dir);
			while ($handle !== false && false !== ($entry = readdir($handle))) {
				if (!is_dir($dir.$entry) || $entry === '.' || $entry === '..') continue;
				
				// Skip directories not in our faction's list
				if ($dirsToScan !== null && !in_array($entry, $dirsToScan)) continue;
				
				$handle2 = opendir($dir.$entry);
				while ($handle2 !== false && false !== ($entry2 = readdir($handle2))){
					if ($entry2 !== '.' && $entry2 !== '..')
						$list[] = substr($entry2, 0, -4);
				}
				if ($handle2 !== false) closedir($handle2);
			}
			if ($handle !== false) closedir($handle);
			
			sort($list, SORT_STRING); //readdir lists in the filesystem's order: sorted, every server and test machine gives the same (the lobby sorts by name anyway)
			return $list;
		}
		
		public static function getAllShips($faction){
			// Server-side cache with 5-minute TTL
			$cacheFile = self::getCacheFile('ships_' . md5($faction ?? 'all'));
			$cacheMaxAge = 300; // 5 minutes
			
			// Check if valid cache exists (skip if debug mode or local server)
			if (php_sapi_name() === 'cli') {
				$isLocal = true; // or false, depending on your intention
			} else {
				$serverName = $_SERVER['SERVER_NAME'] ?? '';
				$isLocal = in_array($serverName, ['localhost', '127.0.0.1', 'fieryvoid.docker']); //fieryvoid.docker: the local Docker nginx's server_name
			}
			if (!$isLocal && $cacheFile !== null && file_exists($cacheFile) && (time() - filemtime($cacheFile)) < $cacheMaxAge) {
				$cached = @unserialize(file_get_contents($cacheFile));
				if ($cached !== false) {
					return $cached;
				}
			}
			
			// Generate fresh data - use filtered classnames for performance
			$names = self::getShipClassnames($faction);
			$ships = array();
            		$count = 0;
			foreach ($names as $name){
				if (class_exists($name)){
                    			$count++;
					$ship = new $name($count, 0, "", 0, 0, false, false, array());
					if($faction && $ship->faction != $faction){
						continue;
					}
					    foreach ($ship->systems as $system){
						$system->beforeTurn($ship, 0, 0);
					    }
        

					//enhancements (for fleet selection)
					Enhancements::setEnhancementOptions($ship);
					$ship->notesFill();
					
					if (!isset($ships[$ship->faction])){
						$ships[$ship->faction] = array();
					}
					
					$ships[$ship->faction][] = $ship;
				}
			}
			
			// Save to cache
			self::writeCacheFile($cacheFile, serialize($ships));

			return $ships;
		}
		
		/* Chameleon Sensor Suite - the vessels a disguised ship may pretend to be.
		   Per the rules: "any other kind of ship ... not a fighter ... not a base or enormous unit",
		   and same faction only (FV colours icons by TEAM, so an enemy-faction disguise renders in
		   the wrong colour and defeats itself).

		   ⚠️ This deliberately does NOT go through getAllShips(): getAllShips() calls
		   Enhancements::setEnhancementOptions() on every ship it builds, and that is where the
		   disguise option is defined - calling back into getAllShips() from there is infinite
		   recursion. Keep this self-contained.

		   Returns a list of array(phpclass, humanLabel) sorted by phpclass, with index 0 always the
		   "None" sentinel (empty phpclass) - the default, and the fallback for anything unresolvable.
		   $excludePhpclass drops the disguising ship's own class (a Dargan cannot disguise as a Dargan).

		   $crossFactionDisguises: the explicit exceptions to "same faction only" - a short hand-picked
		   list of Civilian hulls. They are added to the scan by NAME because getShipClassnames($faction)
		   only reads the disguising faction's own directories. getDisguiseLabel() honours the same list,
		   so the offered set and the accepted set stay identical.
		   ⚠️ Adding a class here shifts the stored INDEX of every later entry (the list is ksorted).*/
		private static $crossFactionDisguises = array('CivilianFreighter', 'CentauriCivilianFreighter');

		private static function isCrossFactionDisguise(string $phpclass): bool{
			return in_array($phpclass, self::$crossFactionDisguises, true);
		}

		public static function getDisguiseCandidates(?string $faction, ?string $excludePhpclass = null): array{
			static $memo = array(); //per-request; the underlying construction is the expensive part

			$key = (string)$faction;
			if (!isset($memo[$key])){
				$candidates = array();
				$names = array_unique(array_merge(self::getShipClassnames($faction), self::$crossFactionDisguises));
				foreach ($names as $name){
					if (!class_exists($name)) continue;
					$ship = new $name(0, 0, "", 0, 0, false, false, array());
					if ($ship->faction != $faction && !self::isCrossFactionDisguise($ship->phpclass)) continue;
					if (!self::isLegalDisguiseTarget($ship)) continue;
					$candidates[$ship->phpclass] = ($ship->shipClass !== '' ? $ship->shipClass : $ship->phpclass);
				}
				ksort($candidates); //stable order - the stored index means nothing without it
				$memo[$key] = $candidates;
			}

			$list = array(array('', 'None - No disguise'));
			foreach ($memo[$key] as $phpclass => $label){
				if ($excludePhpclass !== null && $phpclass === $excludePhpclass) continue;
				$list[] = array($phpclass, $label);
			}
			return $list;
		}

		/*Validate a STORED disguise choice and return its human label, or null if it is no longer
		  legal (deleted ship class, faction changed, hull retired). One ship construction, memoized,
		  so it is cheap enough to run on every in-game load of a disguised ship - which is where the
		  choice list itself is not available. Shares isLegalDisguiseTarget() with
		  getDisguiseCandidates() so the offered set and the accepted set can never drift.*/
		public static function getDisguiseLabel(?string $faction, $phpclass, ?string $excludePhpclass = null){
			static $memo = array();

			if (empty($phpclass)) return null;                       //"None"
			if ($phpclass === $excludePhpclass) return null;         //cannot disguise as itself

			$key = (string)$faction . '|' . $phpclass;
			if (!array_key_exists($key, $memo)){
				$label = null;
				if (class_exists($phpclass)){
					$ship = new $phpclass(0, 0, "", 0, 0, false, false, array());
					if (($ship->faction == $faction || self::isCrossFactionDisguise($ship->phpclass))
						&& self::isLegalDisguiseTarget($ship)){
						$label = ($ship->shipClass !== '' ? $ship->shipClass : $ship->phpclass);
					}
				}
				$memo[$key] = $label;
			}
			return $memo[$key];
		}

		public static function isLegalDisguise(?string $faction, $phpclass, ?string $excludePhpclass = null): bool{
			return self::getDisguiseLabel($faction, $phpclass, $excludePhpclass) !== null;
		}

		/*The shared predicate. A simulacrum must be a real, currently-buildable ship of a size the
		  disguising hull could plausibly be mistaken for.*/
		private static function isLegalDisguiseTarget(BaseShip $ship): bool{
			if ($ship instanceof FighterFlight) return false;        //"not a fighter"
			if ($ship instanceof Terrain) return false;
			if ($ship->base || $ship->smallBase) return false;       //"not a base"
			if ($ship->osat || $ship->mine) return false;
			if ($ship->Enormous) return false;                       //"not an enormous unit"
			if ($ship->shipSizeClass < 0 || $ship->shipSizeClass > 3) return false;
			//retired hulls: variantOf pointing at no real shipClass hides a ship from the lobby
			//(see the variantOf sentinel convention) - it must not be offerable as a disguise either
			if (in_array($ship->variantOf, array('NONE', 'OBSOLETE', 'OBSELETE'), true)) return false;
			return true;
		}

		public static function getAllFactions(): array{
			$names = self::getShipClassnames();
			$factions = array();
			$factionSet = array();
			$count = 0;
			
			foreach($names as $name){
				if (class_exists($name)){
					$count++;
					$ship = new $name($count, 0, "", 0, 0, false, false, array());
					if (!isset($factionSet[$ship->faction])){
						$factionSet[$ship->faction] = true;
						$factions[] = $ship->faction;
					}
				}
			}
			
			return $factions;
		}
	//}
	
	 //Old version before caching, keep using for static files - DK Dec 2025
	//class ShipLoader{
	
	
		public static function getShipClassnamesStatic(): array{
			$dir = dirname(__DIR__) ."/model/ships/";
			$handle = opendir($dir);
			$list = array();
			while ($handle !== false && false !== ($entry = readdir($handle))) {
			
				if (is_dir($dir.$entry) && $entry != "." && $entry != ".."){
					$handle2 = opendir($dir.$entry);
					
					while ($handle2 !== false && false !== ($entry2 = readdir($handle2))){
						if ($entry2 != "." && $entry2 != "..")
							$list[] = substr($entry2, 0, -4);
					}
					if ($handle2 !== false) { closedir($handle2); }
				}
					
			}
			if ($handle !== false) { closedir($handle); }
			
			sort($list, SORT_STRING); //readdir lists in the filesystem's order: sorted, every server and test machine gives the same (the lobby sorts by name anyway)
			return $list;
		}
		
		public static function getAllShipsStatic($faction): array{
			$names = self::getShipClassnamesStatic();
			$ships = array();
            		$count = 0;
			foreach ($names as $name){
				if (class_exists($name)){
                    			$count++;
					$ship = new $name($count, 0, "", 0, 0, false, false, array());
					if($faction && $ship->faction != $faction){
						continue;
					}
					    foreach ($ship->systems as $system){
						$system->beforeTurn($ship, 0, 0);
					    }
        

					//enhancements (for fleet selection)
					Enhancements::setEnhancementOptions($ship);
					$ship->notesFill();
					
					if (!isset($ships[$ship->faction])){
						$ships[$ship->faction] = array();
					}
					
					$ships[$ship->faction][] = $ship;
				}
			}
			
			return $ships;
		}
		
		public static function getAllFactionsStatic(): array{
			$names = self::getShipClassnamesStatic();
			$factions = array();
			$factionSet = array();
			$count = 0;
			
			foreach($names as $name){
				if (class_exists($name)){
					$count++;
					$ship = new $name($count, 0, "", 0, 0, false, false, array());
					if (!isset($factionSet[$ship->faction])){
						$factionSet[$ship->faction] = true;
						$factions[] = $ship->faction;
					}
				}
			}
			
			return $factions;
		}
		    
		//New function to suppoort new method for how staticships are loaded to help with HTTP Protocol errors - DK Dec 2025
		public static function getShipsByClass(array $classNames): array{
			$ships = array();
            $classNames = array_unique($classNames);

			/* game.php calls this on EVERY page load, for the blueprints of the ships in that one
			   game. Choice-valued enhancement options (CHAM_DISG) would enumerate the whole faction
			   to build a pick list that only the lobby buy dialog ever renders - and cold, that
			   pulls in getFactionDirMap() and constructs every ship class in the codebase. Switch
			   them off for the duration; restore in finally so a broken ship class cannot leave the
			   flag off for the lobby paths in the same request. */
			/* Same reasoning for PER-SYSTEM enhancement offers (WEAPON_ENHANCEMENTS_PLAN.md D3):
			   only the lobby needs "what MAY be bought". In game the bought rows come from
			   tac_sys_enhancements, and generating an offer list for every system of every ship on
			   every game.php load is pure waste. Restored in the same finally. */
			$offerChoiceLists = Enhancements::$offerChoiceLists;
			Enhancements::$offerChoiceLists = false;
			$offerSystemEnhancements = Enhancements::$offerSystemEnhancements;
			Enhancements::$offerSystemEnhancements = false;
			try {
				foreach ($classNames as $name){
					if (class_exists($name)){
						$ship = new $name(0, 0, "", 0, 0, false, false, array());

						foreach ($ship->systems as $system){
							$system->beforeTurn($ship, 0, 0);
						}

						//enhancements (for fleet selection)
						Enhancements::setEnhancementOptions($ship);
						$ship->notesFill();

						if (!isset($ships[$ship->faction])){
							$ships[$ship->faction] = array();
						}

						$ships[$ship->faction][$ship->phpclass] = $ship;
					}
				}
			} finally {
				Enhancements::$offerChoiceLists = $offerChoiceLists;
				Enhancements::$offerSystemEnhancements = $offerSystemEnhancements;
			}

			return $ships;
		}
	}	
	

?>

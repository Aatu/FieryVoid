<?php declare(strict_types=1);

class BuyingGamePhase implements Phase
{

    public function advance(TacGamedata $gameData, DBManager $dbManager): void
    {
        $servergamedata = $dbManager->getTacGamedata($gameData->forPlayer, $gameData->id);

        $randomTerrain = $gameData->rules->hasRuleName("asteroids") || $gameData->rules->hasRuleName("moons")
            || $gameData->rules->hasRuleName("dustAndMeteors") || $gameData->rules->hasRuleName("gravityWell");

        if ($randomTerrain){
            // Sort ships to prioritise placing larger terrain first
            usort($servergamedata->ships, function($a, $b) {
                $getWeight = function($ship) {
                    if ($ship instanceof GravityWell) return 100; //first of all: everything else keeps its distance from it
                    if ($ship instanceof moonLarge) return 90;
                    if ($ship instanceof moonNew) return 80;
                    if ($ship instanceof moonSmallNew) return 70;
                    if ($ship instanceof asteroidThreeHex) return 60;
                    if ($ship instanceof asteroidTwoHex) return 50;
                    if ($ship instanceof asteroidLNew) return 40;
                    if ($ship instanceof asteroidMNew) return 30;
                    if ($ship instanceof asteroidSNew) return 20;
                    //Last: they may sit next to anything already placed, and nothing placed
                    //after them has to keep its distance from them. The multi-hex Dust Clouds
                    //(DustField subclasses) go before the single hexes, biggest first.
                    if ($ship instanceof DustCloudSevenHex) return 13;
                    if ($ship instanceof DustCloudFiveHex) return 12;
                    if ($ship instanceof DustCloudThreeHex) return 11;
                    if ($ship instanceof DustField || $ship instanceof MeteorSwarm) return 10;
                    return 0;
                };
                
                return $getWeight($b) - $getWeight($a);
            });
        }

        // Identify participating teams and count ships per team
        $teamShips = [];
        foreach ($servergamedata->ships as $ship) {
            if ($ship->userid != -5) {
                $teamShips[$ship->team][] = $ship;
            }
        }
        
        $teams = array_keys($teamShips);
        sort($teams);
        $totalTeams = count($teams);
        
        $gamespace = $this->getGamespace($gameData);
        $width = $gamespace['width'];
        $height = $gamespace['height'];
        
        // Organize teams by Odd (Left) and Even (Right)
        $leftTeams = [];
        $rightTeams = [];

        foreach ($teams as $teamId) {
            if ($teamId % 2 != 0) {
                $leftTeams[] = $teamId;
            } else {
                $rightTeams[] = $teamId;
            }
        }

        // Calculate Team Centers
        $teamCenters = [];
        $teamHeadings = [];
        // Spacing between teams on the same side
        $teamVerticalSpacing = 20; 

        // LEFT TEAMS (Odd)
        $numLeft = count($leftTeams);
        foreach ($leftTeams as $i => $teamId) {
             // Center them vertically
             if ($numLeft > 1) {
                 $y = (($i) - ($numLeft - 1) / 2) * $teamVerticalSpacing;
             } else {
                 $y = 0;
             }
             $teamCenters[$teamId] = new OffsetCoordinate(-($width/2) - 5, $y);
             $teamHeadings[$teamId] = 0; // Face Right
        }

        // RIGHT TEAMS (Even)
        $numRight = count($rightTeams);
        foreach ($rightTeams as $i => $teamId) {
             if ($numRight > 1) {
                 $y = (($i) - ($numRight - 1) / 2) * $teamVerticalSpacing;
             } else {
                 $y = 0;
             }
             $teamCenters[$teamId] = new OffsetCoordinate(($width/2) + 5, $y);
             $teamHeadings[$teamId] = 3; // Face Left
        }

        foreach ($teams as $teamId) {
            $ships = $teamShips[$teamId];
            $center = $teamCenters[$teamId] ?? new OffsetCoordinate(0,0);
            $facing = $teamHeadings[$teamId] ?? 0;
            
            $shipCount = 0;
            $mineCount = 0;
            foreach ($ships as $ship) {
                $isMine = ($ship instanceof Mine);
                
                if ($isMine) {
                    $mineCount++;
                    $count = $mineCount;
                } else {
                    $shipCount++;
                    $count = $shipCount;
                }
                
                // Formations: Vertical Line relative to team center
                // Simple pattern: 0, 1, -1, 2, -2... along the vertical axis
                if ($count % 2 == 0) {
                    $offsetStep = $count / 2;
                } else {
                    $offsetStep = (($count - 1) / 2) * -1;
                }
                
                // Apply offset to Y axis (q, r+offset) for standard vertical stack
                // Mines are placed 2 hexes further behind on the x-axis
                $mineOffset = $isMine ? (($facing === 0) ? -2 : 2) : 0;
                $deployPos = new OffsetCoordinate($center->q + $mineOffset, $center->r + $offsetStep);

                $move = new MovementOrder(-1, "start", $deployPos, 0, 0, 5, $facing, $facing, true, 1, 0, 0);
                $ship->movement = array($move);
            }
        } 

        // Now let's see if we have to add any terrain.
        $moonPositions = [];
        $terrainOccupiedHexes = [];

        /* A map template's PRE-PLACED terrain (TerrainLayoutRule) goes on its own hexes first, and
           is registered exactly as a randomly placed unit would be - so the random pass below keeps
           its usual distance from it. Units of one class are interchangeable, so each entry takes
           the lowest-id unplaced unit of its class: process() created one per entry, and any extra
           of the same class (a random count on top) is left for the random pass. */
        $placedByLayout = [];
        $layoutRule = $gameData->rules->getRuleByName('terrainLayout');
        if ($layoutRule) {
            $pool = [];
            foreach ($servergamedata->ships as $ship) {
                if ($ship->userid == -5) $pool[$ship->phpclass][] = $ship;
            }
            foreach ($pool as $phpclass => $list) {
                usort($list, function($a, $b) { return $a->id - $b->id; });
                $pool[$phpclass] = $list;
            }

            foreach ($layoutRule->getUnitsOnMap($this->getGamespace($gameData)) as $unit) {
                if (empty($pool[$unit['phpclass']])) continue;
                $ship = array_shift($pool[$unit['phpclass']]);

                $h = isset($unit['h']) ? $unit['h'] : rand(0, 5);
                $center = new OffsetCoordinate($unit['q'], $unit['r']);
                foreach ($this->getTerrainHexes($ship, $center, $h) as $hex) {
                    $terrainOccupiedHexes[] = $hex->q . "," . $hex->r;
                }
                if ($this->isMoon($ship)) {
                    $moonPositions[] = [$unit['q'], $unit['r']];
                }

                $ship->movement = array(new MovementOrder(-1, "start", $center, 0, 0, 0, $h, $h, true, 1, 0, 0));
                $placedByLayout[$ship->id] = true;
            }
        }

        foreach ($servergamedata->ships as $ship) {
            if ($ship instanceof DustZone) {
                //The Dust Zone's unit is no part of the map: parked off it, never in the random pass.
                $ship->movement = array(new MovementOrder(-1, "start", DustZone::getParkingHex(), 0, 0, 0, 0, 0, true, 1, 0, 0));
            } else if ($randomTerrain && $ship->userid == -5 && $ship instanceof GravityWell && !isset($placedByLayout[$ship->id])) {
                /* Create Game's Gravity Well (GRAVITY_WELL_PLAN.md R4): near the centre, and registered as a moon is, so
                   the moons placed after it keep 7 hexes from it and the asteroids 4. */
                $center = $this->getGravityWellHex($this->getGamespace($gameData), $terrainOccupiedHexes);
                $moonPositions[] = [$center->q, $center->r];
                $terrainOccupiedHexes[] = $center->q . "," . $center->r;
                $ship->movement = array(new MovementOrder(-1, "start", $center, 0, 0, 0, 0, 0, true, 1, 0, 0));
            } else if ($randomTerrain && $ship->userid == -5 && !isset($placedByLayout[$ship->id])) {
                // It's an asteroid or moon, so assign a unique random position.
                $deploymentZone = $this->getGamespace($gameData);

                /* Dust and Meteor Swarms MAY be placed adjacent to other terrain, moons included
                   (user ruling 2026-09-23): no moon buffer, and only sharing a hex is refused -
                   everything else keeps its 1-hex gap. */
                $mayTouchTerrain = $this->isDustOrMeteors($ship);

                if ($ship instanceof moonSmallNew || $ship instanceof moonNew || $ship instanceof moonLarge) {
                    $maxX = (int)(($deploymentZone['width'] / 2) - 6);
                    $maxY = (int)(($deploymentZone['height'] / 2) - 4);  
                } else {
                    $maxX = (int)(($deploymentZone['width'] / 2) - 2);
                    $maxY = (int)(($deploymentZone['height'] / 2) - 1);
                }    

                // Generate a unique random position
                $attempts = 0;
                $maxAttempts = 500;
                
                while (true) {
                    $attempts++;
                    // Safety break to prevent infinite loops (ajax timeout)
                    if ($attempts > $maxAttempts) {
                        // If we can't place it safely after many tries, just place it at a random spot 
                        // and ignore the "distance to other asteroids" rule, but still try to respect Moon distance if possible.
                        // Or just allow overlap as a fallback.
                        //$usedPositions["$x,$y"] = true; // Variable not previously used? kept commented out if wasn't there or local
                         // Register hexes anyway to prevent complete overlap if possible, but we stop checking collisions rigidly
                        if ($ship instanceof moonSmallNew || $ship instanceof moonNew || $ship instanceof moonLarge) {
                            $moonPositions[] = [$x, $y];
                        }
                        foreach ($currentUnitHexes as $hex) {
                            $terrainOccupiedHexes[] = $hex->q . "," . $hex->r;
                        }
                        $move = new MovementOrder(-1, "start", $center, 0, 0, 0, $h, $h, true, 1, 0, 0);
                        $ship->movement = array($move);
                        break;
                    }

                    $x = rand(-$maxX, $maxX);
                    $y = rand(-$maxY, $maxY);
                    $h = rand(0, 5); // Generate facing inside loop to validate specific footprint

                    $valid = true;
                    $center = new OffsetCoordinate($x, $y);

                    // 1. Calculate the hexes this unit would occupy
                    $currentUnitHexes = $this->getTerrainHexes($ship, $center, $h);

                    // 2. Check collision with Moons
                    if (!$mayTouchTerrain) foreach ($moonPositions as $mPos) {
                        $moonCenter = new OffsetCoordinate($mPos[0], $mPos[1]);
                        // Moons need 7 hex buffer from other moons, Asteroids need 4 from moons
                        $limit = ($ship instanceof moonSmallNew || $ship instanceof moonNew || $ship instanceof moonLarge) ? 7 : 4;
                        
                        foreach ($currentUnitHexes as $myHex) {
                            if (Mathlib::getDistanceHex($myHex, $moonCenter) < $limit) {
                                $valid = false; 
                                break 2; // Break both loops
                            }
                        }
                    }
                    if (!$valid) continue; // Try next position

                    // 3. Check collision with other Terrain (Asteroids/Irregular)
                    // If we are over 50% of max attempts, relax the rule: allow 0 distance (adjacency), just no direct overlap
                    $minDist = ($mayTouchTerrain || $attempts > ($maxAttempts / 2)) ? 0 : 1;

                    if (!empty($terrainOccupiedHexes)) {
                        foreach ($currentUnitHexes as $myHex) {
                            foreach ($terrainOccupiedHexes as $occupiedHexStr) {
                                list($oq, $or) = explode(',', $occupiedHexStr);
                                $occupiedHex = new OffsetCoordinate((int)$oq, (int)$or);
                                
                                $dist = Mathlib::getDistanceHex($myHex, $occupiedHex);
                                if ($dist <= $minDist) { 
                                    $valid = false;
                                    break 2;
                                }
                            }
                        }
                    }
                    if (!$valid) continue;

                    // 4. Success! Register position and hexes
                    $usedPositions["$x,$y"] = true;
                    if ($ship instanceof moonSmallNew || $ship instanceof moonNew || $ship instanceof moonLarge) {
                        $moonPositions[] = [$x, $y];
                    }
                    
                    foreach ($currentUnitHexes as $hex) {
                        $terrainOccupiedHexes[] = $hex->q . "," . $hex->r;
                    }

                    // Assign movement
                    $move = new MovementOrder(-1, "start", $center, 0, 0, 0, $h, $h, true, 1, 0, 0);
                    $ship->movement = array($move);
                    break; // Break while(true)
                }
            }

            foreach ($ship->systems as $system) {
                $system->setInitialSystemData($ship);
            }
        }

        $dbManager->setPlayersWaitingStatusInGame($servergamedata->id, false);
        $dbManager->insertShips($servergamedata->id, $servergamedata->ships);
        $dbManager->insertSystemData(SystemData::getAndPurgeAllSystemData());

    }

    /* Every hex a terrain unit centred on $center with facing $h occupies: the centre, plus either
       its irregular hexOffsets turned to $h, or the full disc of radius Huge. */
    private function getTerrainHexes(BaseShip $ship, OffsetCoordinate $center, int $h): array
    {
        $hexes = [$center];

        if (property_exists($ship, 'hexOffsets') && is_array($ship->hexOffsets) && count($ship->hexOffsets) > 0) {
            foreach ($ship->hexOffsets as $offset) {
                $hexes[] = Mathlib::getRotatedHex($center, $offset, $h);
            }
        } elseif ($ship->Huge > 0) {
            // Fallback for circular Huge terrain
            $neighbours = Mathlib::getNeighbouringHexes($center, $ship->Huge);
            foreach ($neighbours as $n) {
                $hexes[] = new OffsetCoordinate($n['q'], $n['r']);
            }
        }

        return $hexes;
    }

    private function isMoon($ship): bool
    {
        return ($ship instanceof moonSmallNew) || ($ship instanceof moonNew) || ($ship instanceof moonLarge);
    }

    /* The random Gravity Well's hex (GRAVITY_WELL_PLAN.md R4): inside the central ellipse the 25% Dust clump grows in -
       semi-axes a quarter of the map's width and height, so a quarter of its area - and at least 3 hexes from any
       terrain a map template has already placed. Failing that, the most open hex it tried. */
    private function getGravityWellHex(array $space, array $occupiedHexes): OffsetCoordinate
    {
        $semiX = max(1, $space['width'] / 4);
        $semiY = max(1, $space['height'] / 4);
        $occupied = array();
        foreach ($occupiedHexes as $key) {
            list($q, $r) = explode(',', $key);
            $occupied[] = new OffsetCoordinate((int)$q, (int)$r);
        }

        $best = new OffsetCoordinate(0, 0);
        $bestClearance = -1;
        for ($attempt = 0; $attempt < 200; $attempt++) {
            $q = rand(-(int)floor($semiX), (int)floor($semiX));
            $r = rand(-(int)floor($semiY), (int)floor($semiY));
            if (pow($q / $semiX, 2) + pow($r / $semiY, 2) > 1) continue;

            $hex = new OffsetCoordinate($q, $r);
            $clearance = PHP_INT_MAX;
            foreach ($occupied as $other) $clearance = min($clearance, Mathlib::getDistanceHex($hex, $other));
            if ($clearance >= 3) return $hex;
            if ($clearance > $bestClearance) {
                $best = $hex;
                $bestClearance = $clearance;
            }
        }
        return $best;
    }

    /* TerrainLayoutRule: one unit per pre-placed entry (advance() puts each on its hex). Named in
       the same series as the random terrain of its kind, and the returned counts are where the
       random adders below start numbering, so no two units share a name. */
    /*
    public function addTerrainLayout($gameData, $dbManager, $layoutRule, $slot)
    {
        $stems = array('moon' => 'Moon', 'asteroid' => 'Asteroids', 'dust' => 'Dust', 'meteors' => 'Meteor Swarm');
        $counts = array('moon' => 0, 'asteroid' => 0, 'dust' => 0, 'meteors' => 0);

        foreach ($layoutRule->getUnitsOnMap($this->getGamespace($gameData)) as $unit) {
            if (strpos($unit['type'], 'moon') === 0) $kind = 'moon';
            else if (strpos($unit['type'], 'asteroid') === 0) $kind = 'asteroid';
            else $kind = $unit['type']; //dust, meteors

            $counts[$kind]++;
            $class = $unit['phpclass'];
            $terrain = new $class($gameData->id, -5, $stems[$kind] . " #" . $counts[$kind], $slot);
            $dbManager->submitShip($gameData->id, $terrain, -5); //nominal userid -5: terrain only
        }

        return $counts;
    }
    */

    /* TerrainLayoutRule: one unit per pre-placed entry (advance() puts each on its hex), unnumbered -
       each named as the random adders below name that class. Still returns the per-kind counts, so
       the numbered versions above and below can be switched back on without touching process(). */
    public function addTerrainLayout(TacGamedata $gameData, DBManager $dbManager, $layoutRule, $slot): array
    {
        $names = array(
            'asteroidS' => 'Asteroids', 'asteroidM' => 'Asteroids', 'asteroidL' => 'Asteroids',
            'asteroid2' => 'Asteroid', 'asteroid3' => 'Asteroid',
            'moonS' => 'Small Moon', 'moonM' => 'Moon', 'moonL' => 'Large Moon',
            'dust' => 'Dust Field', 'meteors' => 'Meteor Swarm'
        );
        $counts = array('moon' => 0, 'asteroid' => 0, 'dust' => 0, 'meteors' => 0);

        foreach ($layoutRule->getUnitsOnMap($this->getGamespace($gameData)) as $unit) {
            if (strpos($unit['type'], 'moon') === 0) $kind = 'moon';
            else if (strpos($unit['type'], 'asteroid') === 0) $kind = 'asteroid';
            else $kind = $unit['type']; //dust, meteors

            $counts[$kind]++;
            $class = $unit['phpclass'];
            $terrain = new $class($gameData->id, -5, $names[$unit['type']], $slot);
            $dbManager->submitShip($gameData->id, $terrain, -5); //nominal userid -5: terrain only
        }

        return $counts;
    }

    public function addAsteroids(TacGamedata $gameData, DBManager $dbManager, int $numberOfAsteroids, ?int $slot, int $nameOffset = 0): void
    {
        $counter = $numberOfAsteroids;
        $irregulars = floor($numberOfAsteroids/6); //one sixth of random asteroid are irregular 2 or 3 hex asteroids.

        //Generate irregular Terrain first
        while ($irregulars > 0) {
            $size = Dice::d(2, 1);  //Use a dice to decide a random size of asteroid!                    
            if($size == 1){
                //$currAsteroid = new asteroidTwoHex($gameData->id, -5, "Asteroids #" . ($counter + $nameOffset), $slot);
                $currAsteroid = new asteroidTwoHex($gameData->id, -5, "Asteroid", $slot);                
                $dbManager->submitShip($gameData->id, $currAsteroid, -5); //Save them with a nominal userid of -5, only terrain should use that!               
            }else{
                //$currAsteroid = new asteroidThreeHex($gameData->id, -5, "Asteroids #" . ($counter + $nameOffset), $slot);
                $currAsteroid = new asteroidThreeHex($gameData->id, -5, "Asteroid", $slot);                
                $dbManager->submitShip($gameData->id, $currAsteroid, -5); //Save them with a nominal userid of -5, nonly terrain should use that!                            
            }
            $counter--;
            $irregulars--;               
        }

        //Create asteroid as units in database.
        while ($counter > 0) {
            $size = Dice::d(3, 1);  //Use a dice to decide a random size of asteroid!
            if($size == 1){
                //$currAsteroid = new asteroidSNew($gameData->id, -5, "Asteroids #" . ($counter + $nameOffset), $slot);
                $currAsteroid = new asteroidSNew($gameData->id, -5, "Asteroids", $slot);                
                $dbManager->submitShip($gameData->id, $currAsteroid, -5); //Save them with a nominal userid of -5, only terrain should use that!                   
            }else if($size == 2){
                //$currAsteroid = new asteroidMNew($gameData->id, -5, "Asteroids #" . ($counter + $nameOffset), $slot);
                $currAsteroid = new asteroidMNew($gameData->id, -5, "Asteroids", $slot);                
                $dbManager->submitShip($gameData->id, $currAsteroid, -5); //Save them with a nominal userid of -5, only terrain should use that!                  
            }else{
                //$currAsteroid = new asteroidLNew($gameData->id, -5, "Asteroids #" . ($counter + $nameOffset), $slot);
                $currAsteroid = new asteroidLNew($gameData->id, -5, "Asteroids", $slot);                
                $dbManager->submitShip($gameData->id, $currAsteroid, -5); //Save them with a nominal userid of -5, nonly terrain should use that!                    
            }
            $counter--; //Reduce counter   
        }
    }        

public function addMoons(TacGamedata $gameData, DBManager $dbManager, int $smallCount, int $mediumCount, int $largeCount, ?int $slot, int $nameOffset = 0): void
{
    $moonIndex = 1 + $nameOffset;

    // Small
    for ($i = 0; $i < $smallCount; $i++) {
        //$currMoon = new moonSmallNew($gameData->id, -5, "Moon #$moonIndex", $slot);
        $currMoon = new moonSmallNew($gameData->id, -5, "Small Moon", $slot);        
        $dbManager->submitShip($gameData->id, $currMoon, -5);
        $moonIndex++;
    }

    // Medium
    for ($i = 0; $i < $mediumCount; $i++) {
        //$currMoon = new moonNew($gameData->id, -5, "Moon #$moonIndex", $slot);
        $currMoon = new moonNew($gameData->id, -5, "Moon", $slot);        
        $dbManager->submitShip($gameData->id, $currMoon, -5);
        $moonIndex++;
    }

    // Large
    for ($i = 0; $i < $largeCount; $i++) {
        //$currMoon = new moonLarge($gameData->id, -5, "Moon #$moonIndex", $slot);
        $currMoon = new moonLarge($gameData->id, -5, "Large Moon", $slot);        
        $dbManager->submitShip($gameData->id, $currMoon, -5);
        $moonIndex++;
    }
}

    /* DustAndMeteorsRule: one unit per count - DustField / MeteorSwarm, the terrain counterparts of
       the Triad Asteroid Salvo's spawns, with the same collisions and no LoS block. Placed in
       advance() by the same random pass as the rest of the terrain, under a looser spacing rule -
       see isDustOrMeteors().
       One Dust unit in six is a multi-hex Dust Cloud of 3, 5 or 7 hexes (a die picks), as one
       random asteroid in six is a 2- or 3-hex one in addAsteroids; the rest are single Dust Fields. */
    public function addDustAndMeteors(TacGamedata $gameData, DBManager $dbManager, int $dustCount, int $meteorCount, ?int $slot, int $dustOffset = 0, int $meteorOffset = 0): void
    {
        $clouds = floor($dustCount / 6);
        for ($i = 1; $i <= $dustCount; $i++) {
            if ($i <= $clouds) {
                $size = Dice::d(3, 1);
                if ($size == 1) $dust = new DustCloudThreeHex($gameData->id, -5, "Dust Cloud", $slot);
                else if ($size == 2) $dust = new DustCloudFiveHex($gameData->id, -5, "Dust Cloud", $slot);
                else $dust = new DustCloudSevenHex($gameData->id, -5, "Dust Cloud", $slot);
            } else {
                //$dust = new spawnDustField($gameData->id, -5, "Dust Field #" . ($i + $dustOffset), $slot);
                $dust = new DustField($gameData->id, -5, "Dust Field", $slot);
            }
            $dbManager->submitShip($gameData->id, $dust, -5);
        }

        for ($i = 1; $i <= $meteorCount; $i++) {
            //$meteors = new spawnMeteoroid($gameData->id, -5, "Meteor Swarm #" . ($i + $meteorOffset), $slot);
            $meteors = new MeteorSwarm($gameData->id, -5, "Meteor Swarm", $slot);            
            $dbManager->submitShip($gameData->id, $meteors, -5);
        }
    }

    private function isDustOrMeteors(BaseShip $ship): bool
    {
        return ($ship instanceof DustField) || ($ship instanceof MeteorSwarm);
    }

    /* The name a bulk purchase numbers its copies from - the row's own name, which the
       lobby sets to the ship CLASS for mines and OSATs alike (neither bulk dialog offers
       a name box).
       A trailing " #<n>" is STRIPPED first: a fleet saved out of a live game keeps one
       copy's real name ("Sentry #3") as the row name, and without this the next battle
       would field "Sentry #3 #1". */
    private function bulkNameStem(BaseShip $ship): ?string
    {
        $stem = (isset($ship->name) && $ship->name !== '') ? $ship->name : $ship->shipClass;
        $stem = preg_replace('/\s*#\d+$/', '', (string)$stem);

        return ($stem === '') ? (string)$ship->shipClass : $stem;
    }

    /* "<stem> #N", N being the next number for this phpclass in this submission.
       $counters is passed BY REFERENCE so the count runs on across separate purchases of
       the same class. */
    private function numberBulkCopy(string $stem, string $phpclass, array &$counters): string
    {
        if (!isset($counters[$phpclass])) $counters[$phpclass] = 0;
        $counters[$phpclass]++;

        return $stem . ' #' . $counters[$phpclass];
    }

    public function getGamespace(TacGamedata $gameData): array
    {
        $gamespace = $gameData->gamespace; // Example value, could also be "-1x-1"
        $defaultWidth = 60;
        $defaultHeight = 40;
        
        // Extract width and height
        sscanf($gamespace, "%dx%d", $width, $height);
        
        // Check if it's the 'Unlimited' case
        if ($width == -1 && $height == -1) {
            $width = $defaultWidth;
            $height = $defaultHeight;
        }
    
        return ['width' => $width, 'height' => $height];
    }

    public function process(TacGamedata $gameData, DBManager $dbManager, Array $ships, int $slotid = 0): void
    {

        // Optional sanity check (good for debugging)
        if ($slotid > 0 && !in_array($slotid, array_map(fn($s) => $s->slot, $gameData->slots))) {
            throw new Exception("Invalid slotid");
        }

        /* REINFORCEMENTS_PLAN.md §2.1 - THE RULE IS THE AUTHORITY, the client's flag only a claim.
           Hoisted out of both loops because hasRuleName is a linear scan over the rule list, and
           read ONCE for the whole submission because a rule cannot change mid-POST.
           Rule off means the flag is simply dropped and the unit buys front-line - never an
           exception, which would take the whole submission down over a stale browser tab. */
        $allowReinforcements = $gameData->rules->hasRuleName('allowReinforcements');

        $seenSlots = array();
        foreach($gameData->slots as $slot)
        {
            // ✅ Skip slots that are not the requested one (if $slotid > 0)
            if ($slotid > 0 && $slot->slot != $slotid) continue;

            if ($gameData->hasAlreadySubmitted($gameData->forPlayer, $slot->slot))
                continue;

            /* ⭐ Running "#N" counters for BULK-BOUGHT units, keyed by phpclass.
               A bulk purchase is ONE lobby row minted into N ships here, so without this
               every copy carries the identical name. Declared OUTSIDE the ship loop on
               purpose: the count RUNS ON across the whole submission, so a second purchase
               of the same class continues (#4, #5, ...) instead of restarting at #1.
               Per phpclass, so mines and OSATs - and two different mine types - number
               independently of each other. See numberBulkCopy() below. */
            $bulkNameCounters = array();

            /* OFFICERS_PLAN.md Stage 38: the officer rules that span a FLEET - $factionRules' perFleet / notWith, and an officer another one
               grants - judged ONCE over this player's units in the slot, in fleet order, before any is saved: a row that breaks one is zeroed
               and saved as nothing (Officers::sanitiseFleet). The lobby refuses the same purchases up front. */
            $forPlayer = $gameData->forPlayer;
            $slotNo = $slot->slot;
            $ownUnits = array_filter($ships, function ($s) use ($forPlayer, $slotNo){
                return $s->slot == $slotNo && $s->userid == $forPlayer;
            });
            Officers::sanitiseFleet(array_values($ownUnits));

            /* ORDER_VALIDATION_PLAN.md Stage 8 (D3): the fleet PRICED BY THE SERVER (FleetPrice - the lobby's own rule on the server's own
               offer) before anything is written. A unit carrying a problem, or the fleet over the slot's points, refuses the whole
               submission - a plain Exception, the player's message (D1). No switch (D3). FleetPrice also rebinds every unit's rows to the
               server's own, so what the loop below writes - rows, prices, enhvalue - is the server's. A Ramming Prow only where the game's
               Desperate rules cover the slot's team (Posture::desperate - the rule as the lobby and the AI's ramming read it). */
            $priced = FleetPrice::fleet($ownUnits, $slot->points, array(), Posture::desperate($gameData, $slot->team));
            if (!empty($priced['problems'])) {
                $unitProblems = 0;
                foreach ($priced['units'] as $k => $unitPrice) {
                    foreach ($unitPrice['problems'] as $problem) {
                        OrderGuard::log('fleet', true, $gameData, (int)$forPlayer, (int)$ownUnits[$k]->id, $problem);
                        $unitProblems++;
                    }
                }
                if (count($priced['problems']) > $unitProblems) {
                    OrderGuard::log('fleet', true, $gameData, (int)$forPlayer, 0, end($priced['problems']));
                }
                $more = count($priced['problems']) - 1;
                throw new Exception('Fleet refused: ' . $priced['problems'][0] . ($more > 0 ? " (and $more more)" : '') . '.');
            }

            foreach ($ships as $k => $ship){

                if ($ship->slot != $slot->slot)
                    continue;

                $seenSlots[$slot->slot] = true;

                if ($ship->userid == $gameData->forPlayer){
                    $unitPrice = $priced['units'][$k];
                    $bulkBuy = $unitPrice['copies']; //Stage 8: a whole number, 1 unless the unit is bulk-bought (FleetPrice)
                    /* Pre-battle damage: validated ONCE per lobby unit, not once per copy.
                       It depends only on $ship, so a bulk of 20 mines used to re-derive the
                       identical payload 20 times; the loop below just picks its own ordinal
                       out of the result. Stage 8: FleetPrice sanitised it (PreBattleDamage::sanitise). */
                    $cleanPreBattle = $unitPrice['preBattle'];

                    /* Per-system enhancements (WEAPON_ENHANCEMENTS_PLAN.md §4.5). Validated ONCE
                       per lobby unit for the same reason as the damage above, and AFTER it, so the
                       destroyed set it needs is already resolved: a refit on a system the payload
                       destroys - directly or through the structure cascade - is dropped (D11).
                       ⚠️ Resolved against $ship, NEVER $savedShip. A bulk-bought mine's $savedShip
                       is a clone whose ->systems array was rebuilt 0-INDEXED, so getSystemById
                       resolves the wrong system on it. Mines are excluded from refits anyway (D7),
                       but OSATs go through the same bulk path and are not.
                       Every price here is the SERVER's (D4) - the client's claim is discarded.
                       Stage 8: FleetPrice ran Enhancements::sanitiseSystemEnhancements, after giving a fleet-priced
                       placed officer (the Evangelist's twin) the fleet's price - what it priced is what is written. */
                    $cleanSysEnh = $unitPrice['sysEnhClean'];
                    /* OFFICERS_PLAN.md Stage 25: an Expert Political Officer's free expert and free Hardened Armour that the
                       player left unchosen are picked at random HERE, once, as the fleet is committed - stored below as the rows
                       they become (the ship-level row with the rest, the armour with $cleanSysEnh), free of charge. */
                    /* Stage 30: an Expert Quartermaster's free refit, first - a random one when none of his six was bought, the second
                       system of a half-bought one - so the Political Officer's armour below goes on the systems left. */
                    $cleanSysEnh = Officers::placeQuartermasterPicks($ship, $cleanSysEnh, $cleanPreBattle);
                    $cleanSysEnh = Officers::placePoliticalPicks($ship, $cleanSysEnh, $cleanPreBattle);
                    /* OFFICERS_PLAN.md Stage 29: an Expert Ballistic Officer's free missiles left unpicked are rolled HERE, once, onto the
                       unit's ammunition rows (free), and his extra round given to every weapon keeping its own count - written below as its
                       turn-0 starting count. */
                    Officers::placeBallisticPicks($ship, $cleanPreBattle);
                    //Stage 30: an Expert Quartermaster's free missiles left unpicked, rolled after the Ballistic Officer's (his come first)
                    Officers::placeQuartermasterMissiles($ship, $cleanPreBattle);
                    //Fold the authoritative total in BEFORE submitShip, which writes it into
                    //tac_ship.enhvalue alongside the other two buckets.
                    $ship->pointCostSysEnh = $cleanSysEnh['total'];
                    //Stage 8 (D3): and the other two are the server's prices of the unit's rows, never the client's claim
                    $ship->pointCostEnh = $unitPrice['enh'];
                    $ship->pointCostEnh2 = $unitPrice['enh2'];

                    /* REINFORCEMENTS_PLAN.md §4 Stage 1 - THE ONE PLACE THE CLIENT'S CLAIM BECOMES
                       THE REAL FLAG. Set once per lobby unit and BEFORE the bulk loop below: that
                       loop's mine branch does `clone $ship`, a shallow copy, so a scalar set here
                       rides onto every copy of a bulk for free - exactly as pointCostSysEnh above
                       does. submitShip reads $ship->reinforcement and writes the tac_ship column.
                       A reinforcement is an ORDINARY purchase with a flag on it: same shared point
                       pool, same fleet price above (Stage 8's FleetPrice), same fleet-composition checks. Nothing else
                       in this method branches on it. */
                    /* ⚠️ AND NEVER ON A UNIT THAT IS ON THE BOARD ON TURN 1 ANYWAY (user report
                       2026-08-29, game 4319). A base, an OSAT and Terrain all answer 1 to
                       getTurnDeployed before it looks at the reinforcement branch at all, so the
                       flag can never come true for them - but isReinforcement() still answers true
                       while arrivalTurn is null, and every sweep that trusts that predicate then
                       treats a unit standing on the map as something waiting in hyperspace. That is
                       how two Fixed Jump Gates bought with the lobby's REINFORCEMENTS group selected
                       ended up stamping THEMSELVES with an arrival turn.
                       BaseShip::alwaysDeploysTurnOne is the one definition, and the lobby refuses the
                       same purchases up front (gamedata.canBeReinforcement) so the group the player
                       sees and the flag the server writes cannot disagree. */
                    $ship->reinforcement = $allowReinforcements && !empty($ship->reinforcementClaim)
                        && !$ship->alwaysDeploysTurnOne();

                    /* BaseShip::isBulkBought is the single definition of "bought through
                       the bulk dialog" (mines + OSATs), mirrored client-side by
                       gamedata.isBulkRow. Captured before the loop so the stem cannot pick
                       up the suffix written on the previous pass. */
                    $bulkNamed = $ship->isBulkBought();
                    $bulkNameStem = $this->bulkNameStem($ship);

                    for ($m = 0; $m < $bulkBuy; $m++) {

                        $copyName = $bulkNamed
                            ? $this->numberBulkCopy($bulkNameStem, $ship->phpclass, $bulkNameCounters)
                            : null;

                        // For mines, clone the ship object to save it individually without random movement
                        if (isset($ship->mine) && $ship->mine) {
                            $mineToSave = clone $ship;
                            $mineToSave->userid = $gameData->forPlayer; // Ensure ownership
                            if ($copyName !== null) $mineToSave->name = $copyName;

                            // Deep clone systems so they don't share references and get overwritten
                            $clonedSystems = array();
                            foreach($ship->systems as $sysId => $sys) {
                                $clonedSys = clone $sys;
                                $clonedSystems[$sysId] = $clonedSys; //keyed by id, as the systems are (ids may have gaps)
                            }
                            $mineToSave->systems = $clonedSystems;

                            $id = $dbManager->submitShip($gameData->id, $mineToSave, $gameData->forPlayer);
                            $mineToSave->id = (int)$id; // Set the newly generated DB ID so it doesn't collide
                            $savedShip = $mineToSave;
                        } else {
                            //Non-mine bulks (OSATs) submit the same object once per copy, so
                            //the name is set on it each pass, before submitShip reads it.
                            if ($copyName !== null) $ship->name = $copyName;
                            $id = $dbManager->submitShip($gameData->id, $ship, $gameData->forPlayer);
                            $ship->id = (int)$id; //int as BaseShip::$id holds it (submitShip answers a numeric string; Manager::insertSingleShip casts the same)
                            $savedShip = $ship;
                        }

                        //the player's customization of its look (the lobby's Appearance): only what ships.json lets a
                        //player set, else dropped (ShipCustomization::forStoring) - a look never stops a fleet readying
                        $customization = ShipCustomization::forStoring($ship);
                        if ($customization !== null) $dbManager->submitShipCustomization($gameData->id, $id, $customization);

                        //unit enhancements
                        foreach($ship->enhancementOptions as $enhancementEntry){ //ID,readableName,numberTaken,limit,price,priceStep
                            $enhID = $enhancementEntry[0];
                            $enhName = Enhancements::getStoredEnhancementName($ship, $enhancementEntry); //choice-valued options store the PICK here, not the label
                            $enhNo = $enhancementEntry[2];
                            if ($enhNo > 0){ //actually taken
                                /* Low Crew Training: the scenario's d6 is rolled HERE, once per ship (each
                                   copy of a bulk its own), and stored as the row's enhname - the label
                                   Enhancements::lowCrewTrainingLabel gives that result, read back on every load.
                                   Never at getStoredEnhancementName: a saved fleet goes through that too. */
                                if ($enhID === 'LOW_TRAIN') $enhName = Enhancements::rollLowCrewTraining($ship);
                                $dbManager->submitEnhancement($gameData->id, $id, $enhID, $enhNo, $enhName);
                            }
                        }

                        /* Per-system enhancements. One row per (system, enhID), keyed by the
                           freshly minted $id, so each copy of a bulk gets its own rows.
                           $row is the SANITISED tuple built above:
                             [enhID, label, count, limit, TOTAL, priceStep, systemid, sysname]
                           enhname comes from index 1, which sanitiseSystemEnhancements filled from
                           the server-side label table - never from the client tuple. */
                        foreach ($cleanSysEnh['rows'] as $row) {
                            $dbManager->submitSystemEnhancement(
                                $gameData->id, $id, $row[6], $row[7], $row[0], $row[2], $row[1], $row[4]);
                        }

                        /* Pre-battle damage & criticals (PREBATTLE_DAMAGE_PLAN.md §4.4).
                           THE ONLY PLACE $ship->preBattleDamage is ever read - every other
                           phase ignores the field, so a client cannot inject damage mid-game.
                           Written at turn 0, which renders in the lobby, makes the structure
                           cascade fire from Deployment on, and never matches a
                           `turn == gamedata.turn` combat-log/replay filter.
                           ⚠️ Systems are resolved against $ship, NOT $savedShip. For a
                           bulk-bought mine $savedShip is a clone whose ->systems array was
                           rebuilt 0-INDEXED, so BaseShip::getSystemById (an isset() on the
                           key) would resolve the wrong system on it. The clone's systems
                           keep their original ->id values, and the rows are keyed by the
                           freshly minted $id, so every mine in the bulk still gets its own
                           correct rows.
                           $m + 1 is the MINE ORDINAL: a bulk mine purchase carries its
                           damage per copy (bucket `mne`, keyed 1..bulkBuy), so each pass
                           of this loop writes only its own copy's row. Null for anything
                           that is not a mine, which skips that bucket entirely. */
                        $mineOrdinal = (isset($ship->mine) && $ship->mine) ? ($m + 1) : null;
                        if ($cleanPreBattle) {
                            $parts = PreBattleDamage::toEntries($ship, $cleanPreBattle, $gameData->id, $id, $mineOrdinal);
                            if ($parts['damage']) {
                                $dbManager->submitDamages($gameData->id, PreBattleDamage::TURN, $parts['damage']);
                            }
                            if ($parts['criticals']) {
                                $dbManager->submitCriticals($gameData->id, $parts['criticals'], PreBattleDamage::TURN);
                            }
                        }


                        // Check if ship uses variable flight size
                        if($ship instanceof FighterFlight){
                            $dbManager->submitFlightSize($gameData->id, $id, $ship->flightSize);

                            $firstFighter = $ship->systems[1];
                            $ammo = false;

                            foreach ($firstFighter->systems as $weapon){
                                if(isset($weapon->missileArray)){
                                    $ammo = $weapon->missileArray[1]->amount;
                                    break;
                                }
                            }

                            if ($ammo){
                                $prowed = Enhancements::ramProwCraft($ship); //a craft with a Ramming Prow carries none (user, 2026-11-01)
                                foreach($ship->systems as $fighter){
                                    $carried = in_array($fighter, $prowed, true) ? 0 : $ammo;
                                    foreach ($fighter->systems as $weapon){
                                        if(isset($weapon->missileArray)){
                                            $weapon->missileArray[1]->amount = $carried;
                                            $dbManager->submitAmmo($id, $weapon->id, $gameData->id, $weapon->firingMode, $carried, 0);
                                        }
                                    }
                                }
                            }
                            else{//Marcin Sawicki: generalized version of gun ammo initialization for fighters (not for missile launchers!)
                                foreach($ship->systems as $fighter){
                                    foreach($fighter->systems as $weapon){
                                        if(isset($weapon->ammunition) && (!isset($weapon->missileArray)) && ($weapon->ammunition > 0) ){
                                            $dbManager->submitAmmo($id, $weapon->id, $gameData->id, $weapon->firingMode, $weapon->ammunition, 0);
                                        }
                                    }
                                }
                            }
                        }
                        else{
                            foreach($ship->systems as $systemIndex=>$system){
                                if(isset($system->missileArray)){
                                    // this system has a missileArray. It uses ammo
                                    foreach($system->missileArray as $firingMode=>$ammo){
                                        $dbManager->submitAmmo($id, $system->id, $gameData->id, $firingMode, $ammo->amount, 0);
                                    }
                                }
                                else if($system instanceof Weapon) { //count ammo for other weapons as well!
                                    if(isset($system->ammunition) && ($system->ammunition > 0)){
                                        $dbManager->submitAmmo($id, $system->id, $gameData->id, $system->firingMode, $system->ammunition, 0);
                                    }
                                }
                            }
                        }
                    } // End of bulkBuy loop
                }
            }

            //(the fleet's points are checked before the loop: Stage 8's FleetPrice pre-pass, negative-value enhancements priced in)

            $dbManager->setPlayerWaitingStatus($gameData->forPlayer, $gameData->id, true);

            //A map template's pre-placed terrain first; the random terrain numbers on after it.
            $named = array('moon' => 0, 'asteroid' => 0, 'dust' => 0, 'meteors' => 0);
            if ($gameData->rules->hasRuleName("terrainLayout") && $slot->slot == 1) {
                $named = $this->addTerrainLayout($gameData, $dbManager, $gameData->rules->getRuleByName('terrainLayout'), $slot->slot);
            }

            if ($gameData->rules->hasRuleName("moons") && $slot->slot == 1) {
                $moonData = $gameData->rules->getRuleByName('moons')->jsonSerialize();

                $small  = (int)($moonData['small']  ?? 0);
                $medium = (int)($moonData['medium'] ?? 0);
                $large  = (int)($moonData['large']  ?? 0);

                $this->addMoons($gameData, $dbManager, $small, $medium, $large, $slot->slot, $named['moon']);
            }

            // Now let's see if we have to add any terrain.
            if ($gameData->rules->hasRuleName("asteroids") && $slot->slot == 1) { // Generate all the asteroids from Slot/Player 1 
                $numberOfAsteroids = 0; //Initialise
                $asteroidsRule = $gameData->rules->getRuleByName('asteroids');
                
                if ($asteroidsRule && method_exists($asteroidsRule, 'jsonSerialize')) {
                    $numberOfAsteroids = $asteroidsRule->jsonSerialize();
                }                 

                $this->addAsteroids($gameData, $dbManager, $numberOfAsteroids, $slot->slot, $named['asteroid']);
            }

            if ($gameData->rules->hasRuleName("dustAndMeteors") && $slot->slot == 1) {
                $dmData = $gameData->rules->getRuleByName('dustAndMeteors')->jsonSerialize();
                $this->addDustAndMeteors($gameData, $dbManager, (int)$dmData['dust'], (int)$dmData['meteors'], $slot->slot, $named['dust'], $named['meteors']);
            }

            //The Dust Zone (DustZoneRule): its dust is the rule's hexes, and this one hidden unit owns the damage.
            if ($gameData->rules->hasRuleName("dustZone") && $slot->slot == 1) {
                $dbManager->submitShip($gameData->id, new DustZone($gameData->id, -5, "Dust", $slot->slot), -5);
            }

            //One Gravity Well (GravityWellRule) of the chosen strength - an ordinary GravityWell unit, placed in advance().
            if ($gameData->rules->hasRuleName("gravityWell") && $slot->slot == 1) {
                $wellClass = $gameData->rules->getRuleByName('gravityWell')->getGravityWellClass();
                if ($wellClass) $dbManager->submitShip($gameData->id, new $wellClass($gameData->id, -5, "Gravity Well", $slot->slot), -5);
            }

        }

        $dbManager->updatePlayerStatus($gameData->id, $gameData->forPlayer, $gameData->phase, $gameData->turn, $seenSlots);
    }
}

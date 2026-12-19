<?php declare(strict_types=1);
class Mathlib{
    
    public static $hexWidth = 86.60254;
    public static $hexSideLenght = 50;
    public static $hexHeight = 75;
    
    public static function addToHexFacing($facing, $add){
    
        if (($facing + $add) > 5){
            return self::addToHexFacing(0, ($facing + $add - 6));
        }
        
        if (($facing + $add) < 0){
            return self::addToHexFacing(6, $facing + $add);
        }
        
        return $facing + $add;
    
    }
    
    public static function getDistance(array $start, array $end): int|float{
        return sqrt(($end["x"]-$start["x"])*($end["x"]-$start["x"]) + ($end["y"]-$start["y"])*($end["y"]-$start["y"]));
    }
    
    public static function getDistanceHex(BaseShip|OffsetCoordinate|null $start, $end): int|float{
        //print(self::$hexWidth);
        //var_dump($start);
        //var_dump($end);

        if ($start instanceof BaseShip) {
            $start = $start->getHexPos();
        }

        if ($end instanceof BaseShip) {
            $end = $end->getHexPos();
        }

        if (!($start instanceof OffsetCoordinate) || !($end instanceof OffsetCoordinate)) {
            throw new Exception("You need to give 'getDistanceHex' OffsetCoordinates or BaseShips");
        }

        return $start->distanceTo($end);
    }
    
    public static function getDistanceOfShipInHex(BaseShip $ship1, BaseShip $ship2){
        $start = $ship1->getCoPos();
        $end = $ship2->getCoPos();
        
        $dis = sqrt(($end["x"]-$start["x"])*($end["x"]-$start["x"]) + ($end["y"]-$start["y"])*($end["y"]-$start["y"]));
        $disInHex = $dis / self::$hexWidth;
        return $disInHex;
        
    }
    
    
    public static function getCompassHeadingOfPos(BaseShip $observer, array|OffsetCoordinate $pos): int|float{
        
        $oPos = $observer->getCoPos();
        $tPos = ($pos instanceof OffsetCoordinate) ? self::hexCoToPixel($pos) : $pos;

        if ($oPos["x"] == $tPos["x"] && $oPos["y"] == $tPos["y"]){
            $oPos =  $observer->getPreviousCoPos();
            
        }
        
        //print($observer->name . " ".$oPos["x"] .", ". $oPos["x"]. " and ". $tPos["y"] .", ". $tPos["y"]);
        return self::getCompassHeadingOfPoint($oPos, $tPos);
        
    }
    
    
    public static function getCompassHeadingOfShip(BaseShip $observer, BaseShip $target): int|float{

        $oPos = $observer->getCoPos();
        $tPos = $target->getCoPos();

        if ($oPos["x"] == $tPos["x"] && $oPos["y"] == $tPos["y"]){
            // Attached pair share a hex AND share movement history, so the
            // motion-direction fallback below collapses to host's direction
            // of travel. The boarder's facing already encodes the answer:
            // it's maintained as host_facing + attachOffset, and the offset
            // was set so the boarder's nose points at the host's center.
            if (!empty($observer->attached) && isset($observer->attached[$target->id])){
                return $observer->getFacingAngle();
            }
            if (!empty($target->attached) && isset($target->attached[$observer->id])){
                return self::addToDirection($target->getFacingAngle(), 180);
            }

            //target speed 0 is always considered to lose Ini for relative position purposes
			//if Observer has speed 0 consider Target to have better Ini!
            if ( (BaseShip::hasBetterIniative($observer, $target) && ($observer->getSpeed()!=0)) || ($target->getSpeed()==0) ){
                $oPos =  $observer->getPreviousCoPos();
            }else{
                $tPos =  $target->getPreviousCoPos();
            }

        }
        return self::getCompassHeadingOfPoint($oPos, $tPos);

    }
        
    public static function getCompassHeadingOfPoint(array $observer, array $target): int|float{

        $heading = self::radianToDegree(atan2($target["y"] - $observer["y"], $target["x"] - $observer["x"]));

        if ($heading > 0) {
            $heading = 360 - $heading;
        } else {
            $heading = abs($heading);
        }

        return $heading;

    }
    
    public static function radianToDegree(int|float $angle): int|float{
            return $angle * (180.0 / pi());
    }
    
    public static function addToDirection(int|float $current, int|float $add): int|float{
        $ret = 0;
        if ($current + $add > 360){
            $ret =  0+($add-(360-$current));
                
        }else if ($current + $add < 0){
            $ret = 360 + ($current + $add);
        }else{  
            $ret = $current + $add;
        }

        return $ret;
    }
    
    /* Bearing at the middle of an arc. $start == $end means a full circle, whose "centre" is
       simply opposite the start - which is what makes a catch-all 360 arc lose to any narrower
       one under getAngleDistance. Used by BaseShip::doGetAttachSectionBearing to pick the
       section an arc is centred on rather than merely contains. */
    public static function getArcCentre(int $start, int $end): int|float{
        $start = fmod($start, 360);
        $end   = fmod($end, 360);
        $width = fmod($end - $start + 360, 360);
        if ($width == 0) $width = 360;

        return fmod($start + $width / 2, 360);
    }

    //Shortest angular separation between two bearings, 0-180.
    public static function getAngleDistance(int|float $a, int|float $b): int|float{
        $d = fmod(abs($a - $b), 360);

        return ($d > 180) ? 360 - $d : $d;
    }

    public static function isInArc(int|float $direction, int|float|null $start, int|float|null $end): bool{

        if ($start == $end)
            return true;
            
        if (($direction == 0 && $start == 360) || ($direction == 0 && $end == 360))
            return true;
    
        if ($start > $end){
            return ($direction >= $start || $direction <= $end);
            
        }else if ($direction >= $start && $direction <= $end){
            return true;
        }
    
        return false;
    
        
    }

    public static function isInAnyArc(int|float $direction, ?int $start, ?int $end, array $startArcArray = [], array $endArcArray = []): bool{
        // First: check the primary arc
        if (self::isInArc($direction, $start, $end)) {
            return true;
        }

        // If either array is empty, nothing more to check
        if (empty($startArcArray) || empty($endArcArray)) {
            return false;
        }

        // Iterate over matching arc pairs
        foreach ($startArcArray as $key => $startArc) {

            // Skip if no matching end arc
            if (!isset($endArcArray[$key])) {
                continue;
            }

            if (self::isInArc($direction, $startArc, $endArcArray[$key])) {
                return true;
            }
        }

        return false;
    }    

    public static function getPointInDirection( int $r, int|float $a, int|float $cx, int|float $cy): array{
            
        $x = $cx + $r * cos($a* pi() / 180);
        $y = $cy + $r * sin($a* pi() / 180);
        
        return array("x"=>$x, "y"=>$y);
    }
    
    public static function getHexToDirection($d, $x, $y): array{

        throw new Exception("Update to offset cordinates");
        $pos = self::hexCoToPixel($x, $y);
        $pos2 = self::getPointInDirection(self::$hexHeight, $d, $pos["x"], $pos["y"]);
        return self::pixelCoToHex($pos2["x"], $pos2["y"]);
        
        
    }
    
    
    public static function hexCoToPixel(OffsetCoordinate $position): array{

        $x = sqrt(3) * ($position->q - 0.5 * ($position->r & 1));
        $y = 3/2 * $position->r;

        return array("x"=>$x, "y"=>$y);
    }

    
    //New, working in testing at least, function for Pixel To Hex coordinate conversion.
    public static function pixelCoToHex(int|float $px, int|float $py): array {
        // 1. Calculate Fractional Axial Coordinates
        // q_axial = (sqrt(3)/3 * x - 1/3 * y)
        // r_axial = (2/3 * y)
        $q_axial = (sqrt(3)/3 * $px) - (1/3 * $py);
        $r_axial = (2/3) * $py;

        // 2. Round to nearest Hex (Axial)
        $roundedAxial = self::hexRound($q_axial, $r_axial);
        $x = $roundedAxial['x'];
        $z = $roundedAxial['y']; // hexRound returns x/y as q/r(z)

        // 3. Convert Axial to Offset (Odd-R)
        // col = x + (z + (z&1)) / 2
        // row = z
        $q = $x + ($z + ($z & 1)) / 2;
        $r = $z;

        return array("x" => (int)$q, "y" => (int)$r);
    }

    
    private static function hexRound(int|float $q, int|float $r): array {
        $x = $q;
        $z = $r;
        $y = -$x - $z;
    
        $rx = round($x);
        $ry = round($y);
        $rz = round($z);
    
        $x_diff = abs($rx - $x);
        $y_diff = abs($ry - $y);
        $z_diff = abs($rz - $z);
    
        if ($x_diff > $y_diff && $x_diff > $z_diff) {
            $rx = -$ry - $rz;
        } elseif ($y_diff > $z_diff) {
            $ry = -$rx - $rz;
        } else {
            $rz = -$rx - $ry;
        }
    
        return array("x" => $rx, "y" => $rz);
    }
    
    //Just a function for testing is pixelCoToHex is working correctly, or could be adjusted for vice versa - DK 03.25
    public static  function testHexConversion($q, $r): void{         
        $pixel = self::hexCoToPixel(new OffsetCoordinate($q, $r));       
        $hex = self::pixelCoToHex($pixel["x"], $pixel["y"]);        
            
        if ($hex["x"] == $q && $hex["y"] == $r) { 
            echo "PASS: ($q, $r) -> ({$pixel["x"]}, {$pixel["y"]}) -> ({$hex["x"]}, {$hex["y"]})\n"; 
        }else { 
            echo "FAIL: ($q, $r) -> ({$pixel["x"]}, {$pixel["y"]}) -> ({$hex["x"]}, {$hex["y"]})\n"; 
        } 
    } 
 

    private static function crossProduct(array $a, array $b): int|float {
        return $a['x'] * $b['y'] - $a['y'] * $b['x'];
    }

    private static function subtract(array $a, array $b): array {
        return ['x' => $a['x'] - $b['x'], 'y' => $a['y'] - $b['y']];
    }

    private static function isBetween(array $a, array $b, array $c, int|float $EPSILON): bool {
        return (
            min($a['x'], $c['x']) - $EPSILON <= $b['x'] && $b['x'] <= max($a['x'], $c['x']) + $EPSILON &&
            min($a['y'], $c['y']) - $EPSILON <= $b['y'] && $b['y'] <= max($a['y'], $c['y']) + $EPSILON
        );
    }   


    private static function doLinesIntersect(array $p1, array $p2, array $p3, array $p4): bool {
        $EPSILON = 1e-10;

        $d1 = self::subtract($p2, $p1);
        $d2 = self::subtract($p4, $p3);
        $denom = self::crossProduct($d1, $d2);
        $diff = self::subtract($p3, $p1);

        if (abs($denom) < $EPSILON) {
            if (abs(self::crossProduct($diff, $d1)) > $EPSILON) return false;
            // Colinear — check for overlap
            return (
                self::isBetween($p1, $p3, $p2, $EPSILON) ||
                self::isBetween($p1, $p4, $p2, $EPSILON) ||
                self::isBetween($p3, $p1, $p4, $EPSILON) ||
                self::isBetween($p3, $p2, $p4, $EPSILON)
            );
        }

        $t = self::crossProduct($diff, $d2) / $denom;
        $u = self::crossProduct($diff, $d1) / $denom;

        return $t >= -$EPSILON && $t <= 1 + $EPSILON && $u >= -$EPSILON && $u <= 1 + $EPSILON;
    }


    private static function getHexCorners(OffsetCoordinate $hex, int $hexSize): array {
        $shrinkFactor = 1; // Was previsouly used to shrink hex a little below.
        $hexCo = self::hexCoToPixelLoS($hex);
       
        $cx = $hexCo['x'];
        $cy = $hexCo['y'];
    
        $angles = [30, 90, 150, 210, 270, 330];
        $corners = [];
        
        foreach ($angles as $angle) {
            $radians = deg2rad($angle);
            $corners[] = [
                'x' => $cx + $shrinkFactor * $hexSize * cos($radians),
                'y' => $cy + $shrinkFactor * $hexSize * sin($radians)
            ];
        }
        return $corners;
    }
    
    public static function isLoSBlocked(OffsetCoordinate $start, OffsetCoordinate $end, ?array $blockedHexes) {
        $startPixel = self::hexCoToPixelLoS($start);
        $endPixel = self::hexCoToPixelLoS($end);
        $hexSize = 50;
        $filterRadius = 5;                

        //Get variables for bounding box below
        $lineMinQ = min($start->q, $end->q);
        $lineMaxQ = max($start->q, $end->q);
        $lineMinR = min($start->r, $end->r);
        $lineMaxR = max($start->r, $end->r);

        //Filter out the start and end hexes, as these should not block shots.
        $filteredBlockedHexes = array_filter($blockedHexes, function ($hex) use ($start, $end) {
            return !($hex->q == $start->q && $hex->r == $start->r) &&
                   !($hex->q == $end->q && $hex->r == $end->r);
        });
        
        foreach ($filteredBlockedHexes as $hex) { 
            //Bounding box to reduce the number of blocked hexes we have to consider.           
            if ($hex->q < $lineMinQ - $filterRadius || $hex->q > $lineMaxQ + $filterRadius ||
                $hex->r < $lineMinR - $filterRadius || $hex->r > $lineMaxR + $filterRadius) {
                continue;
            }
            //Get the boundaries of the blocking hex.
            $corners = self::getHexCorners($hex, $hexSize);
            $cornerCount = count($corners);

            for ($i = 0; $i < $cornerCount; $i++) {
                $p1 = $corners[$i];
                $p2 = $corners[($i + 1) % $cornerCount];
                //Check if shot intersects with those boundaries.
                if (self::doLinesIntersect($startPixel, $endPixel, $p1, $p2)) {
                    return true; // Line crosses a hex edge
                }
            }
        }
        return false; // LoS is NOT blocked
    }

    //Separate function for hex to pixel conversions in LoS calculations.  Basially multiplies hexCoToPixel by 50, but this keeps values same as Front End which is helpful for debugging etc.
    public static function hexCoToPixelLoS(OffsetCoordinate $position, int $hexSize = 50): array {
        $x = sqrt(3) * ($position->q - 0.5 * ($position->r & 1)) * $hexSize;
        $y = (3/2 * $position->r) * $hexSize;
    
        return array("x" => $x, "y" => $y);
    }
        
    public static function getNeighbouringHexes(OffsetCoordinate $position, int $radius = 1): array {
        if ($radius <= 0) return [];

        // Helper: get neighbours in odd-row offset coordinates
        $getOffsetNeighbors = function($pos) {
            $isOddRow = ($pos['r'] % 2) !== 0;
            if ($isOddRow) {
                return [
                    ['q' => $pos['q'] + 1, 'r' => $pos['r']],      // Right
                    ['q' => $pos['q'] - 1, 'r' => $pos['r']],      // Left
                    ['q' => $pos['q'] - 1, 'r' => $pos['r'] + 1],  // Upper left
                    ['q' => $pos['q'] - 1, 'r' => $pos['r'] - 1],  // Lower left
                    ['q' => $pos['q'],     'r' => $pos['r'] + 1],  // Upper right (shifted)
                    ['q' => $pos['q'],     'r' => $pos['r'] - 1]   // Lower right (shifted)
                ];
            } else {
                return [
                    ['q' => $pos['q'] + 1, 'r' => $pos['r']],      // Right
                    ['q' => $pos['q'] - 1, 'r' => $pos['r']],      // Left
                    ['q' => $pos['q'] + 1, 'r' => $pos['r'] + 1],  // Upper right
                    ['q' => $pos['q'] + 1, 'r' => $pos['r'] - 1],  // Lower right
                    ['q' => $pos['q'],     'r' => $pos['r'] + 1],  // Upper left (shifted)
                    ['q' => $pos['q'],     'r' => $pos['r'] - 1]   // Lower left (shifted)
                ];
            }
        };

        // Use associative array as visited set
        $seen = [];
        $key = function($p) { return $p['q'] . ',' . $p['r']; };

        // Mark center visited
        $center = ['q' => $position->q, 'r' => $position->r];
        $seen[$key($center)] = true;

        $frontier = [$center];
        $results = [];

        // Expand outward by rings
        for ($d = 1; $d <= $radius; $d++) {
            $next = [];
            foreach ($frontier as $node) {
                foreach ($getOffsetNeighbors($node) as $n) {
                    $k = $key($n);
                    if (!isset($seen[$k])) {
                        $seen[$k] = true;
                        $next[] = $n;
                        $results[] = $n; // store all within <= radius
                    }
                }
            }
            $frontier = $next;
        }

        return $results;
    }


    //Variable to help fetch the neighbour hexes of a given hex.
private static $neighbours = [
    [ // even rows (r & 1 == 0)
        ['q' =>  1, 'r' =>  0],   // 0: east
        ['q' =>  1, 'r' => -1],   // 1: southeast
        ['q' =>  0, 'r' => -1],   // 2: southwest
        ['q' => -1, 'r' =>  0],   // 3: west
        ['q' =>  0, 'r' =>  1],   // 4: northwest
        ['q' =>  1, 'r' =>  1],   // 5: northeast
    ],
    [ // odd rows (r & 1 == 1)
        ['q' =>  1, 'r' =>  0],   // 0: east
        ['q' =>  0, 'r' => -1],   // 1: southeast
        ['q' => -1, 'r' => -1],   // 2: southwest
        ['q' => -1, 'r' =>  0],   // 3: west
        ['q' => -1, 'r' =>  1],   // 4: northwest
        ['q' =>  0, 'r' =>  1],   // 5: northeast
    ],
];

    /**
     * Move a position in a given bearing (degrees) by a distance (in hexes).
     * @param OffsetCoordinate $pos        starting position (object with q and r)
     * @param float|int $bearing direction in degrees (0, 60, 120, 180, 240, 300)
     * @param int $distance      number of hexes to move
     * @return OffsetCoordinate            new position after movement
     */
    public static function moveInDirection(OffsetCoordinate $pos, int|float $bearing, int|float $distance): OffsetCoordinate {
        $current = new OffsetCoordinate($pos->q, $pos->r);
        $direction = self::bearingToDirectionIndex($bearing);

        for ($i = 0; $i < $distance; $i++) {
            $neighbourSet = self::$neighbours[$current->r & 1];
            $offset = $neighbourSet[$direction] ?? null;
            if (!$offset) break;

            $current = new OffsetCoordinate(
                $current->q + $offset['q'],
                $current->r + $offset['r']
            );
        }

        return $current;
    }

    /* Which of the six hex bearings takes you from $from to $to in a STRAIGHT run, or null when
       the two hexes do not lie on a common hex axis at all.

       WALKERS_OF_SIGMA_PLAN.md 3.9 (Sensor Charge Transceiver): a sensor charge flies in straight
       legs and pays a manoeuvre to change direction, so "is this waypoint reachable without
       manoeuvring, and which way is it" has to be one answerable question. Answered by WALKING
       rather than by trigonometry: moveInDirection() above is the only definition of what a hex
       direction means in this codebase, and re-deriving one from a pixel heading would give a
       second definition that disagrees with it on the odd/even row offset.

       O(6 x distance), and never called with a distance above the charge range. Returns 0 for
       $from == $to, which callers must read as "no leg", not as "due east".

       ⚠️ MIRROR PAIR with mathlib.getHexDirection in mathlib.js. The two must agree exactly, or a
       path the client drew is a path the server refuses. */
    public static function getHexDirection(BaseShip|OffsetCoordinate|null $from, $to){
        $distance = self::getDistanceHex($from, $to);
        if ($distance <= 0) return 0;

        foreach (array(0, 60, 120, 180, 240, 300) as $bearing){
            $walk = self::moveInDirection($from, $bearing, $distance);
            if ($walk->q == $to->q && $walk->r == $to->r) return $bearing;
        }

        return null;
    }

    /* Manoeuvres spent turning from one hex bearing to another: 1, 2 or 3, whichever way round the
       compass is shorter, and 0 for no change. A 60 degree turn is one manoeuvre, which is also
       what a slide costs, so this covers both of the things the rules call a manoeuvre.
       ⚠️ MIRROR PAIR with mathlib.getHexTurnCost in mathlib.js. */
    public static function getHexTurnCost($fromBearing, $toBearing): int{
        $steps = ((int)abs(((int)$fromBearing - (int)$toBearing) / 60)) % 6;
        return (int)min($steps, 6 - $steps);
    }

    /**
     * Convert bearing in degrees → neighbour index 0–5.  This might actually exist somewhere already, but it was convenient to have it nearby moveInDirection() above
     */
private static function bearingToDirectionIndex(int|float $bearing): int {
    $bearing = (($bearing % 360) + 360) % 360;
    $map = [
        0   => 0,
        60  => 1,
        120 => 2,
        180 => 3,
        240 => 4,
        300 => 5,
    ];
    return $map[$bearing] ?? 0;
}
    
/* //OLD METHOD OF pixelCoToHex() WHICH DIDN@T SEEM TO WORK CORRECTLY ANYWAY - DK 02.25
    //ATTENTION, this is bloody magic! (I don't really know how it works)
    public static function pixelCoToHex($px, $py){
                
        $hl = self::$hexSideLenght;
        $a = $hl*0.5;
        $b = $hl*0.8660254; //0.86602540378443864676372317075294
        
        
    
        $x = $px-$b;
        $y = $py-$hl;
        
        $x += $b*2;
        $y += $hl*1.5;
     
        $h = ($x/($b*2))+1; 
        
        
        //if (gamedata.scroll.y % 2 == 0){
         //   h = (x/(b*2))+0.5;
            
        //}else{
            
            
        //}
        
        $hx = $h;       
        $xmod = $hx - floor($hx);
        if ($xmod > 0.5){
            $xmod -= 0.5;
        }else{
            $xmod = 0.5 -$xmod;
        }
        $xmod *= 2;
        $ymod = $a*$xmod;
        
        $start = $a-$ymod;
        $i = 0;
        if ($py<=$start){
            while (true){
                
                $hexl = 0;
                if ($i%2==0){
                    $hexl = $hl +(($a-$ymod)*2);
                }else{
                    $hexl = $hl +(($ymod)*2);
                }
                
                $start -= $hexl;
                if ($py>=$start){
                    $hy = $i;
                    break;
                }
                $i--;
            }
        }else{
            
            while (true){
                
                $hexl = 0;
                if ($i%2==0){
                    $hexl = $hl +(($a-$ymod)*2);
                }else{
                    $hexl = $hl +(($ymod)*2);
                }
                
                $start += $hexl;
                if ($py<=$start){
                    $hy = $i;
                    break;
                }
                $i++;
            }
        }
    
        if ($hy  % 2==0){
            $hx = round($hx-1);
        }else{
            $hx = floor($hx);
        }
        
        if ($hx == -0)
            $hx = 0;
    
        if ($hy == -0)
            $hy = 0;
            
        return array("x"=>$hx, "y"=>$hy);
    }
    */        


    public static function rotateHex($q, $r, $facing): array {
        if ($facing == 0) return ["q" => $q, "r" => $r];

        // Convert Offset (Odd-R) to Cube
        // Derived from OffsetCoordinate::toCube
        $x = $q - ($r + ($r & 1)) / 2;
        $z = $r;
        $y = -$x - $z;

        // Rotate Cube $facing times (Clockwise)
        // (x, y, z) -> (-z, -x, -y)
        for ($i = 0; $i < $facing; $i++) {
            $newX = -$z;
            $newY = -$x;
            $newZ = -$y;
            $x = $newX;
            $y = $newY;
            $z = $newZ;
        }

        // Convert Cube back to Offset (Odd-R)
        // Derived from CubeCoordinate::toOffset
        $newQ = $x + ($z + ($z & 1)) / 2;
        $newR = $z;

        return ["q" => (int)$newQ, "r" => (int)$newR];
    }

    public static function getRotatedHex(OffsetCoordinate $center, array $offset, int $facing): OffsetCoordinate {
        // Ensure center is OffsetCoordinate for conversion
        if (!($center instanceof OffsetCoordinate)) {
            $cq = is_array($center) ? $center['q'] : $center->q;
            $cr = is_array($center) ? $center['r'] : $center->r;
            $center = new OffsetCoordinate($cq, $cr);
        }

        // 1. Get pixel coordinates
        $centerPx = self::hexCoToPixel($center);
        
        $oq = is_array($offset) ? $offset['q'] : $offset->q;
        $or = is_array($offset) ? $offset['r'] : $offset->r;
        $offsetObj = new OffsetCoordinate($oq, $or);
        $offsetPx = self::hexCoToPixel($offsetObj);

        $zero = new OffsetCoordinate(0, 0);
        $zeroPx = self::hexCoToPixel($zero);

        $vecX = $offsetPx['x'] - $zeroPx['x'];
        $vecY = $offsetPx['y'] - $zeroPx['y'];

        // 2. Rotate Vector
        // Standard Matrix with Negative Angle
        // Matches Client Logic exactly.
        $angle = deg2rad(-$facing * 60);
        $rotX = $vecX * cos($angle) - $vecY * sin($angle);
        $rotY = $vecX * sin($angle) + $vecY * cos($angle);

        // 3. Add to center
        $targetPxX = $centerPx['x'] + $rotX;
        $targetPxY = $centerPx['y'] + $rotY;

        // 4. Convert back
        $res = self::pixelCoToHex($targetPxX, $targetPxY);
        return new OffsetCoordinate((int)round($res['x']), (int)round($res['y']));
    }
}
?>

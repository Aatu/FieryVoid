<?php
declare(strict_types=1);

class CubeCoordinate
{

    public float $x = 0;
    public float $y = 0;
    public float $z = 0;

    private const PRECISION = 4;

    private const NEIGHBOURS = [
        [ "x"=>  1, "y"=> -1, "z"=> 0 ], [ "x"=>  1, "y"=>  0, "z"=> -1 ], [ "x"=>  0, "y"=>  1, "z"=> -1 ],
        [ "x"=> -1, "y"=>  1, "z"=> 0 ], [ "x"=> -1, "y"=>  0, "z"=>  1 ], [ "x"=>  0, "y"=> -1, "z"=>  1 ]
    ];

    public function __construct(mixed $x, mixed $y = null, mixed $z = null)
    {
        if ($x instanceof CubeCoordinate){
            $this->x = round((int)$x->x, self::PRECISION);
            $this->y = round((int)$x->y, self::PRECISION);
            $this->z = round((int)$x->z, self::PRECISION);
        } else if (isset($x["x"]) && isset($x["y"]) && isset($x["z"])) {
            $this->x = round((int)$x["x"], self::PRECISION);
            $this->y = round((int)$x["y"], self::PRECISION);
            $this->z = round((int)$x["z"], self::PRECISION);
        } else {
            $this->x = round((int)$x, self::PRECISION);
            $this->y = round((int)$y, self::PRECISION);
            $this->z = round((int)$z, self::PRECISION);
        }

        $this->validate();
    }


    public function round(): CubeCoordinate
    {
        if ($this->x % 1 === 0 && $this->y % 1 === 0 && $this->z % 1 === 0) {
            return $this;
        }

        $rx = round($this->x);
        $ry = round($this->y);
        $rz = round($this->z);

        $x_diff = abs($rx - $this->x);
        $y_diff = abs($ry - $this->y);
        $z_diff = abs($rz - $this->z);

        if ($x_diff > $y_diff && $x_diff > $z_diff) {
            $rx = -$ry - $rz;
        } else if ($y_diff > $z_diff) {
            $ry = -$rx - $rz;
        } else {
            $rz = -$rx - $ry;
        }

        return new CubeCoordinate($rx, $ry, $rz);
    }

    private function validate(): void
    {
        if (abs($this->x + $this->y + $this->z) > 0.001) {
            throw new Exception(
                "Invalid Cube coordinates: (" . $this->x . ", " . $this->y . ", " . $this->z . ")"
            );
        }
    }

    public function getNeighbours(): array {
        $neighbours = [];
        foreach (self::NEIGHBOURS as $neighbor) { //(a cube's neighbours do not depend on row parity - one table)
            $neighbours[] = $this->add(new CubeCoordinate($neighbor));
        }
        return $neighbours;
    }

    public function moveToDirection(int $direction): CubeCoordinate {
        return $this->add(new CubeCoordinate(self::NEIGHBOURS[$direction]));
    }

    public function add(CubeCoordinate $cube): CubeCoordinate
    {
        return new CubeCoordinate($this->x + $cube->x, $this->y + $cube->y, $this->z + $cube->z);
    }

    public function subtract(CubeCoordinate $cube): CubeCoordinate
    {
        return new CubeCoordinate($this->x - $cube->x, $this->y - $cube->y, $this->z - $cube->z);
    }

    public function scale(int|float $scale): CubeCoordinate
    {
        return new CubeCoordinate($this->x * $scale, $this->x * $scale, $this->x * $scale);
    }

    public function distanceTo(CubeCoordinate $cube): float
    {
        return max(
            abs($this->x - $cube->x),
            abs($this->y - $cube->y),
            abs($this->z - $cube->z)
        );
    }

    public function equals(CubeCoordinate $cube): bool
    {
        return $this->x === $cube->x &&
            $this->y === $cube->y &&
            $this->z === $cube->z;
    }

    public function getFacing(CubeCoordinate $cube): int
    {
        $delta = $cube->subtract($this);

        foreach (self::NEIGHBOURS as $i => $neighbor) {
            if ($delta->equals(new CubeCoordinate($neighbor))){
                return $i;
            }
        }

        throw new Exception('Unable to find facing for cube neighbour');
    }

    public function toOffset(): OffsetCoordinate {
        $q = $this->x + ($this->z + ($this->z & 1)) / 2;
        $r = $this->z;

        return new OffsetCoordinate($q, $r);
    }
}
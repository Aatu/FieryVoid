// Port of client/model/hexagon/Cube.js (published as window.hexagon.Cube).
import { legacyPrototype } from '../../legacyCompat';
import { Offset } from './Offset';

export interface CubeCoord {
    x: number;
    y: number;
    z: number;
}

/** A hex in cube coordinates (x + y + z = 0), kept to PRECISION decimal places. */
export class Cube {
    static PRECISION = 4;

    declare x: number;
    declare y: number;
    declare z: number;
    /** The six neighbour deltas, on the prototype as in the legacy file. */
    declare neighbours: CubeCoord[];

    constructor(x: number | CubeCoord, y?: number, z?: number) {
        if (typeof x === 'object') {
            const cube = x;
            this.x = this._formatNumber(cube.x);
            this.y = this._formatNumber(cube.y);
            this.z = this._formatNumber(cube.z);
        } else {
            this.x = this._formatNumber(x);
            this.y = this._formatNumber(y as number);
            this.z = this._formatNumber(z as number);
        }

        this._validate();
    }

    round(): Cube {
        if (this.x % 1 === 0 && this.y % 1 === 0 && this.z % 1 === 0) {
            return this;
        }

        let rx = Math.round(this.x);
        let ry = Math.round(this.y);
        let rz = Math.round(this.z);

        const xDiff = Math.abs(rx - this.x);
        const yDiff = Math.abs(ry - this.y);
        const zDiff = Math.abs(rz - this.z);

        if (xDiff > yDiff && xDiff > zDiff) {
            rx = -ry - rz;
        } else if (yDiff > zDiff) {
            ry = -rx - rz;
        } else {
            rz = -rx - ry;
        }

        return new Cube(rx, ry, rz);
    }

    _validate(): void {
        if (Math.abs(this.x + this.y + this.z) > 0.001) {
            throw new Error('Invalid Cube coordinates: (' + this.x + ', ' + this.y + ', ' + this.z + ')');
        }
    }

    getNeighbours(): Cube[] {
        const neighbours: Cube[] = [];
        for (const neighbour of this.neighbours) {
            neighbours.push(this.add(neighbour));
        }
        return neighbours;
    }

    moveToDirection(direction: number): Cube {
        return this.add(this.neighbours[direction]!);
    }

    add(cube: CubeCoord): Cube {
        return new Cube(this.x + cube.x, this.y + cube.y, this.z + cube.z);
    }

    subtract(cube: CubeCoord): Cube {
        return new Cube(this.x - cube.x, this.y - cube.y, this.z - cube.z);
    }

    scale(scale: number): Cube {
        return new Cube(this.x * scale, this.y * scale, this.z * scale);
    }

    distanceTo(cube: CubeCoord): number {
        return Math.max(Math.abs(this.x - cube.x), Math.abs(this.y - cube.y), Math.abs(this.z - cube.z));
    }

    equals(cube: CubeCoord): boolean {
        return this.x === cube.x && this.y === cube.y && this.z === cube.z;
    }

    getFacing(neighbour: Cube): number {
        let index = -1;

        const delta = neighbour.subtract(this);

        this.neighbours.some((hex, i) => {
            if (delta.equals(hex)) {
                index = i;
                return true;
            }
            return false;
        });

        return index;
    }

    toOffset(): Offset {
        const q = this.x + (this.z + (this.z & 1)) / 2;
        const r = this.z;

        return new Offset(q, r); //EVEN_R
    }

    toString(): string {
        return '(' + this.x + ',' + this.y + ',' + this.z + ')';
    }

    _formatNumber(number: number): number {
        return parseFloat(number.toFixed(Cube.PRECISION));
    }
}

Cube.prototype.neighbours = [
    { x: 1, y: -1, z: 0 },
    { x: 1, y: 0, z: -1 },
    { x: 0, y: 1, z: -1 },
    { x: -1, y: 1, z: 0 },
    { x: -1, y: 0, z: 1 },
    { x: 0, y: -1, z: 1 }
];

legacyPrototype(Cube, [
    'round', '_validate', 'neighbours', 'getNeighbours', 'moveToDirection', 'add', 'subtract', 'scale',
    'distanceTo', 'equals', 'getFacing', 'toOffset', 'toString', '_formatNumber'
]);

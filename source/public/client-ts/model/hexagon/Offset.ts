// Port of client/model/hexagon/Offset.js (published as window.hexagon.Offset).
import { legacyPrototype } from '../../legacyCompat';
import type { HexCoord } from '../../types/geometry';
import { Cube } from './Cube';

/** A hex in odd-r offset coordinates. */
export class Offset {
    declare q: number;
    declare r: number;
    /**
     * Neighbour deltas per row parity (index `r & 1`), on the prototype as in the legacy file.
     * The ORDER is the meaning of a direction index and matches the server's mathlib::$neighbours.
     */
    declare neighbours: HexCoord[][];

    constructor(q: number | HexCoord, r?: number) {
        if (typeof q === 'object') {
            const offset = q;
            this.q = offset.q;
            this.r = offset.r;
        } else {
            this.q = q;
            this.r = r as number;
        }
    }

    getNeighbours(): Offset[] {
        const neighbours: Offset[] = [];
        for (const neighbour of this.neighbours[this.r & 1]!) {
            neighbours.push(this.add(neighbour));
        }
        return neighbours;
    }

    add(offset: HexCoord): Offset {
        const q = this.q + offset.q;
        const r = this.r + offset.r;

        return new Offset(q, r);
    }

    equals(offset: HexCoord): boolean {
        return this.q === offset.q && this.r === offset.r;
    }

    getNeighbourAtDirection(direction: number): Offset {
        const neighbours = this.getNeighbours();

        return neighbours[direction]!;
    }

    distanceTo(target: Offset): number {
        return this.toCube().distanceTo(target.toCube());
    }

    toCube(): Cube {
        const x = this.q - (this.r + (this.r & 1)) / 2;
        const z = this.r;
        const y = -x - z;

        return new Cube(x, y, z).round();
    }
}

Offset.prototype.neighbours = [
    [{ q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 }, { q: -1, r: 0 }, { q: 0, r: 1 }, { q: 1, r: 1 }],
    [{ q: 1, r: 0 }, { q: 0, r: -1 }, { q: -1, r: -1 }, { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }]
];

legacyPrototype(Offset, ['neighbours', 'getNeighbours', 'add', 'equals', 'getNeighbourAtDirection', 'distanceTo', 'toCube']);

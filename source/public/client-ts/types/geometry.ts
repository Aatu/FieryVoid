/** A position in game (pixel) space. */
export interface Point {
    x: number;
    y: number;
}

/** A hex position in odd-r offset coordinates, as the server sends it. */
export interface HexCoord {
    q: number;
    r: number;
}

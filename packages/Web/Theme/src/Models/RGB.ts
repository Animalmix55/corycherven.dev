import { rgbaToHex } from '../Utilities/Hex';

/**
 * A helpful class to represent a color in RGB format.
 * It can be converted to HEX and RGBA formats.
 */
export class RGB {
    public readonly r: number;

    public readonly g: number;

    public readonly b: number;

    protected _hex?: string;

    protected _rgba?: string;

    constructor(r: number, g: number, b: number) {
        this.r = r;
        this.g = g;
        this.b = b;
    }

    public toHex(): string {
        this._hex ??= rgbaToHex(this.r, this.g, this.b, 1);

        return this._hex;
    }

    public toString(): string {
        this._rgba ??= `rgba(${this.r}, ${this.g}, ${this.b}, 1)`;

        return this._rgba;
    }
}

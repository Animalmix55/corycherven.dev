import { rgbaToHex } from '../Utilities/Hex';
import { RGB } from './RGB';

/**
 * A helpful class to represent a color in RGBA format.
 * It can be converted to HEX and RGBA formats.
 */
export class RGBA extends RGB {
    public readonly a: number;

    constructor(r: number, g: number, b: number, a: number) {
        super(r, g, b);
        this.a = a;
    }

    /**
     * Converts the RGBA color to a string.
     * @returns The RGBA color as a string. (e.g. "rgba(255, 0, 0, 1)")
     */
    public override toString(): string {
        this._rgba ??= `rgba(${this.r}, ${this.g}, ${this.b}, ${this.a})`;
        return this._rgba;
    }

    /**
     * Converts the RGBA color to a HEX color.
     * @returns The HEX color as a string. (e.g. "#ff0000")
     */
    public override toHex(): string {
        this._hex ??= rgbaToHex(this.r, this.g, this.b, this.a);
        return this._hex;
    }
}

/**
 * Converts a single RGBA component to HEX format.
 * @param component the RGBA component (0-255)
 * @returns the HEX representation of the RGBA component
 */
const rgbaComponentToHex = (component: number): string => {
    const hex = component.toString(16);
    return hex.length === 1 ? `0${hex}` : hex;
};

/**
 * Converts RGBA values to HEX format.
 * @param r the red component (0-255)
 * @param g the green component (0-255)
 * @param b the blue component (0-255)
 * @param a the alpha component (0-1)
 * @returns the HEX representation of the RGBA color
 */
export const rgbaToHex = (
    r: number,
    g: number,
    b: number,
    a: number
): string => {
    const alphaHex = Math.round(a * 255);
    return `#${rgbaComponentToHex(r)}${rgbaComponentToHex(g)}${rgbaComponentToHex(b)}${rgbaComponentToHex(alphaHex)}`;
}; // Example usage: rgbaToHex(255, 0, 0, 0.5) => "#ff00007f"

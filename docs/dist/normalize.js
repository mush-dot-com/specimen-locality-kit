export function normalizeSearchKey(text) {
    return text.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}
export function normalizeCountryCode(code) {
    return code.normalize("NFKC").trim().toUpperCase();
}
/**
 * Deterministic locale-independent Unicode code point comparison.
 */
export function compareCodePoint(a, b) {
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
        const ca = a.codePointAt(i);
        const cb = b.codePointAt(j);
        if (ca !== cb) {
            return ca < cb ? -1 : 1;
        }
        i += ca > 0xffff ? 2 : 1;
        j += cb > 0xffff ? 2 : 1;
    }
    if (i < a.length)
        return 1;
    if (j < b.length)
        return -1;
    return 0;
}

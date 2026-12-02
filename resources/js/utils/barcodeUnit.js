/**
 * Memecah hasil scan barcode menjadi kode dasar alat dan nomor unit fisik.
 * Contoh:
 * - "8998866632287-02" -> { raw: "8998866632287-02", baseCode: "8998866632287", unitNo: "02" }
 * - "SMKPKPD1/2026/ALT-009/02" -> { raw: "...", baseCode: "ALT-009", unitNo: "02" }
 * - "8998866632287" -> { raw: "8998866632287", baseCode: "8998866632287", unitNo: null }
 */
export function parseBarcodeUnit(rawCode) {
    const raw = String(rawCode || '').trim();
    if (!raw) return { raw: '', baseCode: '', unitNo: null };

    const dashMatch = raw.match(/^(.+)-(\d{2,3})$/);
    if (dashMatch) {
        return {
            raw,
            baseCode: dashMatch[1].trim(),
            unitNo: dashMatch[2],
        };
    }

    const slashMatch = raw.match(/^(?:.*\/)?([^/]+)\/(\d{2,3})$/);
    if (slashMatch) {
        return {
            raw,
            baseCode: slashMatch[1].trim(),
            unitNo: slashMatch[2],
        };
    }

    return { raw, baseCode: raw, unitNo: null };
}

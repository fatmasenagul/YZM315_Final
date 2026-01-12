/**
 * PerspectiveTransform.ts
 * 
 * OpenCV tarzı perspektif dönüşümü implementasyonu.
 * 
 * İçerik:
 * - getPerspectiveTransform: 4 nokta çiftinden 3x3 homografi matrisi hesaplar
 * - warpPerspective: Görüntüye perspektif dönüşümü uygular
 * - invertPerspectiveTransform: Ters dönüşüm matrisi
 * 
 * Matematiksel Temel:
 * Homografi matrisi H, kaynak noktaları (x,y) hedef noktalara (x',y') dönüştürür:
 * 
 * | x' |   | h11 h12 h13 |   | x |
 * | y' | = | h21 h22 h23 | * | y |
 * | w' |   | h31 h32 h33 |   | 1 |
 * 
 * x' = x'/w', y' = y'/w' (homojen koordinatlar)
 */

// ==========================================
// TYPES
// ==========================================

export interface Point {
    x: number;
    y: number;
}

export interface ImageData {
    data: Uint8ClampedArray;
    width: number;
    height: number;
}

/** 3x3 Homografi matrisi */
export type Matrix3x3 = [
    [number, number, number],
    [number, number, number],
    [number, number, number]
];

/** 8x8 veya 8x9 matris (denklem sistemi için) */
type MatrixNxM = number[][];

// ==========================================
// MAIN FUNCTIONS
// ==========================================

/**
 * getPerspectiveTransform
 * 
 * 4 kaynak ve 4 hedef nokta çiftinden 3x3 homografi matrisi hesaplar.
 * OpenCV'nin getPerspectiveTransform fonksiyonunun karşılığı.
 * 
 * @param srcPoints Kaynak noktalar [topLeft, topRight, bottomRight, bottomLeft]
 * @param dstPoints Hedef noktalar (genellikle dikdörtgen köşeleri)
 * @returns 3x3 Homografi matrisi
 */
export function getPerspectiveTransform(
    srcPoints: Point[],
    dstPoints: Point[]
): Matrix3x3 {
    if (srcPoints.length !== 4 || dstPoints.length !== 4) {
        throw new Error('Tam olarak 4 kaynak ve 4 hedef nokta gerekli');
    }

    // 8x9 matris oluştur (Ax = 0 formu)
    // Her nokta çifti için 2 denklem
    const A: MatrixNxM = [];

    for (let i = 0; i < 4; i++) {
        const sx = srcPoints[i].x;
        const sy = srcPoints[i].y;
        const dx = dstPoints[i].x;
        const dy = dstPoints[i].y;

        // x' = (h11*x + h12*y + h13) / (h31*x + h32*y + h33)
        // y' = (h21*x + h22*y + h23) / (h31*x + h32*y + h33)

        // Yeniden düzenleme:
        // x'*(h31*x + h32*y + h33) = h11*x + h12*y + h13
        // h11*x + h12*y + h13 - x'*h31*x - x'*h32*y - x'*h33 = 0

        A.push([
            sx, sy, 1,  // h11, h12, h13
            0, 0, 0,    // h21, h22, h23 (x denklemi için 0)
            -dx * sx, -dx * sy, -dx  // -x'*h31, -x'*h32, -x'*h33
        ]);

        A.push([
            0, 0, 0,    // h11, h12, h13 (y denklemi için 0)
            sx, sy, 1,  // h21, h22, h23
            -dy * sx, -dy * sy, -dy  // -y'*h31, -y'*h32, -y'*h33
        ]);
    }

    // 8x8 sistemi çöz (h33 = 1 varsayarak)
    // Son sütunu sağ tarafa taşı
    const A8x8: MatrixNxM = A.map(row => row.slice(0, 8));
    const b: number[] = A.map(row => -row[8]);

    // Gauss eliminasyonu ile çöz
    const h = solveLinearSystem(A8x8, b);

    // 3x3 matrise dönüştür (h33 = 1)
    return [
        [h[0], h[1], h[2]],
        [h[3], h[4], h[5]],
        [h[6], h[7], 1]
    ];
}

/**
 * warpPerspective
 * 
 * Görüntüye perspektif dönüşümü uygular.
 * OpenCV'nin warpPerspective fonksiyonunun karşılığı.
 * 
 * @param srcImage Kaynak görüntü (ImageData)
 * @param H Homografi matrisi
 * @param dstWidth Hedef genişlik
 * @param dstHeight Hedef yükseklik
 * @param interpolation Interpolasyon yöntemi ('nearest' | 'bilinear')
 * @returns Dönüştürülmüş görüntü
 */
export function warpPerspective(
    srcImage: ImageData,
    H: Matrix3x3,
    dstWidth: number,
    dstHeight: number,
    interpolation: 'nearest' | 'bilinear' = 'bilinear'
): ImageData {
    const { data: srcData, width: srcWidth, height: srcHeight } = srcImage;
    const dstData = new Uint8ClampedArray(dstWidth * dstHeight * 4);

    // Ters dönüşüm matrisi (hedef → kaynak)
    const Hinv = invertMatrix3x3(H);

    for (let dy = 0; dy < dstHeight; dy++) {
        for (let dx = 0; dx < dstWidth; dx++) {
            // Hedef pikselin kaynak koordinatlarını bul
            const srcCoord = applyHomography(Hinv, dx, dy);
            const sx = srcCoord.x;
            const sy = srcCoord.y;

            // Kaynak görüntü sınırları içinde mi?
            if (sx < 0 || sx >= srcWidth - 1 || sy < 0 || sy >= srcHeight - 1) {
                // Sınır dışı - beyaz piksel
                const dstIdx = (dy * dstWidth + dx) * 4;
                dstData[dstIdx] = 255;
                dstData[dstIdx + 1] = 255;
                dstData[dstIdx + 2] = 255;
                dstData[dstIdx + 3] = 255;
                continue;
            }

            // Piksel değerini al
            const dstIdx = (dy * dstWidth + dx) * 4;

            if (interpolation === 'nearest') {
                // En yakın komşu interpolasyonu
                const srcIdx = (Math.round(sy) * srcWidth + Math.round(sx)) * 4;
                dstData[dstIdx] = srcData[srcIdx];
                dstData[dstIdx + 1] = srcData[srcIdx + 1];
                dstData[dstIdx + 2] = srcData[srcIdx + 2];
                dstData[dstIdx + 3] = srcData[srcIdx + 3];
            } else {
                // Bilinear interpolasyon
                const rgba = bilinearInterpolate(srcData, srcWidth, srcHeight, sx, sy);
                dstData[dstIdx] = rgba[0];
                dstData[dstIdx + 1] = rgba[1];
                dstData[dstIdx + 2] = rgba[2];
                dstData[dstIdx + 3] = rgba[3];
            }
        }
    }

    return { data: dstData, width: dstWidth, height: dstHeight };
}

/**
 * warpPerspectiveGrayscale
 * 
 * Gri tonlamalı görüntü için perspektif dönüşümü (daha hızlı).
 * OMR işleme için optimize edilmiş.
 * 
 * @param srcImage Kaynak görüntü (2D array)
 * @param H Homografi matrisi
 * @param dstWidth Hedef genişlik
 * @param dstHeight Hedef yükseklik
 * @returns Dönüştürülmüş gri tonlamalı görüntü
 */
export function warpPerspectiveGrayscale(
    srcImage: number[][],
    H: Matrix3x3,
    dstWidth: number,
    dstHeight: number
): number[][] {
    const srcHeight = srcImage.length;
    const srcWidth = srcImage[0]?.length || 0;
    const result: number[][] = [];

    // Ters dönüşüm matrisi
    const Hinv = invertMatrix3x3(H);

    for (let dy = 0; dy < dstHeight; dy++) {
        result[dy] = [];
        for (let dx = 0; dx < dstWidth; dx++) {
            // Hedef → kaynak koordinat dönüşümü
            const srcCoord = applyHomography(Hinv, dx, dy);
            const sx = srcCoord.x;
            const sy = srcCoord.y;

            // Sınır kontrolü
            if (sx < 0 || sx >= srcWidth - 1 || sy < 0 || sy >= srcHeight - 1) {
                result[dy][dx] = 255; // Beyaz
                continue;
            }

            // Bilinear interpolasyon
            result[dy][dx] = bilinearInterpolateGray(srcImage, sx, sy);
        }
    }

    return result;
}

/**
 * fourPointTransform
 * 
 * Yardımcı fonksiyon: 4 köşe noktasına göre görüntüyü düzleştirir.
 * Hedef boyutları otomatik hesaplar.
 * 
 * @param srcImage Kaynak görüntü
 * @param corners 4 köşe noktası [TL, TR, BR, BL]
 * @param padding Kenar boşluğu (piksel)
 * @returns Düzleştirilmiş görüntü
 */
export function fourPointTransform(
    srcImage: ImageData,
    corners: Point[],
    padding: number = 0
): ImageData {
    if (corners.length !== 4) {
        throw new Error('Tam olarak 4 köşe noktası gerekli');
    }

    const [tl, tr, br, bl] = corners;

    // Hedef boyutları hesapla
    const widthTop = distance(tl, tr);
    const widthBottom = distance(bl, br);
    const maxWidth = Math.max(widthTop, widthBottom);

    const heightLeft = distance(tl, bl);
    const heightRight = distance(tr, br);
    const maxHeight = Math.max(heightLeft, heightRight);

    const dstWidth = Math.round(maxWidth) + padding * 2;
    const dstHeight = Math.round(maxHeight) + padding * 2;

    // Hedef noktalar (dikdörtgen)
    const dstPoints: Point[] = [
        { x: padding, y: padding },                         // TL
        { x: dstWidth - 1 - padding, y: padding },          // TR
        { x: dstWidth - 1 - padding, y: dstHeight - 1 - padding }, // BR
        { x: padding, y: dstHeight - 1 - padding }          // BL
    ];

    // Perspektif dönüşümü
    const H = getPerspectiveTransform(corners, dstPoints);
    return warpPerspective(srcImage, H, dstWidth, dstHeight, 'bilinear');
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

/**
 * Homografi matrisini bir noktaya uygula
 */
function applyHomography(H: Matrix3x3, x: number, y: number): Point {
    const w = H[2][0] * x + H[2][1] * y + H[2][2];

    // Sıfıra bölme koruması
    if (Math.abs(w) < 1e-10) {
        return { x: 0, y: 0 };
    }

    return {
        x: (H[0][0] * x + H[0][1] * y + H[0][2]) / w,
        y: (H[1][0] * x + H[1][1] * y + H[1][2]) / w
    };
}

/**
 * 3x3 matrisin tersini al
 */
function invertMatrix3x3(M: Matrix3x3): Matrix3x3 {
    const [[a, b, c], [d, e, f], [g, h, i]] = M;

    // Determinant
    const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);

    if (Math.abs(det) < 1e-10) {
        throw new Error('Matris terslenemez (determinant ≈ 0)');
    }

    const invDet = 1 / det;

    // Adjugate matris / determinant
    return [
        [
            (e * i - f * h) * invDet,
            (c * h - b * i) * invDet,
            (b * f - c * e) * invDet
        ],
        [
            (f * g - d * i) * invDet,
            (a * i - c * g) * invDet,
            (c * d - a * f) * invDet
        ],
        [
            (d * h - e * g) * invDet,
            (b * g - a * h) * invDet,
            (a * e - b * d) * invDet
        ]
    ];
}

/**
 * Gauss eliminasyonu ile lineer denklem sistemi çöz
 * Ax = b
 */
function solveLinearSystem(A: MatrixNxM, b: number[]): number[] {
    const n = A.length;

    // Augmented matrix oluştur [A|b]
    const aug: MatrixNxM = A.map((row, i) => [...row, b[i]]);

    // Forward elimination (kısmi pivoting ile)
    for (let col = 0; col < n; col++) {
        // Pivot bul
        let maxRow = col;
        for (let row = col + 1; row < n; row++) {
            if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) {
                maxRow = row;
            }
        }

        // Satır değiştir
        [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];

        // Sıfır pivot kontrolü
        if (Math.abs(aug[col][col]) < 1e-10) {
            throw new Error('Sistem çözülemez (singular matrix)');
        }

        // Eliminasyon
        for (let row = col + 1; row < n; row++) {
            const factor = aug[row][col] / aug[col][col];
            for (let j = col; j <= n; j++) {
                aug[row][j] -= factor * aug[col][j];
            }
        }
    }

    // Back substitution
    const x: number[] = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let sum = aug[i][n];
        for (let j = i + 1; j < n; j++) {
            sum -= aug[i][j] * x[j];
        }
        x[i] = sum / aug[i][i];
    }

    return x;
}

/**
 * Bilinear interpolasyon (RGBA)
 */
function bilinearInterpolate(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    x: number,
    y: number
): [number, number, number, number] {
    const x1 = Math.floor(x);
    const x2 = Math.min(x1 + 1, width - 1);
    const y1 = Math.floor(y);
    const y2 = Math.min(y1 + 1, height - 1);

    const dx = x - x1;
    const dy = y - y1;

    const result: [number, number, number, number] = [0, 0, 0, 0];

    for (let c = 0; c < 4; c++) {
        const v11 = data[(y1 * width + x1) * 4 + c];
        const v12 = data[(y1 * width + x2) * 4 + c];
        const v21 = data[(y2 * width + x1) * 4 + c];
        const v22 = data[(y2 * width + x2) * 4 + c];

        const top = v11 * (1 - dx) + v12 * dx;
        const bottom = v21 * (1 - dx) + v22 * dx;
        result[c] = Math.round(top * (1 - dy) + bottom * dy);
    }

    return result;
}

/**
 * Bilinear interpolasyon (Grayscale)
 */
function bilinearInterpolateGray(
    data: number[][],
    x: number,
    y: number
): number {
    const height = data.length;
    const width = data[0]?.length || 0;

    const x1 = Math.floor(x);
    const x2 = Math.min(x1 + 1, width - 1);
    const y1 = Math.floor(y);
    const y2 = Math.min(y1 + 1, height - 1);

    const dx = x - x1;
    const dy = y - y1;

    const v11 = data[y1][x1];
    const v12 = data[y1][x2];
    const v21 = data[y2][x1];
    const v22 = data[y2][x2];

    const top = v11 * (1 - dx) + v12 * dx;
    const bottom = v21 * (1 - dx) + v22 * dx;

    return Math.round(top * (1 - dy) + bottom * dy);
}

/**
 * İki nokta arası mesafe
 */
function distance(p1: Point, p2: Point): number {
    return Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
}

// ==========================================
// EXPORTS
// ==========================================

export const perspectiveTransform = {
    getPerspectiveTransform,
    warpPerspective,
    warpPerspectiveGrayscale,
    fourPointTransform,
    applyHomography,
    invertMatrix: invertMatrix3x3,
};

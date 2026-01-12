/**
 * DocumentDetector.ts
 * 
 * Belge/Form algılama algoritması.
 * 
 * İşlem Adımları:
 * 1. Grayscale - Gri tonlamaya çevirme
 * 2. Gaussian Blur - Gürültü azaltma
 * 3. Canny Edge Detection - Kenar tespiti
 * 4. Contour Detection - Kontur bulma
 * 5. Largest Quadrilateral - En büyük dörtgen seçimi
 * 6. Corner Ordering - Köşeleri sıralama
 */

// ==========================================
// TYPES
// ==========================================

export interface Point {
    x: number;
    y: number;
}

export interface DetectedDocument {
    found: boolean;
    corners: Point[] | null; // [topLeft, topRight, bottomRight, bottomLeft]
    confidence: number;
    contourArea: number;
    imageSize: { width: number; height: number };
}

export interface ImageMatrix {
    data: number[][];
    width: number;
    height: number;
}

export interface DetectionConfig {
    /** Gaussian blur kernel boyutu (tek sayı olmalı) */
    blurKernelSize: number;
    /** Canny alt eşik */
    cannyLowThreshold: number;
    /** Canny üst eşik */
    cannyHighThreshold: number;
    /** Minimum alan oranı (görüntünün yüzdesi) */
    minAreaRatio: number;
    /** Maksimum alan oranı */
    maxAreaRatio: number;
    /** Kontur basitleştirme epsilon faktörü */
    epsilonFactor: number;
    /** İşleme genişliği (Performans için downsample) */
    processingWidth: number;
}

const DEFAULT_CONFIG: DetectionConfig = {
    blurKernelSize: 5,
    cannyLowThreshold: 50,
    cannyHighThreshold: 150,
    minAreaRatio: 0.1,
    maxAreaRatio: 0.95,
    epsilonFactor: 0.02,
    processingWidth: 300,
};

// ==========================================
// DOCUMENT DETECTOR CLASS
// ==========================================

export class DocumentDetector {
    private config: DetectionConfig;

    constructor(config: Partial<DetectionConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }

    /**
     * Ana algılama fonksiyonu
     * ImageData formatında görüntü alır ve belge köşelerini döndürür
     */
    detect(imageData: ImageData): DetectedDocument {
        const { width, height, data } = imageData;
        const { processingWidth } = this.config;

        let processData = data;
        let processWidth = width;
        let processHeight = height;
        let scale = 1;

        // Downsample
        if (width > processingWidth) {
            scale = width / processingWidth;
            const res = this.downsample(data, width, height, processingWidth);
            processData = res.data;
            processWidth = res.width;
            processHeight = res.height;
        }

        // 1. Grayscale'e çevir
        const grayscale = this.convertToGrayscale(processData, processWidth, processHeight);

        // 2. Gaussian Blur uygula
        const blurred = this.applyGaussianBlur(grayscale);

        // 3. Canny Edge Detection
        const edges = this.cannyEdgeDetection(blurred);

        // 4. Konturları bul
        const contours = this.findContours(edges);

        // 5. En büyük dörtgeni bul
        const result = this.findLargestQuadrilateral(contours, processWidth, processHeight);

        // Sonuçları orijinal boyuta ölçekle
        if (result.corners && scale !== 1) {
            result.corners = result.corners.map(p => ({
                x: p.x * scale,
                y: p.y * scale
            }));
        }

        return {
            ...result,
            imageSize: { width, height },
        };
    }

    /**
     * Görüntü küçültme (Nearest Neighbor - Hız için)
     */
    private downsample(
        data: Uint8ClampedArray,
        width: number,
        height: number,
        targetWidth: number
    ): { data: Uint8ClampedArray; width: number; height: number } {
        const scale = targetWidth / width;
        const targetHeight = Math.round(height * scale);
        const newData = new Uint8ClampedArray(targetWidth * targetHeight * 4);

        for (let y = 0; y < targetHeight; y++) {
            for (let x = 0; x < targetWidth; x++) {
                const srcX = Math.floor(x / scale);
                const srcY = Math.floor(y / scale);
                const srcIdx = (srcY * width + srcX) * 4;
                const destIdx = (y * targetWidth + x) * 4;

                newData[destIdx] = data[srcIdx];       // R
                newData[destIdx + 1] = data[srcIdx + 1]; // G
                newData[destIdx + 2] = data[srcIdx + 2]; // B
                newData[destIdx + 3] = data[srcIdx + 3]; // A
            }
        }

        return {
            width: targetWidth,
            height: targetHeight,
            // @ts-ignore: ArrayBuffer mismatch in types
            data: newData
        };
    }

    // ==========================================
    // STEP 1: GRAYSCALE CONVERSION
    // ==========================================

    /**
     * RGB görüntüyü gri tonlamaya çevir
     * Luminosity formula: 0.299*R + 0.587*G + 0.114*B
     */
    private convertToGrayscale(
        data: Uint8ClampedArray,
        width: number,
        height: number
    ): ImageMatrix {
        const result: number[][] = [];

        for (let y = 0; y < height; y++) {
            result[y] = [];
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * 4;
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];

                // Luminosity method
                const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
                result[y][x] = gray;
            }
        }

        return { data: result, width, height };
    }

    // ==========================================
    // STEP 2: GAUSSIAN BLUR
    // ==========================================

    /**
     * Gaussian Blur uygula (5x5 kernel)
     * Gürültüyü azaltır ve kenar tespitini iyileştirir
     */
    private applyGaussianBlur(image: ImageMatrix): ImageMatrix {
        const kernel = this.createGaussianKernel(this.config.blurKernelSize);
        return this.convolve(image, kernel);
    }

    /**
     * Gaussian kernel oluştur
     */
    private createGaussianKernel(size: number): number[][] {
        const sigma = size / 6;
        const kernel: number[][] = [];
        const center = Math.floor(size / 2);
        let sum = 0;

        for (let y = 0; y < size; y++) {
            kernel[y] = [];
            for (let x = 0; x < size; x++) {
                const dx = x - center;
                const dy = y - center;
                const value = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
                kernel[y][x] = value;
                sum += value;
            }
        }

        // Normalize
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                kernel[y][x] /= sum;
            }
        }

        return kernel;
    }

    /**
     * Konvolüsyon işlemi
     */
    private convolve(image: ImageMatrix, kernel: number[][]): ImageMatrix {
        const { data, width, height } = image;
        const kSize = Math.floor(kernel.length / 2);
        const result: number[][] = [];

        for (let y = 0; y < height; y++) {
            result[y] = [];
            for (let x = 0; x < width; x++) {
                let sum = 0;

                for (let ky = -kSize; ky <= kSize; ky++) {
                    for (let kx = -kSize; kx <= kSize; kx++) {
                        const py = Math.min(Math.max(y + ky, 0), height - 1);
                        const px = Math.min(Math.max(x + kx, 0), width - 1);
                        sum += data[py][px] * kernel[ky + kSize][kx + kSize];
                    }
                }

                result[y][x] = Math.round(sum);
            }
        }

        return { data: result, width, height };
    }

    // ==========================================
    // STEP 3: CANNY EDGE DETECTION
    // ==========================================

    /**
     * Canny kenar tespiti algoritması
     * 1. Gradyan hesaplama (Sobel)
     * 2. Non-maximum suppression
     * 3. Double threshold
     * 4. Edge tracking by hysteresis
     */
    private cannyEdgeDetection(image: ImageMatrix): ImageMatrix {
        const { width, height } = image;

        // 1. Sobel gradyan hesaplama
        const { magnitude, direction } = this.computeGradients(image);

        // 2. Non-maximum suppression
        const suppressed = this.nonMaxSuppression(magnitude, direction, width, height);

        // 3. Double threshold
        const thresholded = this.doubleThreshold(suppressed, width, height);

        // 4. Edge tracking by hysteresis
        const edges = this.hysteresisTracking(thresholded, width, height);

        return { data: edges, width, height };
    }

    /**
     * Sobel operatörü ile gradyan hesapla
     */
    private computeGradients(image: ImageMatrix): {
        magnitude: number[][];
        direction: number[][];
    } {
        const { data, width, height } = image;

        // Sobel kernels
        const sobelX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
        const sobelY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];

        const magnitude: number[][] = [];
        const direction: number[][] = [];

        for (let y = 0; y < height; y++) {
            magnitude[y] = [];
            direction[y] = [];

            for (let x = 0; x < width; x++) {
                let gx = 0;
                let gy = 0;

                for (let ky = -1; ky <= 1; ky++) {
                    for (let kx = -1; kx <= 1; kx++) {
                        const py = Math.min(Math.max(y + ky, 0), height - 1);
                        const px = Math.min(Math.max(x + kx, 0), width - 1);
                        const pixel = data[py][px];

                        gx += pixel * sobelX[ky + 1][kx + 1];
                        gy += pixel * sobelY[ky + 1][kx + 1];
                    }
                }

                magnitude[y][x] = Math.sqrt(gx * gx + gy * gy);
                direction[y][x] = Math.atan2(gy, gx);
            }
        }

        return { magnitude, direction };
    }

    /**
     * Non-maximum suppression
     * Kenar kalınlığını 1 piksele indirir
     */
    private nonMaxSuppression(
        magnitude: number[][],
        direction: number[][],
        width: number,
        height: number
    ): number[][] {
        const result: number[][] = [];

        for (let y = 0; y < height; y++) {
            result[y] = [];
            for (let x = 0; x < width; x++) {
                if (y === 0 || y === height - 1 || x === 0 || x === width - 1) {
                    result[y][x] = 0;
                    continue;
                }

                const angle = direction[y][x] * (180 / Math.PI);
                const normalizedAngle = angle < 0 ? angle + 180 : angle;

                let neighbor1 = 0;
                let neighbor2 = 0;

                // 0° veya 180° (horizontal)
                if ((normalizedAngle >= 0 && normalizedAngle < 22.5) ||
                    (normalizedAngle >= 157.5 && normalizedAngle <= 180)) {
                    neighbor1 = magnitude[y][x - 1];
                    neighbor2 = magnitude[y][x + 1];
                }
                // 45°
                else if (normalizedAngle >= 22.5 && normalizedAngle < 67.5) {
                    neighbor1 = magnitude[y - 1][x + 1];
                    neighbor2 = magnitude[y + 1][x - 1];
                }
                // 90° (vertical)
                else if (normalizedAngle >= 67.5 && normalizedAngle < 112.5) {
                    neighbor1 = magnitude[y - 1][x];
                    neighbor2 = magnitude[y + 1][x];
                }
                // 135°
                else {
                    neighbor1 = magnitude[y - 1][x - 1];
                    neighbor2 = magnitude[y + 1][x + 1];
                }

                // Maksimum değilse bastır
                if (magnitude[y][x] >= neighbor1 && magnitude[y][x] >= neighbor2) {
                    result[y][x] = magnitude[y][x];
                } else {
                    result[y][x] = 0;
                }
            }
        }

        return result;
    }

    /**
     * Double threshold
     * Strong, weak ve non-edge olarak sınıflandır
     */
    private doubleThreshold(
        image: number[][],
        width: number,
        height: number
    ): number[][] {
        const { cannyLowThreshold, cannyHighThreshold } = this.config;
        const result: number[][] = [];
        const STRONG = 255;
        const WEAK = 50;

        for (let y = 0; y < height; y++) {
            result[y] = [];
            for (let x = 0; x < width; x++) {
                const pixel = image[y][x];

                if (pixel >= cannyHighThreshold) {
                    result[y][x] = STRONG;
                } else if (pixel >= cannyLowThreshold) {
                    result[y][x] = WEAK;
                } else {
                    result[y][x] = 0;
                }
            }
        }

        return result;
    }

    /**
     * Hysteresis edge tracking
     * Weak kenarları strong kenarlara bağlıysa koru
     */
    private hysteresisTracking(
        image: number[][],
        width: number,
        height: number
    ): number[][] {
        const STRONG = 255;
        const WEAK = 50;
        const result = image.map(row => [...row]);

        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                if (result[y][x] === WEAK) {
                    // 8 komşuyu kontrol et
                    const hasStrongNeighbor =
                        result[y - 1][x - 1] === STRONG ||
                        result[y - 1][x] === STRONG ||
                        result[y - 1][x + 1] === STRONG ||
                        result[y][x - 1] === STRONG ||
                        result[y][x + 1] === STRONG ||
                        result[y + 1][x - 1] === STRONG ||
                        result[y + 1][x] === STRONG ||
                        result[y + 1][x + 1] === STRONG;

                    result[y][x] = hasStrongNeighbor ? STRONG : 0;
                }
            }
        }

        return result;
    }

    // ==========================================
    // STEP 4: CONTOUR DETECTION
    // ==========================================

    /**
     * Konturları bul (Suzuki-Abe benzeri basit yaklaşım)
     */
    private findContours(edges: ImageMatrix): Point[][] {
        const { data, width, height } = edges;
        const visited: boolean[][] = Array(height)
            .fill(null)
            .map(() => Array(width).fill(false));
        const contours: Point[][] = [];

        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                if (data[y][x] === 255 && !visited[y][x]) {
                    const contour = this.traceContour(data, visited, x, y, width, height);
                    if (contour.length > 20) {
                        contours.push(contour);
                    }
                }
            }
        }

        return contours;
    }

    /**
     * Tek bir konturu izle
     */
    private traceContour(
        edges: number[][],
        visited: boolean[][],
        startX: number,
        startY: number,
        width: number,
        height: number
    ): Point[] {
        const contour: Point[] = [];
        const stack: Point[] = [{ x: startX, y: startY }];

        // 8-connected neighbors
        const dx = [-1, 0, 1, -1, 1, -1, 0, 1];
        const dy = [-1, -1, -1, 0, 0, 1, 1, 1];

        while (stack.length > 0 && contour.length < 5000) {
            const point = stack.pop()!;
            const { x, y } = point;

            if (x < 0 || x >= width || y < 0 || y >= height) continue;
            if (visited[y][x] || edges[y][x] !== 255) continue;

            visited[y][x] = true;
            contour.push({ x, y });

            // Komşuları ekle
            for (let i = 0; i < 8; i++) {
                stack.push({ x: x + dx[i], y: y + dy[i] });
            }
        }

        return contour;
    }

    // ==========================================
    // STEP 5: FIND LARGEST QUADRILATERAL
    // ==========================================

    /**
     * En büyük dörtgeni bul
     */
    private findLargestQuadrilateral(
        contours: Point[][],
        imageWidth: number,
        imageHeight: number
    ): { found: boolean; corners: Point[] | null; confidence: number; contourArea: number } {
        const imageArea = imageWidth * imageHeight;
        let bestQuad: Point[] | null = null;
        let maxArea = 0;
        let confidence = 0;

        for (const contour of contours) {
            // Konturu basitleştir (Douglas-Peucker)
            const epsilon = this.config.epsilonFactor * this.calculatePerimeter(contour);
            const simplified = this.douglasPeucker(contour, epsilon);

            // 4 noktalı bir dörtgen mi?
            if (simplified.length === 4) {
                const area = this.calculatePolygonArea(simplified);
                const areaRatio = area / imageArea;

                // Alan sınırları içinde mi?
                if (areaRatio >= this.config.minAreaRatio &&
                    areaRatio <= this.config.maxAreaRatio) {

                    // Dörtgen mi kontrol et (açılar makul mi?)
                    if (this.isValidQuadrilateral(simplified) && area > maxArea) {
                        maxArea = area;
                        bestQuad = this.orderCorners(simplified);
                        confidence = Math.min(areaRatio * 2, 1); // 0.5'te %100 güven
                    }
                }
            }
        }

        return {
            found: bestQuad !== null,
            corners: bestQuad,
            confidence,
            contourArea: maxArea,
        };
    }

    /**
     * Douglas-Peucker kontur basitleştirme
     */
    private douglasPeucker(points: Point[], epsilon: number): Point[] {
        if (points.length <= 2) return points;

        // En uzak noktayı bul
        let maxDist = 0;
        let index = 0;
        const end = points.length - 1;

        for (let i = 1; i < end; i++) {
            const dist = this.perpendicularDistance(points[i], points[0], points[end]);
            if (dist > maxDist) {
                maxDist = dist;
                index = i;
            }
        }

        // Epsilon'dan büyükse böl
        if (maxDist > epsilon) {
            const left = this.douglasPeucker(points.slice(0, index + 1), epsilon);
            const right = this.douglasPeucker(points.slice(index), epsilon);
            return [...left.slice(0, -1), ...right];
        }

        return [points[0], points[end]];
    }

    /**
     * Nokta-doğru dik mesafesi
     */
    private perpendicularDistance(point: Point, lineStart: Point, lineEnd: Point): number {
        const dx = lineEnd.x - lineStart.x;
        const dy = lineEnd.y - lineStart.y;
        const length = Math.sqrt(dx * dx + dy * dy);

        if (length === 0) {
            return Math.sqrt(
                (point.x - lineStart.x) ** 2 + (point.y - lineStart.y) ** 2
            );
        }

        return Math.abs(
            dy * point.x - dx * point.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x
        ) / length;
    }

    /**
     * Çevre hesapla
     */
    private calculatePerimeter(points: Point[]): number {
        let perimeter = 0;
        for (let i = 0; i < points.length; i++) {
            const next = (i + 1) % points.length;
            const dx = points[next].x - points[i].x;
            const dy = points[next].y - points[i].y;
            perimeter += Math.sqrt(dx * dx + dy * dy);
        }
        return perimeter;
    }

    /**
     * Polygon alanı (Shoelace formula)
     */
    private calculatePolygonArea(points: Point[]): number {
        let area = 0;
        const n = points.length;
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            area += points[i].x * points[j].y;
            area -= points[j].x * points[i].y;
        }
        return Math.abs(area / 2);
    }

    /**
     * Geçerli dörtgen mi kontrol et
     */
    private isValidQuadrilateral(corners: Point[]): boolean {
        if (corners.length !== 4) return false;

        // Tüm açıların 45°-135° arasında olduğunu kontrol et
        for (let i = 0; i < 4; i++) {
            const p1 = corners[i];
            const p2 = corners[(i + 1) % 4];
            const p3 = corners[(i + 2) % 4];

            const angle = this.calculateAngle(p1, p2, p3);
            if (angle < 45 || angle > 135) {
                return false;
            }
        }

        // Convex mi kontrol et
        return this.isConvex(corners);
    }

    /**
     * Üç nokta arasındaki açıyı hesapla
     */
    private calculateAngle(p1: Point, p2: Point, p3: Point): number {
        const v1 = { x: p1.x - p2.x, y: p1.y - p2.y };
        const v2 = { x: p3.x - p2.x, y: p3.y - p2.y };

        const dot = v1.x * v2.x + v1.y * v2.y;
        const mag1 = Math.sqrt(v1.x ** 2 + v1.y ** 2);
        const mag2 = Math.sqrt(v2.x ** 2 + v2.y ** 2);

        const cosAngle = dot / (mag1 * mag2);
        return Math.acos(Math.max(-1, Math.min(1, cosAngle))) * (180 / Math.PI);
    }

    /**
     * Convex polygon kontrolü
     */
    private isConvex(points: Point[]): boolean {
        const n = points.length;
        let sign = 0;

        for (let i = 0; i < n; i++) {
            const p1 = points[i];
            const p2 = points[(i + 1) % n];
            const p3 = points[(i + 2) % n];

            const cross = (p2.x - p1.x) * (p3.y - p2.y) - (p2.y - p1.y) * (p3.x - p2.x);

            if (cross !== 0) {
                if (sign === 0) {
                    sign = cross > 0 ? 1 : -1;
                } else if ((cross > 0 ? 1 : -1) !== sign) {
                    return false;
                }
            }
        }

        return true;
    }

    /**
     * Köşeleri sırala: [topLeft, topRight, bottomRight, bottomLeft]
     */
    private orderCorners(corners: Point[]): Point[] {
        // Merkezi bul
        const center = {
            x: corners.reduce((sum, p) => sum + p.x, 0) / 4,
            y: corners.reduce((sum, p) => sum + p.y, 0) / 4,
        };

        // Açıya göre sırala
        const sorted = corners.map(p => ({
            point: p,
            angle: Math.atan2(p.y - center.y, p.x - center.x),
        })).sort((a, b) => a.angle - b.angle);

        // Sol-üst'ten başlayarak sırala
        const points = sorted.map(s => s.point);

        // Y'ye göre yukarıdaki ikisini bul
        const topTwo = [...points].sort((a, b) => a.y - b.y).slice(0, 2);
        const bottomTwo = [...points].sort((a, b) => a.y - b.y).slice(2, 4);

        // X'e göre sırala
        topTwo.sort((a, b) => a.x - b.x);
        bottomTwo.sort((a, b) => a.x - b.x);

        return [topTwo[0], topTwo[1], bottomTwo[1], bottomTwo[0]];
    }
}

// Singleton export
export const documentDetector = new DocumentDetector();

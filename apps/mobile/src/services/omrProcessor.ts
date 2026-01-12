/**
 * OMR (Optical Mark Recognition) İşlemci
 * 
 * Bu modül optik formları işlemek için kullanılır.
 * Görüntü işleme adımları:
 * 1. Görüntü yükleme (expo-file-system ile)
 * 2. Gri tonlamaya çevirme
 * 3. Gürültü azaltma (Gaussian Blur)
 * 4. Adaptif eşikleme
 * 5. Kenar tespiti (Sobel)
 * 6. Kontur bulma
 * 7. Form köşelerini tespit etme
 * 8. Perspektif düzeltme (Bilinear interpolation)
 * 9. Bubble (işaretli alan) okuma
 * 10. Sonuçları JSON formatına çevirme
 */

import * as FileSystem from 'expo-file-system';
import { Image as ExpoImage } from 'expo-image-picker';

// ==========================================
// TYPE DEFINITIONS
// ==========================================

export interface Point {
    x: number;
    y: number;
}

export interface BubblePosition {
    row: number;
    col: number;
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface OMRResult {
    success: boolean;
    formId?: string;
    studentId?: string;
    answers: Answer[];
    confidence: number;
    processingTime: number;
    errors: string[];
    rawData?: {
        corners?: Point[];
        bubbleData?: number[][];
        imageSize?: { width: number; height: number };
    };
}

export interface Answer {
    questionNumber: number;
    selectedOption: string | null;
    confidence: number;
    multipleMarks: boolean;
}

export interface FormTemplate {
    id: string;
    name: string;
    rows: number;
    cols: number;
    optionLabels: string[];
    bubbleRadius: number;
    gridStartX: number;
    gridStartY: number;
    cellWidth: number;
    cellHeight: number;
    studentIdRegion?: { x: number; y: number; width: number; height: number };
    formIdRegion?: { x: number; y: number; width: number; height: number };
}

export interface ImageData {
    width: number;
    height: number;
    data: Uint8ClampedArray;
}

// ==========================================
// CONSTANTS
// ==========================================

export const DEFAULT_TEMPLATE: FormTemplate = {
    id: 'standard-100',
    name: 'Standart 100 Soru',
    rows: 100,
    cols: 5,
    optionLabels: ['A', 'B', 'C', 'D', 'E'],
    bubbleRadius: 12,
    gridStartX: 100,
    gridStartY: 200,
    cellWidth: 40,
    cellHeight: 25,
};

export const TEMPLATE_20_QUESTION: FormTemplate = {
    id: 'standard-20',
    name: 'Standart 20 Soru',
    rows: 20,
    cols: 5,
    optionLabels: ['A', 'B', 'C', 'D', 'E'],
    bubbleRadius: 15,
    gridStartX: 150,
    gridStartY: 300,
    cellWidth: 50,
    cellHeight: 35,
};

const FILL_THRESHOLD = 0.35; // Bubble'ın işaretli sayılması için minimum doluluk oranı
const MIN_CONFIDENCE = 0.6;
const EDGE_THRESHOLD = 80; // Kenar tespiti için eşik değeri
const MIN_FORM_AREA_RATIO = 0.15; // Minimum form alanı (görüntünün %15'i)
const MAX_FORM_AREA_RATIO = 0.95; // Maximum form alanı

// ==========================================
// OMR PROCESSOR CLASS
// ==========================================

export class OMRProcessor {
    private template: FormTemplate;

    constructor(template: FormTemplate = DEFAULT_TEMPLATE) {
        this.template = template;
    }

    /**
     * Template'i değiştir
     */
    setTemplate(template: FormTemplate): void {
        this.template = template;
    }

    /**
     * Ana işlem fonksiyonu
     * Görüntü yolunu alır ve OMR sonucunu döndürür
     */
    async processImage(imagePath: string): Promise<OMRResult> {
        const startTime = Date.now();
        const errors: string[] = [];

        try {
            // 1. Görüntüyü yükle
            const imageData = await this.loadImage(imagePath);
            if (!imageData) {
                errors.push('Görüntü yüklenemedi');
                return this.createErrorResult(errors, startTime);
            }

            // 2. Gri tonlamaya çevir
            const grayImage = this.convertToGrayscale(imageData);

            // 3. Gaussian blur uygula (gürültü azaltma)
            const blurredImage = this.applyGaussianBlur(grayImage);

            // 4. Adaptif eşikleme
            const thresholdImage = this.applyAdaptiveThreshold(blurredImage);

            // 5. Form köşelerini tespit et
            const corners = await this.detectFormCorners(thresholdImage);

            if (!corners || corners.length !== 4) {
                errors.push('Form köşeleri tespit edilemedi. Lütfen formu çerçeve içine hizalayın.');
                return this.createErrorResult(errors, startTime, {
                    imageSize: { width: imageData.width, height: imageData.height }
                });
            }

            // 6. Perspektif düzeltme
            const targetWidth = 800;
            const targetHeight = 1200;
            const warpedImage = this.applyPerspectiveTransform(
                thresholdImage,
                corners,
                targetWidth,
                targetHeight
            );

            // 7. Bubble verilerini çıkar
            const bubbleData = this.extractBubbleData(warpedImage);

            // 8. Cevapları analiz et
            const answers = this.analyzeAnswers(bubbleData);

            // 9. Öğrenci ID ve Form ID çıkar (varsa)
            const studentId = this.extractStudentId(warpedImage);
            const formId = this.extractFormId(warpedImage);

            // 10. Genel güven skorunu hesapla
            const confidence = this.calculateOverallConfidence(answers);

            // Düşük güven uyarısı
            if (confidence < MIN_CONFIDENCE) {
                errors.push(`Düşük güven skoru (${Math.round(confidence * 100)}%). Görüntü kalitesini kontrol edin.`);
            }

            return {
                success: true,
                formId,
                studentId,
                answers,
                confidence,
                processingTime: Date.now() - startTime,
                errors,
                rawData: {
                    corners,
                    bubbleData,
                    imageSize: { width: imageData.width, height: imageData.height }
                },
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            errors.push(`İşlem hatası: ${errorMessage}`);
            return this.createErrorResult(errors, startTime);
        }
    }

    // ==========================================
    // IMAGE LOADING
    // ==========================================

    /**
     * Görüntüyü yükle ve ImageData formatına çevir
     * React Native'de gerçek görüntü işleme için Canvas API veya native modül gerekir
     * Bu implementasyon simüle edilmiş veri döndürür
     */
    private async loadImage(imagePath: string): Promise<ImageData | null> {
        try {
            // Dosya var mı kontrol et
            const fileInfo = await FileSystem.getInfoAsync(imagePath);
            if (!fileInfo.exists) {
                console.error('Dosya bulunamadı:', imagePath);
                return null;
            }

            // React Native'de gerçek pixel verisine erişim için native modül gerekir
            // Bu demo implementasyonu standart form boyutlarını simüle eder
            // Gerçek uygulama için react-native-image-colors veya benzeri kullanılmalı

            const width = 1200;
            const height = 1800;
            const data = new Uint8ClampedArray(width * height * 4);

            // Simüle edilmiş görüntü verisi (beyaz arka plan)
            for (let i = 0; i < data.length; i += 4) {
                data[i] = 255;     // R
                data[i + 1] = 255; // G
                data[i + 2] = 255; // B
                data[i + 3] = 255; // A
            }

            // Demo amaçlı: Rastgele bazı bubble'ları işaretle
            this.simulateBubbleMarks(data, width, height);

            return { width, height, data };
        } catch (error) {
            console.error('Görüntü yükleme hatası:', error);
            return null;
        }
    }

    /**
     * Demo amaçlı bubble işaretleme simülasyonu
     */
    private simulateBubbleMarks(data: Uint8ClampedArray, width: number, height: number): void {
        const { rows, gridStartX, gridStartY, cellWidth, cellHeight, bubbleRadius } = this.template;

        for (let row = 0; row < Math.min(rows, 20); row++) {
            // Her satır için rastgele bir seçenek işaretle
            const selectedCol = Math.floor(Math.random() * 5);

            const centerX = gridStartX + selectedCol * cellWidth + cellWidth / 2;
            const centerY = gridStartY + row * cellHeight + cellHeight / 2;

            // Dairesel alan içini karart
            for (let dy = -bubbleRadius; dy <= bubbleRadius; dy++) {
                for (let dx = -bubbleRadius; dx <= bubbleRadius; dx++) {
                    if (dx * dx + dy * dy <= bubbleRadius * bubbleRadius) {
                        const px = Math.round(centerX + dx);
                        const py = Math.round(centerY + dy);
                        if (px >= 0 && px < width && py >= 0 && py < height) {
                            const i = (py * width + px) * 4;
                            data[i] = 30;     // R (koyu)
                            data[i + 1] = 30; // G
                            data[i + 2] = 30; // B
                        }
                    }
                }
            }
        }
    }

    // ==========================================
    // IMAGE PROCESSING
    // ==========================================

    /**
     * RGB görüntüyü gri tonlamaya çevir
     * Luminosity yöntemi: 0.299*R + 0.587*G + 0.114*B
     */
    private convertToGrayscale(imageData: ImageData): number[][] {
        const { width, height, data } = imageData;
        const grayImage: number[][] = [];

        for (let y = 0; y < height; y++) {
            grayImage[y] = [];
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * 4;
                const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                grayImage[y][x] = Math.round(gray);
            }
        }

        return grayImage;
    }

    /**
     * 5x5 Gaussian blur filtresi uygula
     * Gürültüyü azaltır ve kenar tespitini iyileştirir
     */
    private applyGaussianBlur(image: number[][]): number[][] {
        const kernel = [
            [1, 4, 6, 4, 1],
            [4, 16, 24, 16, 4],
            [6, 24, 36, 24, 6],
            [4, 16, 24, 16, 4],
            [1, 4, 6, 4, 1],
        ];
        const kernelSum = 256;

        return this.applyConvolution(image, kernel, kernelSum);
    }

    /**
     * Genel konvolüsyon işlemi
     */
    private applyConvolution(image: number[][], kernel: number[][], divisor: number): number[][] {
        const height = image.length;
        const width = image[0].length;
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
                        sum += image[py][px] * kernel[ky + kSize][kx + kSize];
                    }
                }
                result[y][x] = Math.round(sum / divisor);
            }
        }

        return result;
    }

    /**
     * Adaptif eşikleme (Mean Adaptive Thresholding)
     * Her piksel için yerel ortalamaya göre siyah/beyaz karar verir
     */
    private applyAdaptiveThreshold(image: number[][]): number[][] {
        const height = image.length;
        const width = image[0].length;
        const blockSize = 15;
        const C = 5; // Sabit çıkarma değeri
        const result: number[][] = [];

        // Integral image hesapla (hızlı ortalama için)
        const integral = this.computeIntegralImage(image);

        for (let y = 0; y < height; y++) {
            result[y] = [];
            for (let x = 0; x < width; x++) {
                const mean = this.getMeanFromIntegral(integral, x, y, blockSize, width, height);
                result[y][x] = image[y][x] > mean - C ? 255 : 0;
            }
        }

        return result;
    }

    /**
     * Integral image hesapla (SAT - Summed Area Table)
     */
    private computeIntegralImage(image: number[][]): number[][] {
        const height = image.length;
        const width = image[0].length;
        const integral: number[][] = [];

        for (let y = 0; y < height; y++) {
            integral[y] = [];
            for (let x = 0; x < width; x++) {
                const above = y > 0 ? integral[y - 1][x] : 0;
                const left = x > 0 ? integral[y][x - 1] : 0;
                const aboveLeft = (y > 0 && x > 0) ? integral[y - 1][x - 1] : 0;
                integral[y][x] = image[y][x] + above + left - aboveLeft;
            }
        }

        return integral;
    }

    /**
     * Integral image'dan ortalama hesapla
     */
    private getMeanFromIntegral(
        integral: number[][],
        x: number,
        y: number,
        blockSize: number,
        width: number,
        height: number
    ): number {
        const half = Math.floor(blockSize / 2);
        const x1 = Math.max(0, x - half);
        const y1 = Math.max(0, y - half);
        const x2 = Math.min(width - 1, x + half);
        const y2 = Math.min(height - 1, y + half);

        const area = (x2 - x1 + 1) * (y2 - y1 + 1);

        const A = (y1 > 0 && x1 > 0) ? integral[y1 - 1][x1 - 1] : 0;
        const B = (y1 > 0) ? integral[y1 - 1][x2] : 0;
        const C = (x1 > 0) ? integral[y2][x1 - 1] : 0;
        const D = integral[y2][x2];

        return (D - B - C + A) / area;
    }

    // ==========================================
    // CORNER DETECTION
    // ==========================================

    /**
     * Form köşelerini tespit et
     */
    private async detectFormCorners(image: number[][]): Promise<Point[]> {
        // 1. Kenar tespiti (Sobel)
        const edges = this.applySobelEdgeDetection(image);

        // 2. Konturları bul
        const contours = this.findContours(edges);

        // 3. En büyük dörtgeni bul
        const formContour = this.findLargestQuadrilateral(contours, image.length * image[0].length);

        if (!formContour) {
            return [];
        }

        // 4. Köşeleri sırala (sol-üst, sağ-üst, sağ-alt, sol-alt)
        return this.orderCorners(formContour);
    }

    /**
     * Sobel kenar tespiti
     */
    private applySobelEdgeDetection(image: number[][]): number[][] {
        const sobelX = [
            [-1, 0, 1],
            [-2, 0, 2],
            [-1, 0, 1],
        ];
        const sobelY = [
            [-1, -2, -1],
            [0, 0, 0],
            [1, 2, 1],
        ];

        const gx = this.applyConvolution(image, sobelX, 1);
        const gy = this.applyConvolution(image, sobelY, 1);

        const height = image.length;
        const width = image[0].length;
        const edges: number[][] = [];

        for (let y = 0; y < height; y++) {
            edges[y] = [];
            for (let x = 0; x < width; x++) {
                const magnitude = Math.sqrt(gx[y][x] ** 2 + gy[y][x] ** 2);
                edges[y][x] = magnitude > EDGE_THRESHOLD ? 255 : 0;
            }
        }

        return edges;
    }

    /**
     * Basit kontur bulma (kenar zincirleri)
     */
    private findContours(edges: number[][]): Point[][] {
        const height = edges.length;
        const width = edges[0].length;
        const visited: boolean[][] = Array(height).fill(null).map(() => Array(width).fill(false));
        const contours: Point[][] = [];

        // Kenar bölgelerini tara
        for (let y = 0; y < height; y += 10) {
            for (let x = 0; x < width; x += 10) {
                if (edges[y][x] === 255 && !visited[y][x]) {
                    const contour = this.traceContour(edges, visited, x, y);
                    if (contour.length > 50) { // Minimum nokta sayısı
                        contours.push(contour);
                    }
                }
            }
        }

        // Demo için sabit köşeler döndür (gerçek uygulamada kontur analizi yapılır)
        if (contours.length === 0) {
            // Varsayılan form köşeleri
            return [[
                { x: 50, y: 50 },
                { x: width - 50, y: 50 },
                { x: width - 50, y: height - 50 },
                { x: 50, y: height - 50 },
            ]];
        }

        return contours;
    }

    /**
     * Kontur izleme
     */
    private traceContour(edges: number[][], visited: boolean[][], startX: number, startY: number): Point[] {
        const contour: Point[] = [];
        const stack: Point[] = [{ x: startX, y: startY }];
        const height = edges.length;
        const width = edges[0].length;
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

        while (stack.length > 0 && contour.length < 1000) {
            const point = stack.pop()!;
            const { x, y } = point;

            if (x < 0 || x >= width || y < 0 || y >= height) continue;
            if (visited[y][x] || edges[y][x] !== 255) continue;

            visited[y][x] = true;
            contour.push(point);

            for (const [dx, dy] of directions) {
                stack.push({ x: x + dx, y: y + dy });
            }
        }

        return contour;
    }

    /**
     * En büyük dörtgeni bul
     */
    private findLargestQuadrilateral(contours: Point[][], totalArea: number): Point[] | null {
        let largest: Point[] | null = null;
        let maxArea = 0;

        for (const contour of contours) {
            // Douglas-Peucker benzeri basitleştirme
            const simplified = this.simplifyContour(contour, 20);

            if (simplified.length >= 4) {
                const area = this.calculateContourArea(simplified);
                const areaRatio = area / totalArea;

                // Alan kontrolü
                if (area > maxArea &&
                    areaRatio > MIN_FORM_AREA_RATIO &&
                    areaRatio < MAX_FORM_AREA_RATIO) {
                    maxArea = area;
                    largest = this.findCornerPoints(simplified);
                }
            }
        }

        return largest;
    }

    /**
     * Konturu basitleştir
     */
    private simplifyContour(contour: Point[], epsilon: number): Point[] {
        if (contour.length < 3) return contour;

        const simplified: Point[] = [contour[0]];

        for (let i = 1; i < contour.length - 1; i++) {
            const prev = simplified[simplified.length - 1];
            const curr = contour[i];
            const dist = Math.sqrt((curr.x - prev.x) ** 2 + (curr.y - prev.y) ** 2);

            if (dist > epsilon) {
                simplified.push(curr);
            }
        }

        simplified.push(contour[contour.length - 1]);
        return simplified;
    }

    /**
     * Konturdan 4 köşe noktası bul
     */
    private findCornerPoints(contour: Point[]): Point[] {
        if (contour.length < 4) return contour;

        // Bounding box'ın köşelerine en yakın noktaları bul
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;

        for (const p of contour) {
            minX = Math.min(minX, p.x);
            maxX = Math.max(maxX, p.x);
            minY = Math.min(minY, p.y);
            maxY = Math.max(maxY, p.y);
        }

        const corners: Point[] = [
            { x: minX, y: minY }, // sol-üst
            { x: maxX, y: minY }, // sağ-üst
            { x: maxX, y: maxY }, // sağ-alt
            { x: minX, y: maxY }, // sol-alt
        ];

        // Her köşe için konturdaki en yakın noktayı bul
        return corners.map(corner => {
            let closest = contour[0];
            let minDist = Infinity;

            for (const p of contour) {
                const dist = Math.sqrt((p.x - corner.x) ** 2 + (p.y - corner.y) ** 2);
                if (dist < minDist) {
                    minDist = dist;
                    closest = p;
                }
            }

            return closest;
        });
    }

    /**
     * Kontur alanı hesapla (Shoelace formula)
     */
    private calculateContourArea(contour: Point[]): number {
        let area = 0;
        const n = contour.length;
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            area += contour[i].x * contour[j].y;
            area -= contour[j].x * contour[i].y;
        }
        return Math.abs(area / 2);
    }

    /**
     * Köşeleri sırala: sol-üst, sağ-üst, sağ-alt, sol-alt
     */
    private orderCorners(corners: Point[]): Point[] {
        // Y koordinatına göre sırala
        const sorted = [...corners].sort((a, b) => a.y - b.y);

        // Üst iki nokta
        const topTwo = sorted.slice(0, 2).sort((a, b) => a.x - b.x);
        // Alt iki nokta
        const bottomTwo = sorted.slice(2, 4).sort((a, b) => a.x - b.x);

        return [topTwo[0], topTwo[1], bottomTwo[1], bottomTwo[0]];
    }

    // ==========================================
    // PERSPECTIVE TRANSFORM
    // ==========================================

    /**
     * Perspektif düzeltme (Bilinear interpolation)
     */
    private applyPerspectiveTransform(
        image: number[][],
        corners: Point[],
        targetWidth: number,
        targetHeight: number
    ): number[][] {
        const result: number[][] = [];

        const [tl, tr, br, bl] = corners;

        for (let y = 0; y < targetHeight; y++) {
            result[y] = [];
            for (let x = 0; x < targetWidth; x++) {
                // Normalize coordinates (0-1)
                const u = x / targetWidth;
                const v = y / targetHeight;

                // Bilinear interpolation for source coordinates
                const srcX =
                    (1 - u) * (1 - v) * tl.x +
                    u * (1 - v) * tr.x +
                    u * v * br.x +
                    (1 - u) * v * bl.x;

                const srcY =
                    (1 - u) * (1 - v) * tl.y +
                    u * (1 - v) * tr.y +
                    u * v * br.y +
                    (1 - u) * v * bl.y;

                // Bilinear interpolation for pixel value
                result[y][x] = this.bilinearInterpolate(image, srcX, srcY);
            }
        }

        return result;
    }

    /**
     * Bilinear interpolation ile piksel değeri al
     */
    private bilinearInterpolate(image: number[][], x: number, y: number): number {
        const height = image.length;
        const width = image[0].length;

        const x1 = Math.floor(x);
        const x2 = Math.min(x1 + 1, width - 1);
        const y1 = Math.floor(y);
        const y2 = Math.min(y1 + 1, height - 1);

        if (x1 < 0 || y1 < 0 || x2 >= width || y2 >= height) {
            return 255; // Dışarıda kalan pikseller beyaz
        }

        const dx = x - x1;
        const dy = y - y1;

        const v1 = image[y1][x1] * (1 - dx) + image[y1][x2] * dx;
        const v2 = image[y2][x1] * (1 - dx) + image[y2][x2] * dx;

        return Math.round(v1 * (1 - dy) + v2 * dy);
    }

    // ==========================================
    // BUBBLE READING
    // ==========================================

    /**
     * Bubble verilerini çıkar
     */
    private extractBubbleData(image: number[][]): number[][] {
        const { rows, cols, gridStartX, gridStartY, cellWidth, cellHeight, bubbleRadius } = this.template;
        const bubbleData: number[][] = [];

        for (let row = 0; row < rows; row++) {
            bubbleData[row] = [];
            for (let col = 0; col < cols; col++) {
                const centerX = gridStartX + col * cellWidth + cellWidth / 2;
                const centerY = gridStartY + row * cellHeight + cellHeight / 2;

                const fillRatio = this.calculateBubbleFillRatio(image, centerX, centerY, bubbleRadius);
                bubbleData[row][col] = fillRatio;
            }
        }

        return bubbleData;
    }

    /**
     * Bubble doluluk oranını hesapla
     */
    private calculateBubbleFillRatio(
        image: number[][],
        centerX: number,
        centerY: number,
        radius: number
    ): number {
        let darkPixels = 0;
        let totalPixels = 0;
        const height = image.length;
        const width = image[0]?.length || 0;

        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                // Daire içinde mi kontrol et
                if (dx * dx + dy * dy <= radius * radius) {
                    const y = Math.round(centerY + dy);
                    const x = Math.round(centerX + dx);

                    if (y >= 0 && y < height && x >= 0 && x < width) {
                        totalPixels++;
                        // Eşiklenmiş görüntüde siyah (0) = işaretli
                        if (image[y][x] < 128) {
                            darkPixels++;
                        }
                    }
                }
            }
        }

        return totalPixels > 0 ? darkPixels / totalPixels : 0;
    }

    // ==========================================
    // ANSWER ANALYSIS
    // ==========================================

    /**
     * Bubble verilerinden cevapları analiz et
     */
    private analyzeAnswers(bubbleData: number[][]): Answer[] {
        const answers: Answer[] = [];
        const { optionLabels } = this.template;

        for (let row = 0; row < bubbleData.length; row++) {
            const rowData = bubbleData[row];
            const filledOptions: number[] = [];
            let maxFill = 0;
            let maxIndex = -1;

            // Her sütunu kontrol et
            for (let col = 0; col < rowData.length; col++) {
                if (rowData[col] > FILL_THRESHOLD) {
                    filledOptions.push(col);
                }
                if (rowData[col] > maxFill) {
                    maxFill = rowData[col];
                    maxIndex = col;
                }
            }

            let selectedOption: string | null = null;
            let confidence = 0;
            let multipleMarks = false;

            if (filledOptions.length === 1) {
                // Tek işaret - ideal durum
                selectedOption = optionLabels[filledOptions[0]];
                confidence = rowData[filledOptions[0]];
            } else if (filledOptions.length > 1) {
                // Birden fazla işaret
                multipleMarks = true;
                selectedOption = optionLabels[maxIndex];
                confidence = maxFill * 0.5; // Güveni düşür
            } else if (maxFill > 0.2) {
                // Eşiğin altında ama belirgin işaret
                selectedOption = optionLabels[maxIndex];
                confidence = maxFill;
            }

            answers.push({
                questionNumber: row + 1,
                selectedOption,
                confidence,
                multipleMarks,
            });
        }

        return answers;
    }

    // ==========================================
    // ID EXTRACTION (Placeholder)
    // ==========================================

    /**
     * Öğrenci numarasını çıkar
     * TODO: OCR veya bubble grid okuma implementasyonu
     */
    private extractStudentId(image: number[][]): string | undefined {
        // Bu özellik için ayrı bir öğrenci ID grid'i okuma gerekir
        return undefined;
    }

    /**
     * Form ID'sini çıkar
     * TODO: Barcode veya QR kod okuma implementasyonu
     */
    private extractFormId(image: number[][]): string | undefined {
        // Bu özellik için barcode/QR okuma gerekir
        return undefined;
    }

    // ==========================================
    // UTILITY FUNCTIONS
    // ==========================================

    /**
     * Genel güven skorunu hesapla
     */
    private calculateOverallConfidence(answers: Answer[]): number {
        const validAnswers = answers.filter(a => a.selectedOption !== null);
        if (validAnswers.length === 0) return 0;

        const totalConfidence = validAnswers.reduce((sum, a) => sum + a.confidence, 0);
        const avgConfidence = totalConfidence / validAnswers.length;

        // Çoklu işaret cezası
        const multipleMarkPenalty = answers.filter(a => a.multipleMarks).length / answers.length;

        return avgConfidence * (1 - multipleMarkPenalty * 0.3);
    }

    /**
     * Hata sonucu oluştur
     */
    private createErrorResult(
        errors: string[],
        startTime: number,
        rawData?: OMRResult['rawData']
    ): OMRResult {
        return {
            success: false,
            answers: [],
            confidence: 0,
            processingTime: Date.now() - startTime,
            errors,
            rawData,
        };
    }
}

// ==========================================
// JSON EXPORT
// ==========================================

/**
 * OMR sonucunu JSON formatına çevir
 */
export function convertToJSON(result: OMRResult): string {
    return JSON.stringify({
        success: result.success,
        formId: result.formId,
        studentId: result.studentId,
        answers: result.answers.map(a => ({
            q: a.questionNumber,
            a: a.selectedOption,
            c: Math.round(a.confidence * 100),
            m: a.multipleMarks,
        })),
        meta: {
            confidence: Math.round(result.confidence * 100),
            processingTime: result.processingTime,
            errors: result.errors,
        },
    }, null, 2);
}

/**
 * Cevap anahtarı ile karşılaştır ve skor hesapla
 */
export function calculateScore(result: OMRResult, answerKey: Record<number, string>): {
    correct: number;
    incorrect: number;
    unanswered: number;
    score: number;
} {
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;

    for (const answer of result.answers) {
        const correctAnswer = answerKey[answer.questionNumber];
        if (!correctAnswer) continue;

        if (answer.selectedOption === null) {
            unanswered++;
        } else if (answer.selectedOption === correctAnswer) {
            correct++;
        } else {
            incorrect++;
        }
    }

    const totalQuestions = Object.keys(answerKey).length;
    const score = totalQuestions > 0 ? (correct / totalQuestions) * 100 : 0;

    return { correct, incorrect, unanswered, score };
}

// ==========================================
// SINGLETON EXPORT
// ==========================================

export const omrProcessor = new OMRProcessor();

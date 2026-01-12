import axios from 'axios';
import FormData from 'form-data';
import config from '../config';

export class OcrService {
    private ocrUrl: string;

    constructor() {
        this.ocrUrl = config.ocrServiceUrl;
    }

    /**
     * Sends an image buffer to the Python OCR service for processing.
     * @param imageBuffer Buffer containing the image data
     * @param filename Filename (optional)
     * @returns Processed result from OCR service
     */
    async processExamImage(imageBuffer: Buffer, filename: string = 'exam.jpg'): Promise<any> {
        try {
            const formData = new FormData();
            formData.append('file', imageBuffer, { filename });

            const response = await axios.post(`${this.ocrUrl}/process-exam`, formData, {
                headers: {
                    ...formData.getHeaders(),
                },
                maxContentLength: Infinity,
                maxBodyLength: Infinity,
            });

            return response.data;
        } catch (error: any) {
            console.error('OCR Service Error:', error.message);
            if (error.response) {
                console.error('OCR Service Response:', error.response.data);
                throw new Error(error.response.data.message || 'Hata oluştu');
            }
            throw new Error('OCR Servisine bağlanılamadı');
        }
    }
}

export const ocrService = new OcrService();

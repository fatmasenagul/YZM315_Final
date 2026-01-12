'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { api, opticalApi } from '@/services/api'
import { Upload, Camera, FileText } from 'lucide-react'

export default function OpticalPage() {
    const videoRef = useRef<HTMLVideoElement>(null)
    const [imageSrc, setImageSrc] = useState<string | null>(null)
    const [processedImage, setProcessedImage] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [result, setResult] = useState<any>(null)
    const [mode, setMode] = useState<'camera' | 'upload'>('camera')
    const [stream, setStream] = useState<MediaStream | null>(null)

    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
            setStream(mediaStream)
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream
            }
        } catch (err) {
            console.error("Kamera açılamadı:", err)
        }
    }

    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop())
            setStream(null)
        }
    }

    const capture = useCallback(() => {
        if (videoRef.current) {
            const canvas = document.createElement('canvas')
            canvas.width = videoRef.current.videoWidth
            canvas.height = videoRef.current.videoHeight
            const ctx = canvas.getContext('2d')
            if (ctx) {
                ctx.drawImage(videoRef.current, 0, 0)
                const imageSrc = canvas.toDataURL('image/jpeg')
                setImageSrc(imageSrc)
                processImage(imageSrc)
                stopCamera()
            }
        }
    }, [videoRef])

    // Mod değişince kamerayı yönet
    if (mode === 'camera' && !stream && !imageSrc) {
        startCamera()
    } else if (mode !== 'camera' && stream) {
        stopCamera()
    }

    const processImage = async (base64Image: string) => {
        setLoading(true)
        try {
            // Convert base64 to File
            const res = await fetch(base64Image)
            const blob = await res.blob()
            const file = new File([blob], "capture.jpg", { type: "image/jpeg" })

            const response = await opticalApi.scanExam(file) as any
            setResult(response.data)
            if (response.data.debug_image) {
                setProcessedImage(response.data.debug_image)
            }
        } catch (error) {
            console.error('OCR Error:', error)
            alert('Tarama başarısız oldu.')
        } finally {
            setLoading(false)
        }
    }

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            const reader = new FileReader()
            reader.onload = (e) => {
                const src = e.target?.result as string
                setImageSrc(src)
                processImage(src)
            }
            reader.readAsDataURL(file)
        }
    }

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <FileText className="w-6 h-6" />
                Optik Okuyucu
            </h1>

            <div className="flex gap-4 mb-6">
                <button
                    onClick={() => setMode('camera')}
                    className={`px-4 py-2 rounded-lg flex items-center gap-2 ${mode === 'camera' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
                >
                    <Camera className="w-4 h-4" />
                    Kamera
                </button>
                <button
                    onClick={() => setMode('upload')}
                    className={`px-4 py-2 rounded-lg flex items-center gap-2 ${mode === 'upload' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
                >
                    <Upload className="w-4 h-4" />
                    Dosya Yükle
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <h3 className="font-semibold">Kaynak Görüntü</h3>
                    <div className="bg-black rounded-lg overflow-hidden min-h-[300px] flex items-center justify-center relative">
                        {mode === 'camera' ? (
                            imageSrc ? (
                                <img src={imageSrc} alt="Captured" className="w-full" />
                            ) : (
                                <>
                                    <video
                                        ref={videoRef}
                                        autoPlay
                                        playsInline
                                        muted
                                        className="w-full h-full object-cover"
                                    />
                                    <button
                                        onClick={capture}
                                        className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white rounded-full p-4 shadow-lg hover:bg-gray-100"
                                    >
                                        <Camera className="w-6 h-6 text-black" />
                                    </button>
                                </>
                            )
                        ) : (
                            imageSrc ? (
                                <img src={imageSrc} alt="Uploaded" className="w-full" />
                            ) : (
                                <label className="cursor-pointer flex flex-col items-center gap-2 text-white">
                                    <Upload className="w-8 h-8" />
                                    <span>Dosya Seçin</span>
                                    <input type="file" onChange={handleFileUpload} accept="image/*" className="hidden" />
                                </label>
                            )
                        )}
                    </div>
                    {imageSrc && (
                        <button
                            onClick={() => { setImageSrc(null); setProcessedImage(null); setResult(null); }}
                            className="bg-gray-500 text-white px-4 py-2 rounded w-full"
                        >
                            Yeniden Dene
                        </button>
                    )}
                </div>

                <div className="space-y-4">
                    <h3 className="font-semibold">İşlenen Görüntü (Perspektif Düzeltme)</h3>
                    <div className="bg-gray-100 rounded-lg overflow-hidden min-h-[300px] flex items-center justify-center border-2 border-dashed border-gray-300">
                        {loading ? (
                            <div className="flex flex-col items-center gap-2">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <span className="text-gray-500">İşleniyor...</span>
                            </div>
                        ) : processedImage ? (
                            <img src={processedImage} alt="Processed" className="w-full" />
                        ) : (
                            <span className="text-gray-400">Sonuç burada görünecek</span>
                        )}
                    </div>
                </div>
            </div>

            {result && (
                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <h3 className="font-bold text-green-800 mb-2">Başarılı!</h3>
                    <pre className="text-xs overflow-auto max-h-40">
                        {JSON.stringify(result, null, 2)}
                    </pre>
                </div>
            )}
        </div>
    )
}

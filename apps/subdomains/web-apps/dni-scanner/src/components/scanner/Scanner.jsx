import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    Camera as CameraIcon, RefreshCw, X, Check, ArrowRight, ChevronLeft,
    Image as ImageIcon, Upload, RotateCw, Sparkles, Sliders, Maximize2,
    FileText, Wand2, Zap, ZapOff, Info, SwitchCamera, Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';

import {
    processDNIImage,
    detectDNICorners,
    getCenteredDNICorners,
    getRoundedQuadPath,
    rotateImage90,
    DNI_ASPECT_RATIO
} from '../../utils/imageProcessing';
import { analyzeLiveVideoFrame } from '../../utils/cardDetector';
import { removeBackgroundRunOnWeb } from '../../utils/runOnWebHelper';
import { downloadCardPNG } from '../../utils/exportUtils';

const FILTERS = [
    { id: 'original', label: 'Recorte Natural', icon: ImageIcon },
    { id: 'magic', label: 'Realce Mágico', icon: Sparkles },
    { id: 'grayscale', label: 'Documento B/N', icon: FileText },
    { id: 'bw', label: 'Alto Contraste', icon: Sliders }
];

/**
 * Persona-style minimalist SVG overlay for Front (Anverso) of DNI / ID Card
 */
function FrontCardGuideSvg({ locked }) {
    const stroke = locked ? 'rgba(52, 211, 153, 0.92)' : 'rgba(255, 255, 255, 0.72)';
    return (
        <svg viewBox="0 0 320 202" className="w-full h-full pointer-events-none select-none" aria-hidden="true">
            {/* Portrait head & shoulders silhouette (left side) */}
            <g fill="none" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 60 88 C 60 66, 94 66, 94 88 C 94 103, 87 113, 77 115 C 67 113, 60 103, 60 88 Z" />
                <path d="M 55 83 C 59 71, 68 65, 79 66 C 89 67, 96 73, 98 83" />
                <path d="M 42 152 C 44 128, 59 120, 77 120 C 95 120, 110 128, 112 152" />
            </g>
            {/* Header & personal text lines (right side) */}
            <g stroke={stroke} strokeWidth="4.2" strokeLinecap="round">
                <line x1="164" y1="54" x2="262" y2="54" />
                <line x1="164" y1="74" x2="236" y2="74" />
                <line x1="164" y1="94" x2="212" y2="94" />
            </g>
            {/* Lower secondary data lines */}
            <g stroke={stroke} strokeWidth="3.6" strokeLinecap="round" opacity="0.88">
                <line x1="178" y1="142" x2="206" y2="142" />
                <line x1="216" y1="142" x2="234" y2="142" />
                <line x1="244" y1="142" x2="266" y2="142" />
                <line x1="178" y1="160" x2="218" y2="160" />
                <line x1="228" y1="160" x2="266" y2="160" />
            </g>
        </svg>
    );
}

/**
 * Persona-style minimalist SVG overlay for Back (Reverso) of DNI / ID Card (PDF417 barcode band)
 */
function BackCardGuideSvg({ locked }) {
    const color = locked ? 'rgba(52, 211, 153, 0.9)' : 'rgba(255, 255, 255, 0.78)';
    // Deterministic crisp PDF417-inspired vertical bar pattern
    const bars = [
        4, 2, 3, 1, 2, 4, 1, 3, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2, 2, 3,
        1, 4, 2, 1, 3, 2, 1, 3, 4, 2, 1, 2, 3, 1, 2, 4, 1, 3, 2, 4
    ];
    let bx = 36;
    return (
        <svg viewBox="0 0 320 202" className="w-full h-full pointer-events-none select-none" aria-hidden="true">
            {/* Top-left text guide */}
            <line x1="36" y1="36" x2="108" y2="36" stroke={color} strokeWidth="4" strokeLinecap="round" opacity="0.85" />
            {/* Central PDF417 barcode band */}
            <g fill={color} opacity="0.72">
                {bars.map((bw, idx) => {
                    const x = bx;
                    bx += bw + 3.1;
                    if (x > 280) return null;
                    const isEdgeGuard = idx < 2 || idx > bars.length - 3;
                    return (
                        <rect
                            key={idx}
                            x={x}
                            y={isEdgeGuard ? 72 : 76}
                            width={bw}
                            height={isEdgeGuard ? 54 : 46}
                            rx="0.8"
                            opacity={isEdgeGuard ? 0.95 : (idx % 3 === 0 ? 0.55 : 0.85)}
                        />
                    );
                })}
            </g>
            {/* Bottom-right MRZ / signature guide */}
            <line x1="186" y1="168" x2="284" y2="168" stroke={color} strokeWidth="4" strokeLinecap="round" opacity="0.85" />
        </svg>
    );
}

/**
 * Mini ID-card icon inside the Persona-style bottom white footer strip
 */
function MiniCardIcon({ side }) {
    if (side === 'front') {
        return (
            <svg viewBox="0 0 42 28" className="w-10 h-7 shrink-0" aria-hidden="true">
                <rect x="1.5" y="1.5" width="39" height="25" rx="3.5" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" />
                <circle cx="11.5" cy="11.5" r="3.2" fill="#1d4ed8" />
                <path d="M 6.5 21 C 7 17.2, 9 16, 11.5 16 C 14 16, 16 17.2, 16.5 21" fill="#1d4ed8" />
                <line x1="20" y1="9" x2="35" y2="9" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="20" y1="14" x2="32" y2="14" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
                <line x1="20" y1="19" x2="29" y2="19" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 42 28" className="w-10 h-7 shrink-0" aria-hidden="true">
            <rect x="1.5" y="1.5" width="39" height="25" rx="3.5" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" />
            <rect x="3" y="6" width="36" height="4.5" fill="#1d4ed8" />
            <rect x="6" y="14" width="22" height="2.4" rx="1" fill="#475569" />
            <rect x="6" y="19" width="30" height="2.4" rx="1" fill="#94a3b8" />
        </svg>
    );
}

const Scanner = ({
    onCapture,
    onCancel,
    initialStep = 'front',
    initialImages = { front: null, back: null },
    initialRawImages = { front: null, back: null }
}) => {
    const isNative = Capacitor.isNativePlatform();
    const [step, setStep] = useState(initialStep); // 'front' | 'review_front' | 'back' | 'review_back'
    const [capturedImages, setCapturedImages] = useState(initialImages);
    const [rawImages, setRawImages] = useState(initialRawImages);
    const [cornersData, setCornersData] = useState({ front: null, back: null });
    const [filter, setFilter] = useState('original');
    const [contractPx, setContractPx] = useState(3);
    const [isProcessing, setIsProcessing] = useState(false);

    // Live camera state (works on Mobile Web, Desktop, and Capacitor WebView)
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState(null);
    const [facingMode, setFacingMode] = useState('environment');
    const [autoCapture, setAutoCapture] = useState(true);
    const [torchSupported, setTorchSupported] = useState(false);
    const [torchOn, setTorchOn] = useState(false);
    const [showTips, setShowTips] = useState(false);
    const [shutterFlash, setShutterFlash] = useState(false);

    // Live real-time AI / CV card tracker state
    const [liveDetection, setLiveDetection] = useState({
        detected: false,
        state: 'searching', // 'searching' | 'adjust' | 'ready'
        guidance: '',
        confidence: 0,
        screenQuad: null,
        lockProgress: 0 // 0..100
    });

    // Review & ClippingMagic-style Split Crop state
    const [corners, setCorners] = useState([]);
    const [naturalCorners, setNaturalCorners] = useState(null);
    const [detectionMeta, setDetectionMeta] = useState({ success: false, confidence: 0, method: '' });
    const [dragging, setDragging] = useState(null);
    const [imgLoaded, setImgLoaded] = useState(false);
    const [livePreviewUrl, setLivePreviewUrl] = useState(null);
    const [mobileReviewTab, setMobileReviewTab] = useState('split'); // 'split' | 'crop' | 'preview'

    // runonweb BEN2 AI state
    const [aiLoading, setAiLoading] = useState(false);
    const [aiStatus, setAiStatus] = useState('');
    const [aiProgress, setAiProgress] = useState(0);
    const [aiError, setAiError] = useState(null);

    const fileInputRef = useRef(null);
    const videoRef = useRef(null);
    const videoWrapperRef = useRef(null);
    const guideFrameRef = useRef(null);
    const workCanvasRef = useRef(null);
    const reviewContainerRef = useRef(null);
    const reviewImgRef = useRef(null);
    const loupeCanvasRef = useRef(null);
    const streamRef = useRef(null);

    // Stability tracking refs for smooth Auto-Capture lock
    const prevQuadRef = useRef(null);
    const stableStreakRef = useRef(0);
    const autoCaptureLockRef = useRef(false);

    const currentSide = (step === 'front' || step === 'review_front') ? 'front' : 'back';
    const isReview = step === 'review_front' || step === 'review_back';

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => {
                try {
                    t.stop();
                } catch {}
            });
            streamRef.current = null;
        }
        setIsCameraActive(false);
        setTorchOn(false);
        setTorchSupported(false);
        stableStreakRef.current = 0;
        prevQuadRef.current = null;
        autoCaptureLockRef.current = false;
    }, []);

    const startLiveCamera = useCallback(async (requestedFacing = facingMode) => {
        stopCamera();
        setCameraError(null);

        try {
            // On Capacitor Android/iOS, request runtime camera permission first so WebView allows getUserMedia!
            if (isNative) {
                try {
                    await Camera.requestPermissions({ permissions: ['camera'] });
                } catch {}
            }

            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                setCameraError('Tu navegador no permite cámara en vivo. Puedes subir una foto o usar cámara nativa.');
                setIsCameraActive(false);
                return;
            }

            let stream = null;
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    audio: false,
                    video: {
                        facingMode: { ideal: requestedFacing },
                        width: { ideal: 1920 },
                        height: { ideal: 1080 },
                        focusMode: { ideal: 'continuous' }
                    }
                });
            } catch {
                // Relaxed fallback constraints for older phones / laptops
                stream = await navigator.mediaDevices.getUserMedia({
                    audio: false,
                    video: { facingMode: requestedFacing }
                });
            }

            streamRef.current = stream;

            // Detect Flash/Torch capability on rear phone camera
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
                const caps = videoTrack.getCapabilities();
                setTorchSupported(Boolean(caps && caps.torch));
            }

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.setAttribute('playsinline', 'true');
                await videoRef.current.play().catch(() => {});
            }
            setIsCameraActive(true);
        } catch (err) {
            console.warn('Live camera unavailable:', err);
            setCameraError('No se pudo abrir la cámara en vivo. Puedes tomar la foto o elegir de tu galería.');
            setIsCameraActive(false);
        }
    }, [facingMode, isNative, stopCamera]);

    useEffect(() => {
        if (!isReview) {
            startLiveCamera(facingMode);
        } else {
            stopCamera();
        }
        return () => stopCamera();
    }, [step, isReview, facingMode, startLiveCamera, stopCamera]);

    const toggleTorch = async () => {
        const track = streamRef.current?.getVideoTracks()?.[0];
        if (!track || !torchSupported) return;
        const next = !torchOn;
        try {
            await track.applyConstraints({ advanced: [{ torch: next }] });
            setTorchOn(next);
        } catch (e) {
            console.warn('Torch toggle failed:', e);
        }
    };

    const toggleFacingMode = () => {
        setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
    };

    /**
     * Maps normalized [0..1] video coordinates to visible screen pixels inside `object-cover` video wrapper
     */
    const mapVideoNormToScreen = useCallback((normPts) => {
        const video = videoRef.current;
        const wrapper = videoWrapperRef.current;
        if (!video || !wrapper || !video.videoWidth || !video.videoHeight || !normPts) return null;

        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const cw = wrapper.clientWidth;
        const ch = wrapper.clientHeight;
        if (!cw || !ch) return null;

        const scale = Math.max(cw / vw, ch / vh);
        const renderedW = vw * scale;
        const renderedH = vh * scale;
        const offsetX = (cw - renderedW) / 2;
        const offsetY = (ch - renderedH) / 2;

        return normPts.map((p) => ({
            x: p.x * renderedW + offsetX,
            y: p.y * renderedH + offsetY
        }));
    }, []);

    /**
     * Projects the on-screen Persona card frame into exact video pixel coordinates
     * as an ultra-accurate fallback if lighting/background hides the card border.
     */
    const getGuideFrameVideoCorners = useCallback(() => {
        const video = videoRef.current;
        const wrapper = videoWrapperRef.current;
        const guide = guideFrameRef.current;
        if (!video || !wrapper || !guide || !video.videoWidth || !video.videoHeight) return null;

        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const wrapRect = wrapper.getBoundingClientRect();
        const guideRect = guide.getBoundingClientRect();

        const scale = Math.max(wrapRect.width / vw, wrapRect.height / vh);
        const renderedW = vw * scale;
        const renderedH = vh * scale;
        const offsetX = (wrapRect.width - renderedW) / 2;
        const offsetY = (wrapRect.height - renderedH) / 2;

        const gx0 = guideRect.left - wrapRect.left;
        const gy0 = guideRect.top - wrapRect.top;
        const gx1 = gx0 + guideRect.width;
        const gy1 = gy0 + guideRect.height;

        const toVid = (sx, sy) => ({
            x: Math.max(0, Math.min(vw, Math.round((sx - offsetX) / scale))),
            y: Math.max(0, Math.min(vh, Math.round((sy - offsetY) / scale)))
        });

        return [toVid(gx0, gy0), toVid(gx1, gy0), toVid(gx1, gy1), toVid(gx0, gy1)];
    }, []);

    const handleImageCaptured = useCallback(async (dataUrl, fallbackGuideCorners = null) => {
        setIsProcessing(true);
        stopCamera();
        setImgLoaded(false);
        setAiError(null);

        const targetSide = step === 'front' ? 'front' : 'back';
        const nextStep = step === 'front' ? 'review_front' : 'review_back';

        setRawImages((prev) => ({ ...prev, [targetSide]: dataUrl }));
        setStep(nextStep);

        try {
            const result = await detectDNICorners(dataUrl);
            if (result && result.success && result.points) {
                setNaturalCorners(result.points);
                setDetectionMeta({
                    success: true,
                    confidence: result.confidence || 0.9,
                    method: result.method || 'auto'
                });
            } else if (fallbackGuideCorners && fallbackGuideCorners.length === 4) {
                setNaturalCorners(fallbackGuideCorners);
                setDetectionMeta({ success: false, confidence: 0, method: 'guide_frame' });
            } else if (result && result.points) {
                setNaturalCorners(result.points);
                setDetectionMeta({ success: false, confidence: result.confidence || 0, method: 'fallback' });
            } else {
                setNaturalCorners(null);
                setDetectionMeta({ success: false, confidence: 0, method: 'none' });
            }
        } catch (e) {
            console.error('Corner detection error:', e);
            setNaturalCorners(fallbackGuideCorners || null);
            setDetectionMeta({ success: false, confidence: 0, method: 'error' });
        } finally {
            setIsProcessing(false);
        }
    }, [step, stopCamera]);

    const captureWebVideo = useCallback(() => {
        const video = videoRef.current;
        if (!video || !video.videoWidth || !video.videoHeight) return;

        // Subtle shutter feedback + mobile haptic
        setShutterFlash(true);
        try {
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
                navigator.vibrate(35);
            }
        } catch {}

        const guideFallback = getGuideFrameVideoCorners();
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.96);

        setTimeout(() => {
            setShutterFlash(false);
            handleImageCaptured(dataUrl, guideFallback);
        }, 120);
    }, [getGuideFrameVideoCorners, handleImageCaptured]);

    // Real-time Persona-style Detection + Auto-Capture Loop (~6 FPS, super lightweight)
    useEffect(() => {
        if (isReview || !isCameraActive) return;

        if (!workCanvasRef.current) {
            workCanvasRef.current = document.createElement('canvas');
        }

        let cancelled = false;
        const interval = setInterval(() => {
            if (cancelled || autoCaptureLockRef.current) return;
            const video = videoRef.current;
            if (!video || video.readyState < 2 || !video.videoWidth) return;

            // Compute guide box in normalized video space for ROI focus/exposure check
            const guideVidPts = getGuideFrameVideoCorners();
            let guideNorm = null;
            if (guideVidPts) {
                const vw = video.videoWidth;
                const vh = video.videoHeight;
                guideNorm = {
                    x: guideVidPts[0].x / vw,
                    y: guideVidPts[0].y / vh,
                    w: (guideVidPts[1].x - guideVidPts[0].x) / vw,
                    h: (guideVidPts[2].y - guideVidPts[0].y) / vh
                };
            }

            const analysis = analyzeLiveVideoFrame(video, workCanvasRef.current, guideNorm);
            if (!analysis) return;

            const screenQuad = analysis.points ? mapVideoNormToScreen(analysis.points) : null;

            // Measure frame-to-frame corner stability for Auto-Capture lock
            let nextStreak = 0;
            if (analysis.detected && analysis.state === 'ready' && analysis.points) {
                if (prevQuadRef.current) {
                    let meanDrift = 0;
                    for (let i = 0; i < 4; i++) {
                        meanDrift += Math.hypot(
                            analysis.points[i].x - prevQuadRef.current[i].x,
                            analysis.points[i].y - prevQuadRef.current[i].y
                        );
                    }
                    meanDrift /= 4;
                    if (meanDrift < 0.032) {
                        nextStreak = stableStreakRef.current + 1;
                    } else {
                        nextStreak = 1;
                    }
                } else {
                    nextStreak = 1;
                }
                prevQuadRef.current = analysis.points;
            } else {
                prevQuadRef.current = null;
                nextStreak = 0;
            }

            stableStreakRef.current = nextStreak;
            const requiredFrames = 4; // ~720ms steady lock
            const lockProgress = Math.min(100, Math.round((nextStreak / requiredFrames) * 100));

            setLiveDetection({
                detected: analysis.detected,
                state: analysis.state,
                guidance: analysis.guidance,
                confidence: analysis.confidence,
                screenQuad,
                lockProgress
            });

            if (autoCapture && nextStreak >= requiredFrames) {
                autoCaptureLockRef.current = true;
                captureWebVideo();
            }
        }, 180);

        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [isReview, isCameraActive, autoCapture, getGuideFrameVideoCorners, mapVideoNormToScreen, captureWebVideo]);

    const captureNativePhoto = async () => {
        try {
            const photo = await Camera.getPhoto({
                quality: 95,
                allowEditing: false,
                resultType: CameraResultType.DataUrl,
                source: CameraSource.Camera
            });
            if (photo && photo.dataUrl) {
                handleImageCaptured(photo.dataUrl);
            }
        } catch (err) {
            console.warn('Native camera cancelled or failed:', err);
        }
    };

    const pickFromGallery = async () => {
        if (isNative) {
            try {
                const photo = await Camera.getPhoto({
                    quality: 95,
                    allowEditing: false,
                    resultType: CameraResultType.DataUrl,
                    source: CameraSource.Photos
                });
                if (photo && photo.dataUrl) {
                    handleImageCaptured(photo.dataUrl);
                }
            } catch (err) {
                console.warn('Gallery picker cancelled:', err);
            }
        } else {
            fileInputRef.current?.click();
        }
    };

    const handleWebUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                if (event.target?.result) {
                    handleImageCaptured(event.target.result);
                }
            };
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const getMappingMetrics = useCallback(() => {
        const container = reviewContainerRef.current;
        const img = reviewImgRef.current;
        if (!container || !img || !img.naturalWidth || !img.naturalHeight) return null;

        const rect = container.getBoundingClientRect();
        const natW = img.naturalWidth;
        const natH = img.naturalHeight;

        const contAspect = rect.width / rect.height;
        const imgAspect = natW / natH;

        let displayW, displayH, offsetX, offsetY;
        if (imgAspect > contAspect) {
            displayW = rect.width;
            displayH = rect.width / imgAspect;
            offsetX = 0;
            offsetY = (rect.height - displayH) / 2;
        } else {
            displayH = rect.height;
            displayW = rect.height * imgAspect;
            offsetY = 0;
            offsetX = (rect.width - displayW) / 2;
        }

        return { rect, natW, natH, displayW, displayH, offsetX, offsetY };
    }, []);

    const syncCornersToUI = useCallback(() => {
        const metrics = getMappingMetrics();
        if (!metrics) return;
        const { natW, natH, displayW, displayH, offsetX, offsetY } = metrics;

        let natPts = naturalCorners;
        if (!natPts || natPts.length !== 4) {
            natPts = getCenteredDNICorners(natW, natH);
            setNaturalCorners(natPts);
        }

        const uiPts = natPts.map((p) => ({
            x: (p.x / natW) * displayW + offsetX,
            y: (p.y / natH) * displayH + offsetY
        }));

        setCorners(uiPts);
        setImgLoaded(true);
    }, [getMappingMetrics, naturalCorners]);

    useEffect(() => {
        if (!isReview) return;
        syncCornersToUI();
        const onResize = () => syncCornersToUI();
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, [isReview, syncCornersToUI, step, mobileReviewTab]);

    const updatePreview = useCallback(async () => {
        const rawImg = rawImages[currentSide];
        if (!rawImg || !naturalCorners || naturalCorners.length !== 4) return;
        try {
            const preview = await processDNIImage(rawImg, naturalCorners, {
                filter,
                rounded: true,
                width: 680,
                height: Math.round(680 / DNI_ASPECT_RATIO),
                contractPx
            });
            setLivePreviewUrl(preview);
        } catch (e) {
            console.warn('Live preview failed:', e);
        }
    }, [rawImages, currentSide, naturalCorners, filter, contractPx]);

    useEffect(() => {
        if (isReview && imgLoaded && naturalCorners) {
            const t = setTimeout(updatePreview, 70);
            return () => clearTimeout(t);
        }
    }, [isReview, imgLoaded, naturalCorners, filter, contractPx, updatePreview]);

    // Precision Magnifier (Lupa) with fixed centered crosshair
    useEffect(() => {
        if (dragging === null || !loupeCanvasRef.current || !reviewImgRef.current) return;
        const canvas = loupeCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const img = reviewImgRef.current;
        const metrics = getMappingMetrics();
        if (!metrics) return;

        const { natW, natH, displayW, displayH, offsetX, offsetY } = metrics;
        const activeCorner = corners[dragging];
        if (!activeCorner) return;

        const natX = ((activeCorner.x - offsetX) / displayW) * natW;
        const natY = ((activeCorner.y - offsetY) / displayH) * natH;

        const zoom = 2.6;
        const size = canvas.width;
        const srcSize = size / zoom;

        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(
            img,
            natX - srcSize / 2, natY - srcSize / 2, srcSize, srcSize,
            0, 0, size, size
        );

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, size / 2);
        ctx.lineTo(size / 2 - 8, size / 2);
        ctx.moveTo(size / 2 + 8, size / 2);
        ctx.lineTo(size, size / 2);
        ctx.moveTo(size / 2, 0);
        ctx.lineTo(size / 2, size / 2 - 8);
        ctx.moveTo(size / 2, size / 2 + 8);
        ctx.lineTo(size / 2, size);
        ctx.stroke();

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, 3, 0, Math.PI * 2);
        ctx.fill();
    }, [dragging, corners, getMappingMetrics]);

    const handlePointerDown = (index) => (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget?.setPointerCapture?.(e.pointerId);
        setDragging(index);
    };

    const handlePointerMove = (e) => {
        if (dragging === null || !reviewContainerRef.current) return;
        const rect = reviewContainerRef.current.getBoundingClientRect();
        const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
        const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));

        const updated = [...corners];
        updated[dragging] = { x, y };
        setCorners(updated);

        const metrics = getMappingMetrics();
        if (metrics) {
            const { natW, natH, displayW, displayH, offsetX, offsetY } = metrics;
            const updatedNat = updated.map((c) => ({
                x: Math.round(((c.x - offsetX) / displayW) * natW),
                y: Math.round(((c.y - offsetY) / displayH) * natH)
            }));
            setNaturalCorners(updatedNat);
        }
    };

    const handlePointerUp = () => setDragging(null);

    const handleRotate = async () => {
        const raw = rawImages[currentSide];
        if (!raw) return;
        setIsProcessing(true);
        try {
            const rotated = await rotateImage90(raw);
            setRawImages((prev) => ({ ...prev, [currentSide]: rotated }));
            const det = await detectDNICorners(rotated);
            setNaturalCorners(det?.points || null);
            setDetectionMeta({
                success: Boolean(det?.success),
                confidence: det?.confidence || 0,
                method: det?.method || ''
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleAutoDetect = async () => {
        const raw = rawImages[currentSide];
        if (!raw) return;
        setIsProcessing(true);
        try {
            const res = await detectDNICorners(raw);
            if (res && res.points) {
                setNaturalCorners(res.points);
                setDetectionMeta({
                    success: Boolean(res.success),
                    confidence: res.confidence || 0,
                    method: res.method || ''
                });
                const metrics = getMappingMetrics();
                if (metrics) {
                    const { natW, natH, displayW, displayH, offsetX, offsetY } = metrics;
                    setCorners(res.points.map((p) => ({
                        x: (p.x / natW) * displayW + offsetX,
                        y: (p.y / natH) * displayH + offsetY
                    })));
                }
            }
        } finally {
            setIsProcessing(false);
        }
    };

    const handleResetGuide = () => {
        const metrics = getMappingMetrics();
        if (!metrics) return;
        const { natW, natH, displayW, displayH, offsetX, offsetY } = metrics;
        const centered = getCenteredDNICorners(natW, natH);
        setNaturalCorners(centered);
        setCorners(centered.map((p) => ({
            x: (p.x / natW) * displayW + offsetX,
            y: (p.y / natH) * displayH + offsetY
        })));
    };

    // runonweb BEN2 AI background removal + automatic alpha-mask corner snap!
    const handleRunOnWebRemoveBg = async () => {
        const raw = rawImages[currentSide];
        if (!raw) return;
        setAiError(null);
        setAiLoading(true);
        setAiStatus('Inicializando red neuronal BEN2 (IA local)...');
        setAiProgress(0);

        try {
            const resultPng = await removeBackgroundRunOnWeb(raw, (info) => {
                if (info.progress) {
                    setAiProgress(Math.round(info.progress));
                    setAiStatus(`Descargando modelo BEN2 local (${Math.round(info.progress)}%)...`);
                } else if (info.status) {
                    setAiStatus(`Recortando fondo con IA (${info.status})...`);
                }
            });

            setRawImages((prev) => ({ ...prev, [currentSide]: resultPng }));
            // Automatically snap the 4 corners right onto the isolated BEN2 card silhouette!
            const snapped = await detectDNICorners(resultPng);
            if (snapped && snapped.points) {
                setNaturalCorners(snapped.points);
                setDetectionMeta({
                    success: Boolean(snapped.success),
                    confidence: snapped.confidence || 0.98,
                    method: 'ben2_alpha'
                });
            }
        } catch (err) {
            console.error('runonweb error:', err);
            setAiError('No se pudo ejecutar BEN2 en este dispositivo. El detector inteligente automático ya recortó el borde por ti.');
        } finally {
            setAiLoading(false);
        }
    };

    const confirmStep = async () => {
        const raw = rawImages[currentSide];
        if (!raw || !naturalCorners) return;

        setIsProcessing(true);
        try {
            const processed = await processDNIImage(raw, naturalCorners, {
                filter,
                rounded: true,
                width: 1028,
                height: 648,
                contractPx
            });

            const nextCaptured = { ...capturedImages, [currentSide]: processed };
            const nextCorners = { ...cornersData, [currentSide]: naturalCorners };

            setCapturedImages(nextCaptured);
            setCornersData(nextCorners);

            if (step === 'review_front') {
                setStep('back');
                setNaturalCorners(null);
                setImgLoaded(false);
                setLivePreviewUrl(null);
                setLiveDetection({
                    detected: false,
                    state: 'searching',
                    guidance: '',
                    confidence: 0,
                    screenQuad: null,
                    lockProgress: 0
                });
            } else {
                onCapture({
                    front: nextCaptured.front,
                    back: processed,
                    rawFront: rawImages.front,
                    rawBack: raw,
                    cornersFront: nextCorners.front,
                    cornersBack: naturalCorners,
                    filterFront: filter,
                    filterBack: filter
                });
            }
        } catch (err) {
            console.error('Confirmation error:', err);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleRedo = () => {
        setImgLoaded(false);
        setNaturalCorners(null);
        setLivePreviewUrl(null);
        setLiveDetection({
            detected: false,
            state: 'searching',
            guidance: '',
            confidence: 0,
            screenQuad: null,
            lockProgress: 0
        });
        setStep(step === 'review_front' ? 'front' : 'back');
    };

    const roundedReviewPath = corners.length === 4 ? getRoundedQuadPath(corners, 0.068) : '';
    const liveQuadPath = liveDetection.screenQuad ? getRoundedQuadPath(liveDetection.screenQuad, 0.065) : '';
    const isCardLocked = liveDetection.detected && liveDetection.state === 'ready';

    return (
        <div className="fixed inset-0 scanner-viewport bg-black z-50 flex flex-col text-white select-none overflow-hidden">
            {/* ============================================================== */}
            {/* MODE 1: PERSONA-STYLE SMART CAMERA WITH LIVE AUTO-CAPTURE      */}
            {/* ============================================================== */}
            {!isReview && (
                <div className="relative w-full h-full flex flex-col bg-black overflow-hidden">
                    {/* Live Camera Feed Background */}
                    <div ref={videoWrapperRef} className="absolute inset-0 bg-black overflow-hidden">
                        {isCameraActive ? (
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full bg-gradient-to-b from-zinc-950 via-black to-zinc-950" />
                        )}

                        {/* Live Detected Card Contour (ClippingMagic-style yellow/emerald live outline) */}
                        {isCameraActive && liveQuadPath && (
                            <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
                                <path
                                    d={liveQuadPath}
                                    fill={isCardLocked ? 'rgba(16, 185, 129, 0.14)' : 'rgba(250, 204, 21, 0.08)'}
                                    stroke="#000000"
                                    strokeWidth="4"
                                    strokeOpacity="0.65"
                                />
                                <path
                                    d={liveQuadPath}
                                    fill="none"
                                    stroke={isCardLocked ? '#34d399' : '#facc15'}
                                    strokeWidth="2.5"
                                    strokeDasharray="8,6"
                                    className="marching-ants"
                                />
                            </svg>
                        )}

                        {/* Shutter flash feedback */}
                        <AnimatePresence>
                            {shutterFlash && (
                                <motion.div
                                    initial={{ opacity: 0.9 }}
                                    animate={{ opacity: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="absolute inset-0 bg-white z-50 pointer-events-none"
                                />
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Top Bar: Back + Autocaptura Toggle Pill + Switch Camera */}
                    <div className="relative z-30 flex items-center justify-between px-4 pt-4 pb-2">
                        <button
                            type="button"
                            onClick={onCancel}
                            aria-label="Volver"
                            className="w-10 h-10 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 backdrop-blur-md flex items-center justify-center text-white active:scale-95 transition"
                        >
                            <ChevronLeft size={22} />
                        </button>

                        {/* Persona-style Autocaptura Pill */}
                        <button
                            type="button"
                            onClick={() => {
                                setAutoCapture((prev) => !prev);
                                stableStreakRef.current = 0;
                            }}
                            className={`px-4 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md border flex items-center gap-2 transition active:scale-95 ${
                                autoCapture
                                    ? 'bg-zinc-900/85 border-emerald-400/40 text-white shadow-lg shadow-emerald-950/40'
                                    : 'bg-zinc-900/75 border-white/15 text-zinc-300'
                            }`}
                        >
                            <span
                                className={`w-2 h-2 rounded-full ${
                                    autoCapture
                                        ? isCardLocked
                                            ? 'bg-emerald-400 animate-ping'
                                            : 'bg-emerald-400'
                                        : 'bg-zinc-400'
                                }`}
                            />
                            <span>{autoCapture ? 'Autocaptura activada' : 'Autocaptura desactivada'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={toggleFacingMode}
                            aria-label="Cambiar cámara"
                            title="Cambiar cámara"
                            className="w-10 h-10 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 backdrop-blur-md flex items-center justify-center text-zinc-200 active:scale-95 transition"
                        >
                            <SwitchCamera size={19} />
                        </button>
                    </div>

                    {/* Center Persona Viewfinder Stage */}
                    <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-5 gap-4">
                        {/* Top Instruction Box */}
                        <div className="w-full max-w-[390px] bg-zinc-900/88 backdrop-blur-md border border-white/10 rounded-xl px-4 py-3 text-center shadow-xl">
                            <p className="text-[13.5px] sm:text-sm font-medium text-white leading-snug">
                                {isCameraActive && liveDetection.guidance
                                    ? liveDetection.guidance
                                    : step === 'front'
                                        ? 'Haz una foto nítida de la parte frontal de tu documento de identidad.'
                                        : 'Haz una foto nítida de la parte trasera de tu documento de identidad.'}
                            </p>
                            {autoCapture && liveDetection.lockProgress > 0 && (
                                <div className="mt-2 h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-emerald-400 transition-all duration-150"
                                        style={{ width: `${liveDetection.lockProgress}%` }}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Persona Card Viewfinder Container (Transparent Window + Attached White Footer) */}
                        <div
                            className={`w-full max-w-[390px] rounded-2xl overflow-hidden transition-all duration-200 border-[3px] shadow-[0_0_0_9999px_rgba(0,0,0,0.68)] ${
                                isCardLocked
                                    ? 'border-emerald-400 shadow-[0_0_28px_rgba(52,211,153,0.45),0_0_0_9999px_rgba(0,0,0,0.68)]'
                                    : liveDetection.detected
                                        ? 'border-amber-300'
                                        : 'border-white'
                            }`}
                        >
                            {/* Transparent ID-1 Camera Window */}
                            <div
                                ref={guideFrameRef}
                                className="relative w-full aspect-[1.586/1] bg-transparent overflow-hidden"
                            >
                                {/* 4 Crisp Inner Corner Brackets */}
                                <div className={`absolute top-3 left-3 w-5 h-5 border-t-[2.5px] border-l-[2.5px] rounded-tl-md transition-colors ${isCardLocked ? 'border-emerald-400' : 'border-white'}`} />
                                <div className={`absolute top-3 right-3 w-5 h-5 border-t-[2.5px] border-r-[2.5px] rounded-tr-md transition-colors ${isCardLocked ? 'border-emerald-400' : 'border-white'}`} />
                                <div className={`absolute bottom-3 left-3 w-5 h-5 border-b-[2.5px] border-l-[2.5px] rounded-bl-md transition-colors ${isCardLocked ? 'border-emerald-400' : 'border-white'}`} />
                                <div className={`absolute bottom-3 right-3 w-5 h-5 border-b-[2.5px] border-r-[2.5px] rounded-br-md transition-colors ${isCardLocked ? 'border-emerald-400' : 'border-white'}`} />

                                {/* Anverso / Reverso Visual Silhouette Guide */}
                                {isCameraActive ? (
                                    step === 'front' ? (
                                        <FrontCardGuideSvg locked={isCardLocked} />
                                    ) : (
                                        <BackCardGuideSvg locked={isCardLocked} />
                                    )
                                ) : (
                                    <div className="absolute inset-0 bg-zinc-950/90 flex flex-col items-center justify-center p-4 text-center gap-3">
                                        <Upload size={28} className="text-sky-400" />
                                        <p className="text-xs text-zinc-300 max-w-[260px]">
                                            {cameraError || 'Sube una foto de tu DNI o abre la cámara del dispositivo.'}
                                        </p>
                                        <div className="flex flex-wrap items-center justify-center gap-2">
                                            {isNative && (
                                                <button
                                                    type="button"
                                                    onClick={captureNativePhoto}
                                                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5"
                                                >
                                                    <CameraIcon size={14} /> Cámara Nativa
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={pickFromGallery}
                                                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 border border-white/15"
                                            >
                                                <ImageIcon size={14} /> Elegir Foto
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Persona-Style Attached White Bottom Strip */}
                            <div className="bg-[#eff1f5] text-slate-900 px-4 py-3 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <MiniCardIcon side={currentSide} />
                                    <div className="min-w-0">
                                        <p className="text-[13px] sm:text-sm font-semibold text-slate-900 leading-tight">
                                            {step === 'front'
                                                ? 'Anverso del Documento de Identidad'
                                                : 'Reverso del Documento de Identidad'}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            {step === 'front' ? 'Paso 1 de 2 • Cara frontal' : 'Paso 2 de 2 • Cara trasera'}
                                        </p>
                                    </div>
                                </div>
                                {isCameraActive && (
                                    <span
                                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                            isCardLocked
                                                ? 'bg-emerald-600 text-white'
                                                : liveDetection.detected
                                                    ? 'bg-amber-500/20 text-amber-800'
                                                    : 'bg-slate-200 text-slate-600'
                                        }`}
                                    >
                                        {isCardLocked ? 'Listo' : liveDetection.detected ? 'Ajusta' : 'Enfoca'}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Persona-style Sugerencias de captura button */}
                        <button
                            type="button"
                            onClick={() => setShowTips(true)}
                            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/90 hover:text-white px-3 py-1.5 rounded-full hover:bg-white/10 transition"
                        >
                            <Info size={16} />
                            <span>Sugerencias de captura</span>
                        </button>
                    </div>

                    {/* Bottom Controls: Gallery | Shutter Button | Flash Torch */}
                    <div className="relative z-30 px-6 pb-7 pt-3 flex items-center justify-between max-w-md w-full mx-auto">
                        {/* Gallery Upload */}
                        <button
                            type="button"
                            onClick={pickFromGallery}
                            className="w-12 h-12 rounded-2xl bg-zinc-900/80 hover:bg-zinc-800 border border-white/15 backdrop-blur-md flex flex-col items-center justify-center text-white active:scale-95 transition"
                            title="Subir foto desde galería"
                            aria-label="Subir foto desde galería"
                        >
                            <ImageIcon size={20} />
                        </button>

                        {/* Persona Circular Shutter Button (always tappable for instant manual shot) */}
                        <button
                            type="button"
                            onClick={isCameraActive ? captureWebVideo : isNative ? captureNativePhoto : pickFromGallery}
                            aria-label="Tomar foto"
                            title="Tomar foto ahora"
                            className={`relative w-[72px] h-[72px] rounded-full flex items-center justify-center transition-transform active:scale-90 ${
                                autoCapture && !isCardLocked ? 'opacity-90' : 'opacity-100'
                            }`}
                        >
                            {/* Outer ring */}
                            <span
                                className={`absolute inset-0 rounded-full border-[3.5px] transition-colors ${
                                    isCardLocked ? 'border-emerald-400' : 'border-white'
                                }`}
                            />
                            {/* Inner white disc */}
                            <span className="w-[56px] h-[56px] rounded-full bg-white shadow-xl flex items-center justify-center">
                                {!isCameraActive && <CameraIcon size={24} className="text-slate-900" />}
                            </span>
                        </button>

                        {/* Flash / Torch Toggle (⚡) */}
                        <button
                            type="button"
                            onClick={torchSupported ? toggleTorch : isNative ? captureNativePhoto : () => setShowTips(true)}
                            className={`w-12 h-12 rounded-2xl border backdrop-blur-md flex items-center justify-center active:scale-95 transition ${
                                torchOn
                                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/30'
                                    : torchSupported
                                        ? 'bg-zinc-900/80 hover:bg-zinc-800 text-white border-white/15'
                                        : 'bg-zinc-900/50 text-zinc-400 border-white/10'
                            }`}
                            title={torchSupported ? (torchOn ? 'Apagar flash' : 'Encender flash') : 'Flash disponible en cámara móvil'}
                            aria-label={torchOn ? 'Apagar flash' : 'Encender flash'}
                        >
                            {torchOn ? <Zap size={21} fill="currentColor" /> : torchSupported ? <Zap size={21} /> : <ZapOff size={19} />}
                        </button>

                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleWebUpload}
                        />
                    </div>

                    {/* Capture Tips Sheet */}
                    <AnimatePresence>
                        {showTips && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setShowTips(false)}
                                className="absolute inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4"
                            >
                                <motion.div
                                    initial={{ y: 40, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    exit={{ y: 40, opacity: 0 }}
                                    onClick={(e) => e.stopPropagation()}
                                    className="w-full max-w-sm bg-zinc-900 border border-white/15 rounded-3xl p-6 space-y-4 shadow-2xl"
                                >
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                                            <Info size={18} className="text-sky-400" />
                                            Sugerencias de captura
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={() => setShowTips(false)}
                                            className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400"
                                        >
                                            <X size={18} />
                                        </button>
                                    </div>
                                    <ul className="space-y-2.5 text-xs text-zinc-300 leading-relaxed">
                                        <li className="flex gap-2.5">
                                            <span className="text-emerald-400 font-bold">1.</span>
                                            <span>Apoya el DNI sobre una <strong>mesa o superficie lisa</strong> que contraste con el color del carné (madera, escritorio oscuro o mantel).</span>
                                        </li>
                                        <li className="flex gap-2.5">
                                            <span className="text-emerald-400 font-bold">2.</span>
                                            <span>Deja visibles las <strong>4 esquinas redondeadas</strong> dentro del recuadro para que el recorte inteligente elimine el 100% del fondo.</span>
                                        </li>
                                        <li className="flex gap-2.5">
                                            <span className="text-emerald-400 font-bold">3.</span>
                                            <span>Evita reflejos directos sobre el plástico o el holograma; inclina suavemente el teléfono si brilla demasiado.</span>
                                        </li>
                                        <li className="flex gap-2.5">
                                            <span className="text-emerald-400 font-bold">4.</span>
                                            <span>Puedes activar o pausar la <strong>Autocaptura</strong> arriba o presionar el botón blanco en cualquier momento.</span>
                                        </li>
                                    </ul>
                                    <button
                                        type="button"
                                        onClick={() => setShowTips(false)}
                                        className="w-full py-3 rounded-xl bg-white text-slate-950 font-bold text-sm hover:bg-zinc-200 transition"
                                    >
                                        Entendido
                                    </button>
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}

            {/* ============================================================== */}
            {/* MODE 2: CLIPPINGMAGIC-STYLE SMART CUTOUT & SPLIT PREVIEW       */}
            {/* ============================================================== */}
            {isReview && (
                <div
                    className="flex-1 flex flex-col bg-slate-950 overflow-hidden touch-none"
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                >
                    {/* Header */}
                    <header className="px-4 sm:px-6 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-black/50">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h2 className="font-bold text-base sm:text-lg text-white truncate">
                                    {step === 'review_front' ? 'Recorte Inteligente • Anverso' : 'Recorte Inteligente • Reverso'}
                                </h2>
                                {detectionMeta.success && (
                                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                        <Check size={11} /> Detectado {Math.round((detectionMeta.confidence || 0.9) * 100)}%
                                    </span>
                                )}
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">
                                Borde redondeado automático estilo ClippingMagic • Arrastra una esquina si deseas afinar
                            </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={handleRedo}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-slate-200 flex items-center gap-1.5 border border-white/10"
                            >
                                <RefreshCw size={13} /> Repetir
                            </button>
                        </div>
                    </header>

                    {/* Mobile View Mode Tabs (Original + marcas | Vista previa | Ambos) */}
                    <div className="lg:hidden px-4 pt-2.5 flex items-center gap-1.5">
                        {[
                            { id: 'split', label: 'Comparar (2x)' },
                            { id: 'crop', label: 'Original + marcas' },
                            { id: 'preview', label: 'Vista previa' }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setMobileReviewTab(tab.id)}
                                className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                                    mobileReviewTab === tab.id
                                        ? 'bg-blue-600 text-white border-blue-400'
                                        : 'bg-slate-900 text-slate-400 border-white/10'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Split Workspace: LEFT Original + marcas | RIGHT Vista previa sin fondo */}
                    <div className="flex-1 flex flex-col lg:flex-row gap-3 lg:gap-5 p-3 sm:p-5 overflow-hidden min-h-0">
                        {/* LEFT PANEL: Original + ClippingMagic Yellow/Black Dashed Contour */}
                        <div
                            className={`flex-[1.25] flex flex-col min-h-0 ${
                                mobileReviewTab === 'preview' ? 'hidden lg:flex' : 'flex'
                            }`}
                        >
                            <div className="flex items-center justify-between mb-1.5 px-1">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                                    Original + marcas
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                    <button
                                        type="button"
                                        onClick={handleAutoDetect}
                                        disabled={isProcessing || aiLoading}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 flex items-center gap-1 transition"
                                        title="Detectar automáticamente el borde del DNI"
                                    >
                                        <Wand2 size={12} /> Auto-Detectar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleRunOnWebRemoveBg}
                                        disabled={aiLoading || isProcessing}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 border border-pink-400/40 flex items-center gap-1 transition"
                                        title="IA local BEN2 para fondos difíciles"
                                    >
                                        <Sparkles size={12} /> IA BEN2
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleRotate}
                                        disabled={isProcessing || aiLoading}
                                        className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-300 hover:text-white bg-white/5 border border-white/10 flex items-center gap-1"
                                        title="Girar 90°"
                                    >
                                        <RotateCw size={12} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleResetGuide}
                                        className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-300 hover:text-white bg-white/5 border border-white/10 flex items-center gap-1"
                                        title="Centrar marco"
                                    >
                                        <Maximize2 size={12} />
                                    </button>
                                </div>
                            </div>

                            <div
                                ref={reviewContainerRef}
                                className="flex-1 relative flex items-center justify-center checkerboard-bg-dark rounded-2xl overflow-hidden border border-white/15 shadow-2xl min-h-[200px]"
                            >
                                <img
                                    ref={reviewImgRef}
                                    src={rawImages[currentSide]}
                                    className={`max-w-full max-h-full object-contain pointer-events-none transition-opacity duration-200 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                                    alt="Original capturado"
                                    onLoad={syncCornersToUI}
                                />

                                {aiError && !aiLoading && (
                                    <div role="alert" className="absolute top-3 left-3 right-3 z-30 bg-rose-950/95 border border-rose-500/40 text-rose-100 rounded-xl px-3 py-2 shadow-xl flex items-center justify-between gap-2 text-[11px]">
                                        <span>{aiError}</span>
                                        <button type="button" onClick={() => setAiError(null)} className="p-1 hover:bg-white/10 rounded">
                                            <X size={13} />
                                        </button>
                                    </div>
                                )}

                                {/* Dimming Mask + ClippingMagic Yellow/Black Marching Ants Rounded Contour */}
                                <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
                                    <defs>
                                        <mask id="scanner-dni-rounded-mask">
                                            <rect width="100%" height="100%" fill="white" />
                                            {roundedReviewPath && <path d={roundedReviewPath} fill="black" />}
                                        </mask>
                                    </defs>

                                    <rect
                                        width="100%"
                                        height="100%"
                                        fill="rgba(0,0,0,0.52)"
                                        mask="url(#scanner-dni-rounded-mask)"
                                    />

                                    {roundedReviewPath && (
                                        <>
                                            <path
                                                d={roundedReviewPath}
                                                fill="none"
                                                stroke="#000000"
                                                strokeWidth="3.5"
                                            />
                                            <path
                                                d={roundedReviewPath}
                                                fill="none"
                                                stroke="#facc15"
                                                strokeWidth="2.4"
                                                strokeDasharray="6,6"
                                                className="marching-ants"
                                            />
                                        </>
                                    )}
                                </svg>

                                {/* Touch-friendly Precision Corner Handles */}
                                {corners.map((corner, i) => (
                                    <div
                                        key={i}
                                        onPointerDown={handlePointerDown(i)}
                                        style={{ left: corner.x, top: corner.y }}
                                        className={`absolute w-10 h-10 -ml-5 -mt-5 rounded-full border-[3px] border-white shadow-[0_0_16px_rgba(250,204,21,0.85)] cursor-grab active:cursor-grabbing pointer-events-auto flex items-center justify-center transition-transform z-20 ${
                                            dragging === i ? 'scale-125 bg-amber-400' : 'bg-blue-600/90 hover:scale-110'
                                        }`}
                                    >
                                        <div className="w-2 h-2 bg-white rounded-full pointer-events-none" />
                                    </div>
                                ))}

                                {/* Precision Magnifier (Lupa) */}
                                {dragging !== null && corners[dragging] && (
                                    <div
                                        style={{
                                            left: Math.max(66, Math.min(corners[dragging].x, (reviewContainerRef.current?.clientWidth || 300) - 66)),
                                            top: corners[dragging].y > 136 ? corners[dragging].y - 118 : corners[dragging].y + 36
                                        }}
                                        className="absolute -translate-x-1/2 pointer-events-none z-40 flex flex-col items-center"
                                    >
                                        <div className="w-28 h-28 rounded-full border-4 border-amber-400 bg-black shadow-2xl overflow-hidden">
                                            <canvas ref={loupeCanvasRef} width={112} height={112} className="w-full h-full" />
                                        </div>
                                        <div className="mt-1 px-2 py-0.5 bg-amber-400 text-slate-950 text-[9px] font-black rounded-full uppercase">
                                            Esquina {dragging === 0 ? 'Sup-Izq' : dragging === 1 ? 'Sup-Der' : dragging === 2 ? 'Inf-Der' : 'Inf-Izq'}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* RIGHT PANEL: ClippingMagic Transparent Checkerboard Preview + Controls */}
                        <div
                            className={`flex-1 flex flex-col bg-slate-900/85 rounded-2xl border border-white/10 p-3.5 sm:p-5 justify-between gap-3 overflow-y-auto min-h-0 ${
                                mobileReviewTab === 'crop' ? 'hidden lg:flex' : 'flex'
                            }`}
                        >
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                        <Sparkles size={13} className="text-emerald-400" /> Vista previa sin fondo
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        {livePreviewUrl && (
                                            <button
                                                type="button"
                                                onClick={() => downloadCardPNG(livePreviewUrl, `DNI-${currentSide === 'front' ? 'Anverso' : 'Reverso'}.png`)}
                                                className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white/10 hover:bg-white/20 text-white flex items-center gap-1 transition"
                                                title="Descargar recorte PNG transparente"
                                            >
                                                <Download size={11} /> PNG
                                            </button>
                                        )}
                                        <span className="text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                                            1028 × 648 px
                                        </span>
                                    </div>
                                </div>

                                {/* Transparent Checkerboard Preview (like ClippingMagic right pane) */}
                                <div className="aspect-[1.586/1] checkerboard-bg rounded-2xl overflow-hidden border border-white/15 flex items-center justify-center p-3 shadow-inner relative">
                                    {livePreviewUrl ? (
                                        <img
                                            src={livePreviewUrl}
                                            className="w-full h-full object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.28)]"
                                            alt="Vista previa DNI recortado sin fondo"
                                        />
                                    ) : (
                                        <RefreshCw size={24} className="text-slate-500 animate-spin" />
                                    )}
                                </div>

                                {/* Clean Edge Margin Slider (eliminates any 1-2px desk edge bleed) */}
                                <div className="flex items-center justify-between gap-3 bg-slate-950/60 border border-white/5 rounded-xl px-3 py-2">
                                    <span className="text-[11px] font-semibold text-slate-300 whitespace-nowrap">
                                        Limpieza de borde
                                    </span>
                                    <input
                                        type="range"
                                        min={0}
                                        max={8}
                                        step={1}
                                        value={contractPx}
                                        onChange={(e) => setContractPx(Number(e.target.value))}
                                        className="flex-1 accent-blue-500 cursor-pointer"
                                    />
                                    <span className="text-[11px] font-mono text-sky-300 w-9 text-right">
                                        {contractPx}px
                                    </span>
                                </div>
                            </div>

                            {/* Filter Chips */}
                            <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                                    Acabado del Documento
                                </label>
                                <div className="grid grid-cols-2 gap-1.5">
                                    {FILTERS.map((f) => {
                                        const Icon = f.icon;
                                        const isSel = filter === f.id;
                                        return (
                                            <button
                                                key={f.id}
                                                type="button"
                                                onClick={() => setFilter(f.id)}
                                                className={`p-2 rounded-xl border text-left text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                                                    isSel
                                                        ? 'border-blue-500 bg-blue-600/25 text-white shadow'
                                                        : 'border-white/5 bg-slate-800/40 text-slate-400 hover:text-white'
                                                }`}
                                            >
                                                <Icon size={13} className={isSel ? 'text-sky-400 shrink-0' : 'shrink-0'} />
                                                <span className="truncate">{f.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Confirm Action */}
                            <button
                                type="button"
                                onClick={confirmStep}
                                disabled={isProcessing || aiLoading}
                                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white rounded-2xl font-bold text-sm sm:text-base shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {isProcessing ? <RefreshCw size={18} className="animate-spin" /> : <Check size={18} />}
                                {step === 'review_front' ? 'Continuar al Reverso' : 'Finalizar Escaneo'}
                                <ArrowRight size={17} />
                            </button>
                        </div>
                    </div>

                    {/* runonweb AI Loading Modal */}
                    {aiLoading && (
                        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[90] flex items-center justify-center p-6">
                            <div className="bg-slate-900 border border-purple-500/40 p-7 rounded-3xl max-w-sm w-full text-center space-y-5 shadow-2xl">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-600 to-purple-600 flex items-center justify-center mx-auto shadow-xl animate-pulse">
                                    <Sparkles size={28} className="text-white" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-white mb-1">IA Local BEN2 (Sin Servidores)</h3>
                                    <p className="text-xs text-slate-400 leading-relaxed">{aiStatus}</p>
                                </div>
                                {aiProgress > 0 && (
                                    <div className="space-y-1">
                                        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                                            <div
                                                className="bg-gradient-to-r from-pink-500 to-purple-500 h-full transition-all duration-300"
                                                style={{ width: `${aiProgress}%` }}
                                            />
                                        </div>
                                        <span className="text-[10px] text-purple-300 font-bold block">{aiProgress}%</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Scanner;

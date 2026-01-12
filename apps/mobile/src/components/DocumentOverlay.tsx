/**
 * DocumentOverlay.tsx
 * 
 * Tespit edilen belge köşelerini görselleştiren overlay bileşeni.
 * Kamera görüntüsü üzerine yerleştirilir.
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    useAnimatedProps,
    withTiming,
    withSpring,
    Easing,
} from 'react-native-reanimated';
import Svg, { Polygon, Circle, Line } from 'react-native-svg';

// ==========================================
// TYPES
// ==========================================

export interface Point {
    x: number;
    y: number;
}

export interface DocumentOverlayProps {
    /** Tespit edilen 4 köşe [topLeft, topRight, bottomRight, bottomLeft] */
    corners: Point[] | null;
    /** Overlay boyutları (kamera preview boyutu) */
    width: number;
    height: number;
    /** Görüntü boyutları (analiz edilen görüntü) */
    imageWidth?: number;
    imageHeight?: number;
    /** Dörtgen çizgi rengi */
    strokeColor?: string;
    /** Dörtgen çizgi kalınlığı */
    strokeWidth?: number;
    /** Köşe nokta rengi */
    cornerColor?: string;
    /** Köşe nokta boyutu */
    cornerRadius?: number;
    /** Belge tespit edildiğinde renk */
    detectedColor?: string;
    /** Animasyon süresi (ms) */
    animationDuration?: number;
    /** Güven skoru (0-1) */
    confidence?: number;
}

// ==========================================
// ANIMATED SVG COMPONENTS
// ==========================================

const AnimatedPolygon = Animated.createAnimatedComponent(Polygon);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function DocumentOverlay({
    corners,
    width,
    height,
    imageWidth = width,
    imageHeight = height,
    strokeColor = '#4f46e5',
    strokeWidth = 3,
    cornerColor = '#22c55e',
    cornerRadius = 8,
    detectedColor = '#22c55e',
    animationDuration = 200,
    confidence = 0,
}: DocumentOverlayProps) {
    // Animated values
    const opacity = useSharedValue(0);
    const scale = useSharedValue(0.95);

    // Köşe pozisyonları
    const corner0X = useSharedValue(0);
    const corner0Y = useSharedValue(0);
    const corner1X = useSharedValue(0);
    const corner1Y = useSharedValue(0);
    const corner2X = useSharedValue(0);
    const corner2Y = useSharedValue(0);
    const corner3X = useSharedValue(0);
    const corner3Y = useSharedValue(0);

    // Koordinat dönüşümü (görüntü -> ekran)
    const scaleX = width / imageWidth;
    const scaleY = height / imageHeight;

    // ==========================================
    // UPDATE CORNERS
    // ==========================================

    useEffect(() => {
        if (corners && corners.length === 4) {
            // Fade in ve scale up
            opacity.value = withTiming(1, { duration: animationDuration });
            scale.value = withSpring(1, { damping: 15, stiffness: 150 });

            // Köşe pozisyonlarını güncelle
            const timingConfig = {
                duration: animationDuration,
                easing: Easing.out(Easing.cubic)
            };

            corner0X.value = withTiming(corners[0].x * scaleX, timingConfig);
            corner0Y.value = withTiming(corners[0].y * scaleY, timingConfig);
            corner1X.value = withTiming(corners[1].x * scaleX, timingConfig);
            corner1Y.value = withTiming(corners[1].y * scaleY, timingConfig);
            corner2X.value = withTiming(corners[2].x * scaleX, timingConfig);
            corner2Y.value = withTiming(corners[2].y * scaleY, timingConfig);
            corner3X.value = withTiming(corners[3].x * scaleX, timingConfig);
            corner3Y.value = withTiming(corners[3].y * scaleY, timingConfig);
        } else {
            // Fade out
            opacity.value = withTiming(0.3, { duration: animationDuration });
            scale.value = withTiming(0.95, { duration: animationDuration });
        }
    }, [corners, scaleX, scaleY, animationDuration]);

    // ==========================================
    // ANIMATED STYLES
    // ==========================================

    const containerStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
        transform: [{ scale: scale.value }],
    }));

    // ==========================================
    // RENDER STATIC GUIDE (no detection)
    // ==========================================

    if (!corners || corners.length !== 4) {
        return (
            <View style={[styles.container, { width, height }]} pointerEvents="none">
                {/* Statik kılavuz çerçeve */}
                <View style={styles.guideFrame}>
                    <View style={[styles.corner, styles.cornerTL, { borderColor: strokeColor }]} />
                    <View style={[styles.corner, styles.cornerTR, { borderColor: strokeColor }]} />
                    <View style={[styles.corner, styles.cornerBL, { borderColor: strokeColor }]} />
                    <View style={[styles.corner, styles.cornerBR, { borderColor: strokeColor }]} />
                </View>
            </View>
        );
    }

    // ==========================================
    // RENDER DETECTED DOCUMENT
    // ==========================================

    // Aktif renk (güvene göre)
    const activeColor = confidence > 0.7 ? detectedColor :
        confidence > 0.4 ? '#fbbf24' : strokeColor;

    // Köşe koordinatları (scaled)
    const scaledCorners = corners.map(c => ({
        x: c.x * scaleX,
        y: c.y * scaleY,
    }));

    const pointsString = scaledCorners.map(c => `${c.x},${c.y}`).join(' ');

    return (
        <Animated.View
            style={[styles.container, { width, height }, containerStyle]}
            pointerEvents="none"
        >
            <Svg width={width} height={height} style={styles.svg}>
                {/* Ana dörtgen */}
                <Polygon
                    points={pointsString}
                    fill="rgba(79, 70, 229, 0.1)"
                    stroke={activeColor}
                    strokeWidth={strokeWidth}
                    strokeLinejoin="round"
                />

                {/* Köşe daireleri */}
                {scaledCorners.map((corner, index) => (
                    <Circle
                        key={index}
                        cx={corner.x}
                        cy={corner.y}
                        r={cornerRadius}
                        fill={cornerColor}
                        stroke="#fff"
                        strokeWidth={2}
                    />
                ))}

                {/* Kenar okları (perspektif göstergesi) */}
                {/* Üst kenar */}
                <Line
                    x1={scaledCorners[0].x}
                    y1={scaledCorners[0].y}
                    x2={scaledCorners[1].x}
                    y2={scaledCorners[1].y}
                    stroke={activeColor}
                    strokeWidth={strokeWidth + 1}
                    strokeLinecap="round"
                />
            </Svg>

            {/* Köşe etiketleri */}
            {scaledCorners.map((corner, index) => (
                <View
                    key={`label-${index}`}
                    style={[
                        styles.cornerLabel,
                        {
                            left: corner.x - 10,
                            top: corner.y - 10,
                        },
                    ]}
                >
                    {/* Küçük nokta göstergesi */}
                </View>
            ))}
        </Animated.View>
    );
}

// ==========================================
// STYLES
// ==========================================

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GUIDE_WIDTH = SCREEN_WIDTH * 0.85;
const GUIDE_HEIGHT = GUIDE_WIDTH * 1.4;

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        left: 0,
    },
    svg: {
        position: 'absolute',
        top: 0,
        left: 0,
    },
    guideFrame: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: GUIDE_WIDTH,
        height: GUIDE_HEIGHT,
        marginLeft: -GUIDE_WIDTH / 2,
        marginTop: -GUIDE_HEIGHT / 2,
    },
    corner: {
        position: 'absolute',
        width: 40,
        height: 40,
    },
    cornerTL: {
        top: 0,
        left: 0,
        borderTopWidth: 4,
        borderLeftWidth: 4,
        borderTopLeftRadius: 8,
    },
    cornerTR: {
        top: 0,
        right: 0,
        borderTopWidth: 4,
        borderRightWidth: 4,
        borderTopRightRadius: 8,
    },
    cornerBL: {
        bottom: 0,
        left: 0,
        borderBottomWidth: 4,
        borderLeftWidth: 4,
        borderBottomLeftRadius: 8,
    },
    cornerBR: {
        bottom: 0,
        right: 0,
        borderBottomWidth: 4,
        borderRightWidth: 4,
        borderBottomRightRadius: 8,
    },
    cornerLabel: {
        position: 'absolute',
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

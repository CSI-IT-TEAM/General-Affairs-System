import { useState, useEffect, useCallback, useRef } from "react";
import {
    ChevronLeft,
    ChevronRight,
    Maximize2,
    Minimize2,
    ZoomIn,
    ZoomOut,
    RotateCw,
    RotateCcw,
    ExternalLink,
    Download,
    X,
    ImageOff,
    Loader2,
    Film,
    FileText,
    FileSpreadsheet,
    FileArchive,
    File as FileIcon,
    Play,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./ui/dialog";
import { useDialogCarouselStore } from "../../../stores/use-dialog-store";
import { cn } from "../../../lib/utils";
import {
    getAttachmentType,
    getFileExtension,
    getFileNameFromUrl,
} from "../../../lib/fileUtils";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

const getDocBadgeStyle = (ext) => {
    switch (ext) {
        case "pdf":
            return {
                Icon: FileText,
                bg: "bg-rose-500/15 border-rose-500/30 text-rose-400",
                pill: "bg-rose-500/20 text-rose-300",
            };
        case "doc":
        case "docx":
        case "rtf":
        case "odt":
            return {
                Icon: FileText,
                bg: "bg-blue-500/15 border-blue-500/30 text-blue-400",
                pill: "bg-blue-500/20 text-blue-300",
            };
        case "xls":
        case "xlsx":
        case "csv":
        case "ods":
            return {
                Icon: FileSpreadsheet,
                bg: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
                pill: "bg-emerald-500/20 text-emerald-300",
            };
        case "ppt":
        case "pptx":
        case "odp":
            return {
                Icon: FileText,
                bg: "bg-orange-500/15 border-orange-500/30 text-orange-400",
                pill: "bg-orange-500/20 text-orange-300",
            };
        case "zip":
        case "rar":
        case "7z":
            return {
                Icon: FileArchive,
                bg: "bg-amber-500/15 border-amber-500/30 text-amber-400",
                pill: "bg-amber-500/20 text-amber-300",
            };
        default:
            return {
                Icon: FileIcon,
                bg: "bg-slate-500/15 border-slate-500/30 text-slate-300",
                pill: "bg-slate-500/20 text-slate-300",
            };
    }
};

export default function CarouselDialog() {
    const open = useDialogCarouselStore((state) => state.openDialog);
    const openCarousel = useDialogCarouselStore((state) => state.triggerMenu);
    const carouselData = useDialogCarouselStore((state) => state.dataModal);
    const items = carouselData ?? [];

    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [mediaMeta, setMediaMeta] = useState({});
    const [failedItems, setFailedItems] = useState({});

    const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
    const touchStartXRef = useRef(0);
    const touchEndXRef = useRef(0);

    const resetTransform = useCallback(() => {
        setZoom(1);
        setRotation(0);
        setPan({ x: 0, y: 0 });
        setIsDragging(false);
    }, []);

    // Reset state when dialog opens or data changes
    useEffect(() => {
        if (open) {
            setCurrentIndex(0);
            setIsFullscreen(false);
            resetTransform();
            setFailedItems({});
        }
    }, [open, carouselData, resetTransform]);

    // Reset zoom/pan/rotation when switching slides
    useEffect(() => {
        resetTransform();
    }, [currentIndex, resetTransform]);

    const currentItem = items[currentIndex];
    const currentUrl = currentItem?.image || currentItem?.url || "";
    const currentType = currentItem ? getAttachmentType(currentUrl) : "image";
    const currentExt = currentItem ? getFileExtension(currentUrl) : "";
    const currentFileName = currentItem
        ? getFileNameFromUrl(currentUrl, currentItem.title || `Attachment ${currentIndex + 1}`)
        : "";
    const currentKey = currentItem ? `${currentIndex}-${currentUrl}` : "";
    const currentMeta = mediaMeta[currentKey];
    const isCurrentFailed = Boolean(failedItems[currentKey]);
    const isImage = currentType === "image";
    const isVideo = currentType === "video";
    const isPdf = currentType === "pdf";
    const isTransformed = isImage && (zoom !== 1 || rotation !== 0 || pan.x !== 0 || pan.y !== 0);

    const nextSlide = useCallback(() => {
        if (items.length <= 1) return;
        setCurrentIndex((prev) => (prev >= items.length - 1 ? 0 : prev + 1));
    }, [items.length]);

    const prevSlide = useCallback(() => {
        if (items.length <= 1) return;
        setCurrentIndex((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
    }, [items.length]);

    const handleZoomIn = useCallback(() => {
        if (!isImage) return;
        setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
    }, [isImage]);

    const handleZoomOut = useCallback(() => {
        if (!isImage) return;
        setZoom((prev) => {
            const next = Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2)));
            if (next <= 1) setPan({ x: 0, y: 0 });
            return next;
        });
    }, [isImage]);

    const handleRotate = useCallback(() => {
        if (!isImage) return;
        setRotation((prev) => (prev + 90) % 360);
    }, [isImage]);

    const handleDoubleClick = useCallback(() => {
        if (!isImage) return;
        setZoom((prev) => {
            if (prev > 1) {
                setPan({ x: 0, y: 0 });
                return 1;
            }
            return 2;
        });
    }, [isImage]);

    const handleWheel = useCallback(
        (e) => {
            if (!isImage) return;
            if (e.deltaY < 0) {
                setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
            } else {
                setZoom((prev) => {
                    const next = Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2)));
                    if (next <= 1) setPan({ x: 0, y: 0 });
                    return next;
                });
            }
        },
        [isImage]
    );

    // Pointer drag-to-pan when zoomed in (images only)
    const handleMouseDown = (e) => {
        if (!isImage || zoom <= 1) return;
        e.preventDefault();
        setIsDragging(true);
        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            panX: pan.x,
            panY: pan.y,
        };
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        setPan({
            x: dragStartRef.current.panX + dx,
            y: dragStartRef.current.panY + dy,
        });
    };

    const handleMouseUp = () => {
        if (isDragging) setIsDragging(false);
    };

    // Touch swipe handlers (disabled when zoomed in)
    const handleTouchStart = (e) => {
        if ((isImage && zoom > 1) || e.targetTouches.length !== 1) return;
        touchStartXRef.current = e.targetTouches[0].clientX;
        touchEndXRef.current = 0;
    };

    const handleTouchMove = (e) => {
        if ((isImage && zoom > 1) || e.targetTouches.length !== 1) return;
        touchEndXRef.current = e.targetTouches[0].clientX;
    };

    const handleTouchEnd = () => {
        if ((isImage && zoom > 1) || !touchStartXRef.current || !touchEndXRef.current) return;
        const distance = touchStartXRef.current - touchEndXRef.current;
        if (distance > 50) {
            nextSlide();
        } else if (distance < -50) {
            prevSlide();
        }
        touchStartXRef.current = 0;
        touchEndXRef.current = 0;
    };

    // Global keyboard shortcuts while open
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                prevSlide();
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                nextSlide();
            } else if (isImage && (e.key === "+" || e.key === "=")) {
                e.preventDefault();
                handleZoomIn();
            } else if (isImage && e.key === "-") {
                e.preventDefault();
                handleZoomOut();
            } else if (isImage && e.key === "0") {
                e.preventDefault();
                resetTransform();
            } else if (isImage && (e.key === "r" || e.key === "R")) {
                e.preventDefault();
                handleRotate();
            } else if (e.key === "f" || e.key === "F") {
                e.preventDefault();
                setIsFullscreen((prev) => !prev);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, isImage, prevSlide, nextSlide, handleZoomIn, handleZoomOut, resetTransform, handleRotate]);

    const typeBadgeText = isVideo
        ? `VIDEO${currentExt ? ` · ${currentExt.toUpperCase()}` : ""}`
        : isPdf
          ? "PDF"
          : isImage
            ? currentExt
              ? currentExt.toUpperCase()
              : "IMAGE"
            : currentExt
              ? currentExt.toUpperCase()
              : "FILE";

    const docStyle = getDocBadgeStyle(currentExt);
    const DocIcon = docStyle.Icon;

    return (
        <Dialog open={open} onOpenChange={openCarousel}>
            <DialogContent
                overlayClassName="z-[1000] bg-black/85 backdrop-blur-xs"
                hideCloseButton
                className={cn(
                    "z-[1001] p-0 gap-0 border-neutral-800 bg-neutral-950 text-white shadow-2xl overflow-hidden flex flex-col",
                    isFullscreen
                        ? "w-screen max-w-[100vw] h-screen max-h-[100vh] rounded-none sm:rounded-none border-0"
                        : "w-[92vw] max-w-[92vw] h-[88vh] max-h-[88vh] rounded-xl"
                )}
            >
                <DialogTitle className="sr-only">Attachment Viewer</DialogTitle>
                <DialogDescription className="sr-only">
                    Preview attached images, videos, and documents.
                </DialogDescription>

                {/* Top Toolbar */}
                <div className="flex items-center justify-between gap-2 px-3 sm:px-4 h-12 shrink-0 bg-neutral-900/95 border-b border-white/10 select-none z-20">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/10 text-white tabular-nums shrink-0">
                            {items.length > 0 ? `${currentIndex + 1} / ${items.length}` : "0 / 0"}
                        </span>
                        {currentItem && (
                            <span
                                className={cn(
                                    "inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase shrink-0",
                                    isVideo
                                        ? "bg-violet-500/20 text-violet-300"
                                        : isImage
                                          ? "bg-sky-500/20 text-sky-300"
                                          : docStyle.pill
                                )}
                            >
                                {typeBadgeText}
                            </span>
                        )}
                        {currentFileName && (
                            <span
                                className="hidden md:inline-block text-xs text-neutral-300 truncate max-w-[260px] lg:max-w-[400px]"
                                title={currentFileName}
                            >
                                {currentFileName}
                            </span>
                        )}
                        {currentMeta && !isCurrentFailed && (
                            <span className="hidden sm:inline-flex items-center text-xs text-neutral-400 tabular-nums shrink-0">
                                {currentMeta.width} × {currentMeta.height}
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                        {isImage && (
                            <>
                                <button
                                    type="button"
                                    onClick={handleZoomOut}
                                    disabled={zoom <= MIN_ZOOM || isCurrentFailed}
                                    title="Zoom out (-)"
                                    aria-label="Zoom out"
                                    className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                                >
                                    <ZoomOut className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={resetTransform}
                                    disabled={!isTransformed}
                                    title="Reset zoom & position (0)"
                                    className="min-w-[52px] px-1.5 py-1 rounded-lg text-xs font-semibold text-neutral-200 hover:text-white hover:bg-white/10 disabled:opacity-60 tabular-nums transition-colors"
                                >
                                    {Math.round(zoom * 100)}%
                                </button>
                                <button
                                    type="button"
                                    onClick={handleZoomIn}
                                    disabled={zoom >= MAX_ZOOM || isCurrentFailed}
                                    title="Zoom in (+)"
                                    aria-label="Zoom in"
                                    className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                                >
                                    <ZoomIn className="w-4 h-4" />
                                </button>

                                <div className="w-px h-4 bg-white/15 mx-1" />

                                <button
                                    type="button"
                                    onClick={handleRotate}
                                    disabled={isCurrentFailed}
                                    title="Rotate 90° (R)"
                                    aria-label="Rotate image"
                                    className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                                >
                                    <RotateCw className="w-4 h-4" />
                                </button>
                                {isTransformed && (
                                    <button
                                        type="button"
                                        onClick={resetTransform}
                                        title="Fit to screen (0)"
                                        aria-label="Reset view"
                                        className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                                    >
                                        <RotateCcw className="w-4 h-4" />
                                    </button>
                                )}
                                <div className="w-px h-4 bg-white/15 mx-1" />
                            </>
                        )}

                        <button
                            type="button"
                            onClick={() => setIsFullscreen((prev) => !prev)}
                            title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
                            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                            className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                        >
                            {isFullscreen ? (
                                <Minimize2 className="w-4 h-4" />
                            ) : (
                                <Maximize2 className="w-4 h-4" />
                            )}
                        </button>
                        {currentUrl && (
                            <>
                                <a
                                    href={currentUrl}
                                    download={currentFileName}
                                    title="Download file"
                                    aria-label="Download file"
                                    className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                                >
                                    <Download className="w-4 h-4" />
                                </a>
                                <a
                                    href={currentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Open in new tab"
                                    aria-label="Open in new tab"
                                    className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                                >
                                    <ExternalLink className="w-4 h-4" />
                                </a>
                            </>
                        )}

                        <div className="w-px h-4 bg-white/15 mx-1" />

                        <button
                            type="button"
                            onClick={openCarousel}
                            title="Close (Esc)"
                            aria-label="Close"
                            className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-rose-500/80 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Main Preview Stage */}
                <div
                    className={cn(
                        "relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden bg-neutral-950 p-4 sm:p-6",
                        isImage && (zoom > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in")
                    )}
                    onWheel={handleWheel}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                >
                    {currentItem && isImage && (
                        <>
                            {!currentMeta && !isCurrentFailed && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <Loader2 className="w-7 h-7 text-neutral-400 animate-spin" />
                                </div>
                            )}

                            {isCurrentFailed ? (
                                <div className="flex flex-col items-center justify-center gap-3 text-neutral-400">
                                    <ImageOff className="w-10 h-10 text-neutral-500" />
                                    <p className="text-sm">Failed to load image</p>
                                    <div className="flex items-center gap-2">
                                        <a
                                            href={currentUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
                                        >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                            Open in new tab
                                        </a>
                                        <a
                                            href={currentUrl}
                                            download={currentFileName}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            Download
                                        </a>
                                    </div>
                                </div>
                            ) : (
                                <img
                                    key={currentKey}
                                    src={currentUrl}
                                    alt={currentFileName}
                                    draggable={false}
                                    onDoubleClick={handleDoubleClick}
                                    onLoad={(e) => {
                                        const { naturalWidth, naturalHeight } = e.currentTarget;
                                        setMediaMeta((prev) => ({
                                            ...prev,
                                            [currentKey]: {
                                                width: naturalWidth,
                                                height: naturalHeight,
                                            },
                                        }));
                                    }}
                                    onError={() => {
                                        setFailedItems((prev) => ({
                                            ...prev,
                                            [currentKey]: true,
                                        }));
                                    }}
                                    style={{
                                        transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`,
                                    }}
                                    className={cn(
                                        "w-auto h-auto max-w-full max-h-full object-contain select-none rounded-sm shadow-2xl",
                                        isDragging ? "transition-none" : "transition-transform duration-200 ease-out"
                                    )}
                                />
                            )}
                        </>
                    )}

                    {currentItem && isVideo && (
                        <>
                            {!currentMeta && !isCurrentFailed && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <Loader2 className="w-7 h-7 text-neutral-400 animate-spin" />
                                </div>
                            )}

                            {isCurrentFailed ? (
                                <div className="flex flex-col items-center justify-center gap-4 max-w-md text-center p-6 rounded-2xl bg-neutral-900/90 border border-white/10 shadow-xl">
                                    <div className="w-14 h-14 rounded-2xl bg-violet-500/15 border border-violet-500/30 text-violet-400 flex items-center justify-center">
                                        <Film className="w-7 h-7" />
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-sm font-semibold text-white break-all">{currentFileName}</p>
                                        <p className="text-xs text-neutral-400">
                                            Your browser cannot play this video codec ({currentExt.toUpperCase() || "VIDEO"}) directly. Please download or open it in a new tab.
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <a
                                            href={currentUrl}
                                            download={currentFileName}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white transition-colors"
                                        >
                                            <Download className="w-4 h-4" />
                                            Download Video
                                        </a>
                                        <a
                                            href={currentUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
                                        >
                                            <ExternalLink className="w-4 h-4" />
                                            Open in New Tab
                                        </a>
                                    </div>
                                </div>
                            ) : (
                                <video
                                    key={currentKey}
                                    src={currentUrl}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    onLoadedMetadata={(e) => {
                                        const { videoWidth, videoHeight } = e.currentTarget;
                                        setMediaMeta((prev) => ({
                                            ...prev,
                                            [currentKey]: {
                                                width: videoWidth,
                                                height: videoHeight,
                                            },
                                        }));
                                    }}
                                    onError={() => {
                                        setFailedItems((prev) => ({
                                            ...prev,
                                            [currentKey]: true,
                                        }));
                                    }}
                                    className="w-auto h-auto max-w-full max-h-full object-contain rounded-lg shadow-2xl bg-black focus:outline-none"
                                />
                            )}
                        </>
                    )}

                    {currentItem && isPdf && (
                        <iframe
                            key={currentKey}
                            src={currentUrl}
                            title={currentFileName}
                            className="w-full h-full rounded-lg bg-white border border-white/10 shadow-2xl"
                        />
                    )}

                    {currentItem && !isImage && !isVideo && !isPdf && (
                        <div className="flex flex-col items-center justify-center gap-4 max-w-md w-full text-center p-8 rounded-2xl bg-neutral-900/90 border border-white/10 shadow-2xl">
                            <div
                                className={cn(
                                    "w-16 h-16 rounded-2xl border flex items-center justify-center",
                                    docStyle.bg
                                )}
                            >
                                <DocIcon className="w-8 h-8" />
                            </div>
                            <div className="space-y-1.5 min-w-0 w-full">
                                <span
                                    className={cn(
                                        "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider",
                                        docStyle.pill
                                    )}
                                >
                                    {currentExt ? `${currentExt.toUpperCase()} File` : "Document"}
                                </span>
                                <p className="text-sm font-semibold text-white break-all">{currentFileName}</p>
                                <p className="text-xs text-neutral-400">
                                    Preview is not available for this file format. Download or open it in a new tab to view.
                                </p>
                            </div>
                            <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
                                <a
                                    href={currentUrl}
                                    download={currentFileName}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
                                >
                                    <Download className="w-4 h-4" />
                                    Download File
                                </a>
                                <a
                                    href={currentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
                                >
                                    <ExternalLink className="w-4 h-4" />
                                    Open in New Tab
                                </a>
                            </div>
                        </div>
                    )}

                    {/* Navigation Arrows */}
                    {items.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    prevSlide();
                                }}
                                aria-label="Previous attachment"
                                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-xs flex items-center justify-center shadow-lg transition-all z-10 cursor-pointer"
                            >
                                <ChevronLeft className="h-5 w-5" />
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    nextSlide();
                                }}
                                aria-label="Next attachment"
                                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-xs flex items-center justify-center shadow-lg transition-all z-10 cursor-pointer"
                            >
                                <ChevronRight className="h-5 w-5" />
                            </button>
                        </>
                    )}
                </div>

                {/* Bottom Thumbnail Strip (only when multiple attachments) */}
                {items.length > 1 && (
                    <div className="shrink-0 bg-neutral-900/95 border-t border-white/10 px-3 py-2.5 flex items-center justify-center gap-2 overflow-x-auto z-20">
                        {items.map((item, index) => {
                            const itemUrl = item.image || item.url || "";
                            const itemType = getAttachmentType(itemUrl);
                            const itemExt = getFileExtension(itemUrl);
                            const isActive = index === currentIndex;
                            const itemDocStyle = getDocBadgeStyle(itemExt);
                            const ItemDocIcon = itemDocStyle.Icon;

                            return (
                                <button
                                    key={item.id ?? index}
                                    type="button"
                                    onClick={() => setCurrentIndex(index)}
                                    aria-label={`View attachment ${index + 1}`}
                                    className={cn(
                                        "relative h-12 w-16 shrink-0 rounded-md overflow-hidden border-2 transition-all cursor-pointer bg-neutral-800 flex items-center justify-center",
                                        isActive
                                            ? "border-blue-400 ring-2 ring-blue-400/40 opacity-100 scale-105"
                                            : "border-transparent opacity-60 hover:opacity-95"
                                    )}
                                >
                                    {itemType === "image" ? (
                                        <img
                                            src={itemUrl}
                                            alt={item.title || `Thumbnail ${index + 1}`}
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                        />
                                    ) : itemType === "video" ? (
                                        <div className="w-full h-full flex flex-col items-center justify-center bg-violet-950/70 text-violet-300 gap-0.5">
                                            <Play className="w-4 h-4 fill-violet-300" />
                                            <span className="text-[9px] font-bold uppercase tracking-wider">
                                                {itemExt || "VID"}
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center bg-neutral-800 text-neutral-300 gap-0.5">
                                            <ItemDocIcon className="w-4 h-4" />
                                            <span className="text-[9px] font-bold uppercase tracking-wider">
                                                {itemExt || "DOC"}
                                            </span>
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

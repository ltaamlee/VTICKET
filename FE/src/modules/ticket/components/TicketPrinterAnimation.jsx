import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

// Tham số mô phỏng theo hiệu ứng máy in vé của Ticket_Animation.
const DURATION = 4000;
const PRINTER_TOP = 8;
const SLOT_TOP = 16;
const SLOT_HEIGHT = 15;
const SLOT_OVERLAP = 14;
const PASS_TOP = PRINTER_TOP + SLOT_TOP + SLOT_HEIGHT - SLOT_OVERLAP;

const RISE_END = 0.32;
const TURN_END = 0.49;
const TURN_RADIUS_X = 46;
const TURN_RADIUS_Y = 80;
const TOW_GAP = 22;
const RELEASE_AT = 0.85;
const SMOKE_COUNT = 14;
const PLANE_SIZE = 70;

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const lerp = (from, to, t) => from + (to - from) * t;
const riseCurve = (t) => 0.85 * t + 0.15 * (1 - Math.pow(1 - t, 3));
const turnProgress = (t) => {
    const v = clamp01((t - RISE_END) / (TURN_END - RISE_END));
    return 0.5 * v + 0.5 * Math.sin((v * Math.PI) / 2);
};
const towProgress = (t) => {
    const u = clamp01((t - TURN_END) / (1 - TURN_END));
    return 0.58 * u + 0.42 * u * u;
};

function createFlightPath({ width, height, passTop, passHeight }) {
    const centerX = width / 2;
    const turnCenterY = passTop + TURN_RADIUS_Y;
    const parkedY = height + 70;
    const handoffProgress = passHeight > 0
        ? clamp01((turnCenterY - TOW_GAP - passTop) / passHeight)
        : 0;

    const planeOffset = (time) => {
        const t = clamp01(time);
        if (t <= RISE_END) {
            const v = riseCurve(t / RISE_END);
            return { x: centerX - TURN_RADIUS_X, y: lerp(parkedY, turnCenterY, v) };
        }
        if (t <= TURN_END) {
            const theta = Math.PI * (1 - turnProgress(t));
            return {
                x: centerX + TURN_RADIUS_X * Math.cos(theta),
                y: turnCenterY - TURN_RADIUS_Y * Math.sin(theta),
            };
        }
        return {
            x: centerX + TURN_RADIUS_X,
            y: lerp(turnCenterY, parkedY, towProgress(t)),
        };
    };

    const planeAngle = (time) => {
        const t = clamp01(time);
        if (t <= RISE_END) return 0;
        if (t >= TURN_END) return Math.PI;
        const theta = Math.PI * (1 - turnProgress(t));
        return Math.atan2(
            TURN_RADIUS_X * Math.sin(theta),
            -TURN_RADIUS_Y * Math.cos(theta)
        );
    };

    const planeOpacity = (time) =>
        1 - clamp01((clamp01(time) - 0.92) / 0.08);

    const towedProgress = (time) =>
        passHeight > 0
            ? clamp01((planeOffset(time).y - TOW_GAP - passTop) / passHeight)
            : 0;

    const span = parkedY - turnCenterY;
    const target = RELEASE_AT * passHeight + TOW_GAP + passTop - turnCenterY;
    const travel = span > 0 ? clamp01(target / span) : 0;
    const releaseU = clamp01((-0.58 + Math.sqrt(0.3364 + 1.68 * travel)) / 0.84);
    const releaseTime = TURN_END + releaseU * (1 - TURN_END);
    const releaseSpeed = passHeight > 0
        ? ((parkedY - turnCenterY) * (0.58 + 0.84 * releaseU)) /
          ((1 - TURN_END) * passHeight)
        : 0;

    const paperProgress = (time) => {
        const t = clamp01(time);
        if (t <= RISE_END || passHeight <= 0) return 0;
        if (t <= TURN_END) {
            const v = (t - RISE_END) / (TURN_END - RISE_END);
            return handoffProgress * v * v;
        }
        if (t <= releaseTime) return towedProgress(t);

        const distance = 1 - RELEASE_AT;
        const coast = releaseSpeed > 0 ? (2 * distance) / releaseSpeed : 1;
        const x = clamp01((t - releaseTime) / coast);
        return RELEASE_AT + distance * (2 * x - x * x);
    };

    return { planeOffset, planeAngle, planeOpacity, paperProgress };
}

const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Hiệu ứng máy in: in ra `children` (tấm vé) trong khi máy bay bay vòng cung
 * kéo vé ra kèm vệt khói. Tự chạy một lần khi mount, có nút chạy lại.
 */
export default function TicketPrinterAnimation({ children, onDone }) {
    const containerRef = useRef(null);
    const paperRef = useRef(null);
    const paperContentRef = useRef(null);
    const planeRef = useRef(null);
    const smokeRefs = useRef([]);
    const frameRef = useRef(0);
    const pathRef = useRef(null);
    const passHeightRef = useRef(0);

    const [containerWidth, setContainerWidth] = useState(0);
    const [passHeight, setPassHeight] = useState(0);
    const [done, setDone] = useState(false);

    const stageHeight = Math.max(360, PASS_TOP + passHeight + 24);

    useLayoutEffect(() => {
        const node = containerRef.current;
        if (!node) return undefined;
        const update = () => {
            const width = node.clientWidth;
            setContainerWidth((prev) => (prev === width ? prev : width));
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    useLayoutEffect(() => {
        const node = paperContentRef.current;
        if (!node) return undefined;
        const update = () => {
            const height = node.getBoundingClientRect().height;
            setPassHeight((prev) => (Math.abs(prev - height) > 0.5 ? height : prev));
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!containerWidth || !passHeight) {
            pathRef.current = null;
            return;
        }
        pathRef.current = createFlightPath({
            width: containerWidth,
            height: stageHeight,
            passTop: PASS_TOP,
            passHeight,
        });
        passHeightRef.current = passHeight;
    }, [containerWidth, passHeight, stageHeight]);

    const paint = useCallback((progress) => {
        const path = pathRef.current;
        if (!path) return;
        const height = passHeightRef.current;

        const paper = path.paperProgress(progress);
        if (paperRef.current) {
            paperRef.current.style.transform = `translateY(${(paper - 1) * height}px)`;
            paperRef.current.style.visibility = paper <= 0 ? "hidden" : "visible";
        }

        const position = path.planeOffset(progress);
        if (planeRef.current) {
            planeRef.current.style.transform =
                `translate(${position.x - PLANE_SIZE / 2}px, ${position.y - PLANE_SIZE / 2}px) ` +
                `rotate(${path.planeAngle(progress)}rad)`;
            planeRef.current.style.opacity = String(path.planeOpacity(progress));
        }

        smokeRefs.current.forEach((node, index) => {
            if (!node) return;
            const time = progress - (index + 1) * 0.01;
            if (time < 0) {
                node.style.opacity = "0";
                return;
            }
            const point = path.planeOffset(time);
            const size = 5 + index * 1.6;
            node.style.width = `${size}px`;
            node.style.height = `${size}px`;
            node.style.transform = `translate(${point.x - size / 2}px, ${point.y - size / 2}px)`;
            node.style.opacity = String(
                (1 - index / SMOKE_COUNT) * 0.35 * path.planeOpacity(time)
            );
        });
    }, []);

    const start = useCallback(() => {
        cancelAnimationFrame(frameRef.current);
        setDone(false);

        if (!pathRef.current) return;
        if (prefersReducedMotion()) {
            paint(1);
            setDone(true);
            onDone?.();
            return;
        }

        const startTime = performance.now();
        const tick = (now) => {
            const progress = Math.min(1, (now - startTime) / DURATION);
            paint(progress);
            if (progress < 1) {
                frameRef.current = requestAnimationFrame(tick);
            } else {
                setDone(true);
                onDone?.();
            }
        };
        paint(0);
        frameRef.current = requestAnimationFrame(tick);
    }, [onDone, paint]);

    useEffect(() => {
        if (!pathRef.current) return undefined;
        start();
        return () => cancelAnimationFrame(frameRef.current);
    }, [containerWidth, passHeight, start]);

    return (
        <div className="w-full">
            <div
                ref={containerRef}
                className="relative mx-auto w-full max-w-xl overflow-hidden"
                style={{ height: stageHeight }}
                aria-hidden="true"
            >
                {/* Tấm vé in ra (được cắt bởi khung dưới khe máy in) */}
                <div
                    className="absolute inset-x-4 z-10"
                    style={{ top: PASS_TOP, bottom: 0 }}
                >
                    <div className="h-full overflow-hidden">
                        <div
                            ref={paperRef}
                            className="mx-auto w-[calc(100%-20px)] will-change-transform"
                            style={{ visibility: "hidden" }}
                        >
                            <div ref={paperContentRef}>{children}</div>
                        </div>
                    </div>

                    {/* Bóng đổ ngay dưới khe */}
                    <div className="pointer-events-none absolute inset-x-2.5 top-0 h-10 bg-gradient-to-b from-black/60 to-transparent" />
                </div>

                {/* Máy in */}
                <div className="absolute inset-x-0 z-20 rounded-[30px] bg-gradient-to-br from-[#4C4C4F] via-[#2B2B2E] to-[#1A1A1C] shadow-[0_14px_30px_-4px_rgba(0,0,0,0.35)]" style={{ top: PRINTER_TOP, height: 92 }}>
                    <div className="absolute inset-x-7 top-px h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                    <div
                        className="absolute inset-x-[22px] rounded-lg bg-gradient-to-b from-black via-[#141416] to-[#0A0A0B]"
                        style={{ top: SLOT_TOP, height: SLOT_HEIGHT }}
                    >
                        <div className="absolute inset-x-1.5 bottom-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
                    </div>
                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
                        <span className="text-[10px] font-medium uppercase tracking-widest text-white/40">
                            VTicket
                        </span>
                    </div>
                </div>

                {/* Máy bay + vệt khói */}
                <div className="pointer-events-none absolute inset-0 z-30">
                    {Array.from({ length: SMOKE_COUNT }).map((_, index) => (
                        <span
                            key={index}
                            ref={(node) => {
                                smokeRefs.current[index] = node;
                            }}
                            className="absolute left-0 top-0 rounded-full bg-slate-400"
                            style={{ opacity: 0 }}
                        />
                    ))}
                    <div
                        ref={planeRef}
                        className="absolute left-0 top-0 will-change-transform"
                        style={{ width: PLANE_SIZE, height: PLANE_SIZE, opacity: 0 }}
                    >
                        <svg viewBox="0 0 24 24" className="h-full w-full fill-slate-800">
                            <path d="M12 2c.6 0 1 .6 1 1.4v6.1l9 4.7v2l-9-2.8v5.6l3 2v1.3l-4-1-4 1V21l3-2v-5.6l-9 2.8v-2l9-4.7V3.4C11 2.6 11.4 2 12 2Z" />
                        </svg>
                    </div>
                </div>
            </div>

            {done && (
                <div className="mt-2 text-center">
                    <button
                        type="button"
                        onClick={start}
                        className="text-sm font-medium text-slate-500 underline-offset-4 transition hover:text-slate-800 hover:underline"
                    >
                        Xem lại hiệu ứng
                    </button>
                </div>
            )}
        </div>
    );
}

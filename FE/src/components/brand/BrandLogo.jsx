import { useSystemSettings } from "../../contexts/SystemSettingsContext";
import fallbackLogoUrl from "../../assets/brand/vticket-logo.svg";

export default function BrandLogo({
    className = "",
    compact = false,
    title,
}) {
    const { settings } = useSystemSettings();

    const brandTitle = title ?? settings?.title ?? "VTICKET";
    const logoSrc = settings?.logoUrl?.trim() || fallbackLogoUrl;

    return (
        <div className={`flex items-center ${className}`}>
            <img
                src={logoSrc}
                alt={`Logo ${brandTitle}`}
                className="h-9 w-5 shrink-0 object-contain"
            />

            {!compact && (
                <span className="ml-1.5 font-display text-2xl leading-none tracking-tight text-navy-600">
                    {brandTitle}
                </span>
            )}
        </div>
    );
}

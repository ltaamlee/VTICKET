import { ExternalLink } from "lucide-react";
import { extractLocationUrl } from "../../utils/eventLocation";

export default function LocationLink({
    location,
    label,
    className = "inline-flex items-center gap-1.5 font-medium text-blue-600 hover:underline break-all",
    fallbackClassName = "",
    iconSize = 14,
}) {
    const url = extractLocationUrl(location);

    if (!url) {
        return fallbackClassName ? (
            <span className={fallbackClassName}>{location}</span>
        ) : (
            <span>{location}</span>
        );
    }

    return (
        <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className={className}
        >
            <span>{label || location}</span>
            <ExternalLink size={iconSize} className="shrink-0" />
        </a>
    );
}


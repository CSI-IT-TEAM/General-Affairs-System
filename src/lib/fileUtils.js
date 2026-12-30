const IMAGE_EXTENSIONS = new Set([
    "jpg",
    "jpeg",
    "png",
    "gif",
    "webp",
    "bmp",
    "svg",
    "ico",
    "jfif",
    "avif",
    "heic",
    "heif",
]);

const VIDEO_EXTENSIONS = new Set([
    "mp4",
    "mov",
    "webm",
    "ogg",
    "ogv",
    "m4v",
    "3gp",
    "mkv",
    "avi",
    "wmv",
]);

const PDF_EXTENSIONS = new Set(["pdf"]);

const DOC_EXTENSIONS = new Set([
    "doc",
    "docx",
    "xls",
    "xlsx",
    "ppt",
    "pptx",
    "txt",
    "csv",
    "rtf",
    "odt",
    "ods",
    "odp",
    "zip",
    "rar",
    "7z",
]);

export function parseAttachmentPaths(filePath) {
    if (!filePath || typeof filePath !== "string") return [];
    return filePath
        .split(";")
        .map((item) => item.trim())
        .filter(Boolean);
}

export function getFileNameFromUrl(url, fallback = "Attachment") {
    if (!url || typeof url !== "string") return fallback;
    if (url.startsWith("data:")) return fallback;
    try {
        const cleanUrl = url.split("?")[0].split("#")[0];
        const parts = cleanUrl.split("/").filter(Boolean);
        const last = parts[parts.length - 1];
        return last ? decodeURIComponent(last) : fallback;
    } catch {
        return fallback;
    }
}

export function getFileExtension(url) {
    if (!url || typeof url !== "string") return "";
    if (url.startsWith("data:image/")) {
        return url.slice("data:image/".length).split(";")[0].toLowerCase();
    }
    if (url.startsWith("data:video/")) {
        return url.slice("data:video/".length).split(";")[0].toLowerCase();
    }
    if (url.startsWith("data:application/pdf")) {
        return "pdf";
    }
    const cleanUrl = url.split("?")[0].split("#")[0];
    const lastSegment = cleanUrl.split("/").pop() || "";
    const dotIndex = lastSegment.lastIndexOf(".");
    if (dotIndex <= 0 || dotIndex === lastSegment.length - 1) return "";
    return lastSegment.slice(dotIndex + 1).toLowerCase();
}

export function getAttachmentType(url) {
    if (!url || typeof url !== "string") return "document";
    if (url.startsWith("data:image/")) return "image";
    if (url.startsWith("data:video/")) return "video";
    if (url.startsWith("data:application/pdf")) return "pdf";

    const ext = getFileExtension(url);
    if (IMAGE_EXTENSIONS.has(ext)) return "image";
    if (VIDEO_EXTENSIONS.has(ext)) return "video";
    if (PDF_EXTENSIONS.has(ext)) return "pdf";
    if (DOC_EXTENSIONS.has(ext)) return "document";

    // Fallback: if no extension at all, assume image for backward compatibility with raw image endpoints
    return ext ? "document" : "image";
}

export function getAttachmentSummaryType(filePath) {
    const paths = parseAttachmentPaths(filePath);
    if (paths.length === 0) return "none";
    const types = new Set(paths.map((p) => getAttachmentType(p)));
    if (types.size === 1) {
        const only = [...types][0];
        return only === "pdf" ? "document" : only;
    }
    return "mixed";
}

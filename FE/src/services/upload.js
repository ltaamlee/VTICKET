import { apiRequest } from "./api";

export function uploadImage(file, folder = "vticket") {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    return apiRequest("/upload/image", { method: "POST", body: formData });
}

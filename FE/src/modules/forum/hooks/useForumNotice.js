import { useCallback } from "react";

import { useAlert } from "../../../contexts/AlertContext";


export function useForumNotice() {
    const { showAlert } = useAlert();

    const notify = useCallback(
        (message, type = "info") => {
            const variant =
                type === "success" || type === "error" ? type : "info";

            showAlert(variant, message);
        },
        [showAlert]
    );

    const dismissNotice = useCallback(() => {}, []);

    return { notice: null, notify, dismissNotice };
}

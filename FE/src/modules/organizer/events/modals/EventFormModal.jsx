import { useRef, useState } from "react";
import { Send, Save, ChevronLeft, ChevronRight, CalendarPlus } from "lucide-react";

import Button from "../../../../components/common/button/Button";
import FormPanel from "../../../../components/common/form/FormPanel";
import {
    createEvent,
    updateEvent,
    uploadEventImage,
    submitEvent,
    syncTicketTiers,
} from "../../services/eventService";
import { createSession } from "../../services/eventSessionService";
import { generateSlug } from "../../../../utils/generateSlug";
import EventBasicInfoSection from "../form/steps/EventBasicInfoSection";
import EventScheduleSection from "../form/steps/EventScheduleSection";
import EventImagesSection from "../form/steps/EventImagesSection";
import EventSeatMapSection from "../form/steps/EventSeatMapSection";
import EventTicketTiersSection from "../form/steps/EventTicketTiersSection";
import EventSessionSection from "../form/steps/EventSessionSection";

import { EVENT_DESCRIPTION_TEMPLATE } from "../../../../utils/eventDescriptionTemplate";
import { isOnlineEvent } from "../../../../utils/eventType";
import { stripLocationUrl } from "../../../../utils/eventLocation";

function toLocalDateTime(date) {
    if (!date) return "";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "";
    return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
}

function resolveCategoryId(event, categories) {
    const directId =
        event?.categoryId ?? event?.category?.id ?? event?.category?._id;
    if (directId) return String(directId);

    const categoryName = event?.category?.name || event?.categoryName || "";
    const matchedCategory = categories.find(
        (category) =>
            category.name?.trim().toLowerCase() ===
            categoryName.trim().toLowerCase()
    );

    return matchedCategory
        ? String(matchedCategory.id ?? matchedCategory._id ?? "")
        : "";
}

function createInitialFormData(event, isEdit, categories) {
    if (!isEdit || !event) {
        return {
            name: "",
            categoryId: "",
            description: EVENT_DESCRIPTION_TEMPLATE,
            slug: "",
            eventType: "OFFLINE",
            location: "",
            startAt: "",
            endAt: "",
            saleStartAt: "",
            saleEndAt: "",
            maxTicketsPerOrder: "",
            seatSelectionMode: "AUTO",
            resaleEnabled: true,
            resaleEndAt: "",
            bannerUrl: "",
            thumbnailUrl: "",
            seatMapId: "",
            onlineMeetingUrl: "",
            ticketTiers: [{ ...DEFAULT_TICKET_TIER }],
        };
    }

    const isOnline = isOnlineEvent(event);

    return {
        name: event.name || "",
        slug: event.slug || "",
        categoryId: resolveCategoryId(event, categories),
        description: event.description || "",
        eventType: isOnline ? "ONLINE" : "OFFLINE",
        location: stripLocationUrl(event.location) || event.location || "",
        onlineMeetingUrl: event.onlineMeetingUrl || "",
        startAt: toLocalDateTime(event.startAt),
        endAt: toLocalDateTime(event.endAt),
        saleStartAt: toLocalDateTime(event.saleStartAt),
        saleEndAt: toLocalDateTime(event.saleEndAt),
        maxTicketsPerOrder: event.maxTicketsPerOrder ?? "",
        seatSelectionMode: event.seatSelectionMode || "AUTO",
        resaleEnabled: event.resaleEnabled !== false,
        resaleEndAt: toLocalDateTime(event.resaleEndAt),
        bannerUrl: event.bannerUrl || "",
        thumbnailUrl: event.thumbnailUrl || "",
        seatMapId: isOnline ? "" : (event.seatMapId || event.seatMap?.id || ""),
        ticketTiers: dedupeTicketTiers(event.ticketTypes || event.ticketTiers || []),
    };
}

function dedupeTicketTiers(types = []) {
    // Backend lưu một TicketType cho hạng vé tổng quát (sessionId = null)
    // và một dòng riêng cho từng suất diễn cùng tên/giá/sức chứa.
    // Form cấu hình chỉ cần MỘT dòng cho mỗi hạng vé; nếu nạp cả các
    // dòng theo suất diễn thì xóa một dòng vẫn còn dòng trùng tên
    // nên khi lưu backend giữ lại hạng đó (xóa không ăn).
    const byName = new Map();
    for (const type of types) {
        if (!type || type.zoneId) continue;
        const name = String(type.name || "").trim();
        if (!name) continue;
        const key = name.toLowerCase();
        const existing = byName.get(key);
        // Ưu tiên dòng tổng quát (chưa gắn suất diễn) làm đại diện.
        if (!existing || (existing.sessionId && !type.sessionId)) {
            byName.set(key, type);
        }
    }
    return [...byName.values()].map((type) => ({
        name: type.name || "",
        price: String(type.price ?? 0),
        capacity: String(type.capacity ?? 0),
    }));
}

const DEFAULT_TICKET_TIER = { name: "Vé tham gia", price: "0", capacity: "100" };

function EventFormModal({
    mode = "create",
    event = null,
    open = true,
    categories = [],
    onClose,
    onSuccess,
    onAlert,
    onManageSeatMaps,
    seatMapRefreshKey = 0,
}) {
    const isEdit = mode === "edit";
    const stepContentRefs = useRef([]);
    const scrollRef = useRef(null);
    const [activeStep, setActiveStep] = useState(0);
    const steps = ["Thông tin tổng quan", "Thời gian & Suất diễn", "Hình ảnh và sơ đồ"];
    const [draftSessions, setDraftSessions] = useState([]);
    const [createdEventId, setCreatedEventId] = useState(null);
    const [hasPendingSession, setHasPendingSession] = useState(false);

    const [formData, setFormData] = useState(() =>
        createInitialFormData(event, isEdit, categories)
    );
    const [ticketTiers, setTicketTiers] = useState(
        () => createInitialFormData(event, isEdit, categories).ticketTiers
    );

    const [bannerFile, setBannerFile] = useState(null);
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [slugError, setSlugError] = useState("");

    const getCategoryId = (category) =>
        String(category?.id ?? category?._id ?? "");
    const categoryId =
        formData.categoryId || resolveCategoryId(event, categories);

    const selectedCategoryExists = categories.some(
        (category) => getCategoryId(category) === String(categoryId)
    );

    const handleChange = (e) => {
        const { name, value } = e.target;

        if (name === "name") {
            setFormData((prev) => ({
                ...prev,
                name: value,
                slug: generateSlug(value),
            }));

            setSlugError("");
            return;
        }

        if (name === "slug" && !isEdit) {
            setFormData((prev) => ({
                ...prev,
                slug: generateSlug(value),
            }));

            setSlugError("");
            return;
        }

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const usesSeatMap = !isOnlineEvent(formData) && Boolean(formData.seatMapId);
    const needsTicketTiers = !usesSeatMap;

    const validateTicketTiers = () => {
        const normalized = ticketTiers.map((tier) => ({
            name: String(tier.name || "").trim(),
            price: Number(tier.price),
            capacity: Number(tier.capacity),
        }));

        if (normalized.length === 0) {
            return "Vui lòng thêm ít nhất một hạng vé.";
        }
        if (normalized.some((tier) => !tier.name)) {
            return "Vui lòng nhập tên cho mọi hạng vé.";
        }
        if (normalized.some((tier) => !Number.isFinite(tier.price) || tier.price < 0)) {
            return "Giá vé không hợp lệ (phải ≥ 0).";
        }
        if (
            normalized.some(
                (tier) => !Number.isInteger(tier.capacity) || tier.capacity < 1
            )
        ) {
            return "Số lượng vé phải là số nguyên ≥ 1.";
        }
        if (
            new Set(normalized.map((tier) => tier.name.toLowerCase())).size !==
            normalized.length
        ) {
            return "Tên hạng vé không được trùng nhau.";
        }
        return "";
    };

    const handleSubmit = async (action) => {
        if (loading) return;

        setSlugError("");

        for (let index = 0; index < steps.length; index += 1) {
            if (!validateStep(index)) return;
        }

        const showStepError = (step, message) => {
            changeStep(step);
            onAlert?.("error", message);
        };

        if (needsTicketTiers) {
            const tierError = validateTicketTiers();
            if (tierError) return showStepError(2, tierError);
        }

        if (!formData.name.trim()) {
            return showStepError(0, "Vui lòng nhập tên sự kiện.");
        }

        if (!formData.slug.trim()) {
            return showStepError(0, "Vui lòng nhập slug sự kiện.");
        }

        if (!categoryId) {
            return showStepError(0, "Vui lòng chọn danh mục.");
        }

        if (!formData.location.trim()) {
            return showStepError(
                0,
                formData.eventType === "ONLINE"
                    ? "Vui lòng nhập nền tảng hoặc link sự kiện trực tuyến."
                    : "Vui lòng nhập địa điểm tổ chức."
            );
        }

        if (formData.eventType === "ONLINE" && !(formData.onlineMeetingUrl || "").trim()) {
            return showStepError(
                0,
                "Vui lòng nhập link tham gia trực tuyến (Zoom/Meet/Teams...). Link này sẽ gửi kèm trong vé và email cho người mua."
            );
        }

        if (!formData.startAt || !formData.endAt) {
            return showStepError(1, "Vui lòng chọn thời gian diễn ra.");
        }

        if (new Date(formData.startAt) >= new Date(formData.endAt)) {
            return showStepError(
                1,
                "Thời gian kết thúc phải sau thời gian bắt đầu."
            );
        }

        if (
            formData.maxTicketsPerOrder !== "" &&
            (!Number.isInteger(Number(formData.maxTicketsPerOrder)) ||
                Number(formData.maxTicketsPerOrder) < 1 ||
                Number(formData.maxTicketsPerOrder) > 10)
        ) {
            return showStepError(1, "Số vé tối đa mỗi lượt mua phải từ 1 đến 10.");
        }

        if (
            formData.saleStartAt &&
            formData.saleEndAt &&
            new Date(formData.saleStartAt) >= new Date(formData.saleEndAt)
        ) {
            return showStepError(
                1,
                "Thời gian kết thúc mở bán phải sau thời gian bắt đầu."
            );
        }

        if (
            formData.saleStartAt &&
            new Date(formData.saleStartAt) >= new Date(formData.startAt)
        ) {
            return showStepError(
                1,
                "Thời gian mở bán phải trước khi sự kiện bắt đầu."
            );
        }

        if (
            formData.saleEndAt &&
            new Date(formData.saleEndAt) > new Date(formData.startAt)
        ) {
            return showStepError(
                1,
                "Thời gian kết thúc mở bán không được sau thời gian bắt đầu sự kiện."
            );
        }

        if (
            formData.resaleEnabled !== false &&
            formData.resaleEndAt &&
            new Date(formData.resaleEndAt) > new Date(formData.startAt)
        ) {
            return showStepError(
                1,
                "Hạn chót bán lại vé không được sau thời gian bắt đầu sự kiện."
            );
        }

        if (
            draftSessions.some(
                (session) =>
                    new Date(session.startAt) < new Date(formData.startAt) ||
                    new Date(session.endAt) > new Date(formData.endAt)
            )
        ) {
            return showStepError(
                1,
                "Thời gian suất diễn phải nằm trong thời gian diễn ra sự kiện."
            );
        }

        if (hasPendingSession) {
            return showStepError(
                1,
                "Vui lòng nhấn Thêm hoặc Cập nhật để lưu suất diễn đang nhập trước."
            );
        }

        try {
            setLoading(true);

            let bannerUrl = formData.bannerUrl || null;
            let thumbnailUrl = formData.thumbnailUrl || null;

            // Upload ảnh banner
            if (bannerFile) {
                const response = await uploadEventImage(
                    bannerFile,
                    "vticket/events"
                );

                bannerUrl = response.data.url;
            }

            // Upload ảnh thumbnail
            if (thumbnailFile) {
                const response = await uploadEventImage(
                    thumbnailFile,
                    "vticket/events"
                );

                thumbnailUrl = response.data.url;
            }

            const payload = {
                name: formData.name.trim(),
                slug: formData.slug.trim(),
                categoryId,
                eventType: formData.eventType,
                location: formData.location.trim(),
                description: formData.description.trim(),

                startAt: new Date(formData.startAt).toISOString(),
                endAt: new Date(formData.endAt).toISOString(),

                saleStartAt: formData.saleStartAt
                    ? new Date(formData.saleStartAt).toISOString()
                    : null,

                saleEndAt: formData.saleEndAt
                    ? new Date(formData.saleEndAt).toISOString()
                    : null,

                maxTicketsPerOrder: formData.maxTicketsPerOrder === ""
                    ? null
                    : Number(formData.maxTicketsPerOrder),
                seatSelectionMode: formData.seatSelectionMode,

                // Cấu hình bán lại vé
                resaleEnabled: formData.resaleEnabled !== false,
                resaleEndAt: formData.resaleEnabled !== false && formData.resaleEndAt
                    ? new Date(formData.resaleEndAt).toISOString()
                    : null,

                bannerUrl,
                thumbnailUrl,
                seatMapId: usesSeatMap ? formData.seatMapId : null,
                onlineMeetingUrl: isOnlineEvent(formData)
                    ? (formData.onlineMeetingUrl || "").trim() || null
                    : null,
                ticketTiers: needsTicketTiers
                    ? ticketTiers.map((tier) => ({
                          name: String(tier.name || "").trim(),
                          price: Number(tier.price),
                          capacity: Number(tier.capacity),
                      }))
                    : undefined,
            };

            let eventId = event?.id;

            if (isEdit) {
                if (!event?.id) {
                    throw new Error("Không xác định được sự kiện cần cập nhật");
                }
                await updateEvent(event.id, payload);
                if (needsTicketTiers) {
                    await syncTicketTiers(event.id, payload.ticketTiers);
                }

                if (action === "PENDING") {
                    await submitEvent(event.id);
                    onSuccess?.(
                        "Đã gửi sự kiện đến Admin để phê duyệt."
                    );
                } else {
                    onSuccess?.("Cập nhật sự kiện thành công.");
                }
                return;
            }

            if (createdEventId) {
                eventId = createdEventId;
                await updateEvent(eventId, payload);
            } else {
                const response = await createEvent(payload);
                eventId =
                    response?.data?.id ||
                    response?.data?.data?.id ||
                    response?.data?.event?.id ||
                    response?.data?.data?.event?.id;

                if (eventId) {
                    setCreatedEventId(eventId);
                }
            }

            if (eventId && needsTicketTiers) {
                await syncTicketTiers(eventId, payload.ticketTiers);
            }

            if (!eventId && draftSessions.length > 0) {
                throw new Error(
                    "Tạo sự kiện thành công nhưng không lấy được ID để lưu suất diễn."
                );
            }

            if (eventId && draftSessions.length > 0) {
                let sessionsToSave = [...draftSessions];
                for (const session of sessionsToSave) {
                    if (session.serverId) continue;

                    const savedSession = await createSession(eventId, {
                        startAt: session.startAt,
                        endAt: session.endAt,
                    });
                    sessionsToSave = sessionsToSave.map((item) =>
                        item.id === session.id
                            ? { ...item, serverId: savedSession?.id }
                            : item
                    );
                    setDraftSessions(sessionsToSave);
                }
            }

            if (action === "DRAFT") {
                onSuccess?.("Đã lưu sự kiện dưới dạng bản nháp.");
                return;
            }

            if (!eventId) {
                throw new Error(
                    "Tạo sự kiện thành công nhưng không lấy được ID để gửi duyệt."
                );
            }

            // Gửi sự kiện lên Admin duyệt
            await submitEvent(eventId);

            onSuccess?.("Đã gửi sự kiện đến Admin để phê duyệt.");
        } catch (error) {
            const message =
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.message ||
                "Không thể tạo sự kiện.";

            // Duplicate slug error
            if (message.toLowerCase().includes("slug")) {
                setSlugError(
                    "Slug đã tồn tại. Vui lòng chọn slug khác."
                );
                changeStep(0);
                return;
            }

            onAlert?.("error", message);
        } finally {
            setLoading(false);
        }
    };

    const changeStep = (step) => {
        setActiveStep(step);
        scrollRef.current?.scrollTo({ top: 0 });
    };

    const validateStep = (step) => {
        const fields = stepContentRefs.current[step]?.querySelectorAll(
            "input, select, textarea"
        );

        for (const field of fields || []) {
            if (!field.checkValidity()) {
                if (step === activeStep) {
                    field.reportValidity();
                } else {
                    changeStep(step);
                    requestAnimationFrame(() => field.reportValidity());
                }
                return false;
            }
        }

        return true;
    };

    const handleNext = () => {
        if (validateStep(activeStep)) {
            changeStep(Math.min(activeStep + 1, steps.length - 1));
        }
    };

    const handleAction = (action) => {
        handleSubmit(action);
    };

    if (!open || (isEdit && !event)) return null;

    return (
        <FormPanel
            icon={CalendarPlus}
            title={isEdit ? "Chỉnh sửa sự kiện" : "Tạo sự kiện mới"}
            onClose={onClose}
            loading={loading}
            size="xl"
            overlayClassName="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-5"
            panelClassName="h-[min(92dvh,900px)] max-w-6xl shadow-2xl"
            headerClassName="shrink-0 border-b border-gray-100 px-5 py-4 sm:px-7"
            bodyRef={scrollRef}
            bodyClassName="px-4 py-5 sm:px-7 sm:py-6"
            footerClassName="shrink-0 border-t border-gray-100 bg-white px-4 py-3 sm:px-7 sm:py-4"
            closeButtonClassName="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
            headerExtra={
                <nav
                    aria-label="Các bước tạo sự kiện"
                    className="shrink-0 border-b border-gray-100 px-4 py-3 sm:px-7 sm:py-4"
                >
                    <ol className="mx-auto grid max-w-3xl grid-cols-3 gap-2 sm:gap-4">
                        {steps.map((step, index) => (
                            <li key={step} className="min-w-0">
                                <button
                                    type="button"
                                    onClick={() => changeStep(index)}
                                    disabled={loading}
                                    aria-current={
                                        index === activeStep ? "step" : undefined
                                    }
                                    className={`flex w-full items-center gap-2 rounded-xl border px-2 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-3 sm:px-3 ${
                                        index === activeStep
                                            ? "border-transparent bg-white text-blue-700"
                                            : "border-transparent text-gray-500 hover:bg-white hover:text-gray-800"
                                    }`}
                                >
                                    <span
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                                            index === activeStep
                                                ? "bg-blue-600 text-white"
                                                : "bg-gray-200 text-gray-600"
                                        }`}
                                    >
                                        {index + 1}
                                    </span>
                                    <span className="min-w-0 text-xs font-medium sm:text-sm">
                                        {step}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ol>
                </nav>
            }
            footer={
                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={() => changeStep(Math.max(activeStep - 1, 0))}
                        disabled={loading || activeStep === 0}
                    >
                        <ChevronLeft size={16} />
                        Quay lại
                    </Button>

                    <div className="contents sm:flex sm:flex-wrap sm:justify-end sm:gap-3">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Hủy
                        </Button>

                        {activeStep < steps.length - 1 ? (
                            <Button
                                type="button"
                                variant="primary"
                                onClick={handleNext}
                                disabled={loading}
                                className="col-span-2 sm:col-span-1"
                            >
                                Tiếp tục
                                <ChevronRight size={16} />
                            </Button>
                        ) : (
                            <>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() =>
                                        handleAction(
                                            isEdit
                                                ? event.status || "DRAFT"
                                                : "DRAFT"
                                        )
                                    }
                                    disabled={loading}
                                >
                                    <Save size={16} />
                                    {loading
                                        ? "Đang xử lý..."
                                        : isEdit
                                          ? "Lưu thay đổi"
                                          : "Lưu nháp"}
                                </Button>

                                {(!isEdit ||
                                    event.status === "DRAFT" ||
                                    event.status === "REJECTED") && (
                                    <Button
                                        type="button"
                                        variant="primary"
                                        onClick={() =>
                                            handleAction("PENDING")
                                        }
                                        disabled={loading}
                                    >
                                        <Send size={16} />
                                        {loading
                                            ? "Đang xử lý..."
                                            : isEdit
                                              ? "Lưu và gửi phê duyệt"
                                              : "Gửi phê duyệt"}
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                </div>
            }
        >
            <div ref={scrollRef}>
                <section
                    ref={(element) => {
                        stepContentRefs.current[0] = element;
                    }}
                    hidden={activeStep !== 0}
                    className="mx-auto max-w-3xl space-y-5"
                >
                    <EventBasicInfoSection
                        formData={{
                            ...formData,
                            categoryId: String(categoryId),
                        }}
                        handleChange={handleChange}
                        categories={categories}
                        selectedCategoryExists={
                            isEdit ? selectedCategoryExists : true
                        }
                        getCategoryId={getCategoryId}
                        currentCategoryName={
                            event?.category?.name || event?.categoryName || ""
                        }
                        slugError={slugError}
                    />
                </section>

                <section
                    ref={(element) => {
                        stepContentRefs.current[1] = element;
                    }}
                    hidden={activeStep !== 1}
                    className="mx-auto max-w-3xl space-y-5"
                >
                    <EventScheduleSection
                        formData={formData}
                        handleChange={handleChange}
                    />
                    {isEdit && event && (
                        <EventSessionSection
                            eventId={event.id}
                            sessions={event.sessions || []}
                            eventStartAt={event.startAt}
                            eventEndAt={event.endAt}
                            onPendingStateChange={setHasPendingSession}
                        />
                    )}
                    {!isEdit && (
                        <EventSessionSection
                            sessions={draftSessions}
                            onDraftSessionsChange={setDraftSessions}
                            eventStartAt={formData.startAt}
                            eventEndAt={formData.endAt}
                            onPendingStateChange={setHasPendingSession}
                        />
                    )}
                </section>

                <section
                    ref={(element) => {
                        stepContentRefs.current[2] = element;
                    }}
                    hidden={activeStep !== 2}
                    className="mx-auto max-w-4xl space-y-5"
                >
                    <EventImagesSection
                        formData={formData}
                        setFormData={setFormData}
                        thumbnailFile={thumbnailFile}
                        setThumbnailFile={setThumbnailFile}
                        bannerFile={bannerFile}
                        setBannerFile={setBannerFile}
                        onAlert={onAlert}
                        seatMapSection={
                            usesSeatMap ? (
                                <EventSeatMapSection
                                    value={formData.seatMapId}
                                    eventId={isEdit ? event.id : undefined}
                                    onChange={(value) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            seatMapId: value,
                                        }))
                                    }
                                    onAlert={onAlert}
                                    onManageSeatMaps={onManageSeatMaps}
                                    refreshKey={seatMapRefreshKey}
                                />
                            ) : (
                                <EventTicketTiersSection
                                    tiers={ticketTiers}
                                    onChange={setTicketTiers}
                                />
                            )
                        }
                    />
                </section>
            </div>
        </FormPanel>
    );
}

export default EventFormModal;
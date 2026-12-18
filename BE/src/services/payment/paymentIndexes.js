
const prisma = require("../../config/prisma");
const { AppException } = require("../../exceptions");

const REQUIRED_INDEXES = [
    ["seatAllocations", "key"],
    ["sepayNotifications", "transactionId"],
    ["ticketEmailDeliveries", "orderId"],
    ["bookingReservations", "reference"],
    ["orders", "orderCode"],
    ["payosIntents", "orderCode"],
];

function isNamespaceNotFound(error) {
    return (
        error?.code === 26 ||
        error?.meta?.code === 26 ||
        error?.meta?.code === "26" ||
        error?.message?.includes("NamespaceNotFound") ||
        error?.message?.includes("ns does not exist")
    );
}

function hasUniqueIndex(indexes, field) {
    return indexes.some(
        (index) =>
            index.unique === true &&
            Object.keys(index.key || {}).length === 1 &&
            index.key[field] === 1
    );
}

function hasConflictingIndex(indexes, field) {
    return indexes.some(
        (index) =>
            Object.keys(index.key || {}).length === 1 &&
            index.key[field] === 1 &&
            index.unique !== true
    );
}

async function createUniqueIndex(collection, field) {
    const indexName = `${field}_1_unique`;

    const result = await prisma.$runCommandRaw({
        createIndexes: collection,
        indexes: [
            {
                key: { [field]: 1 },
                name: indexName,
                unique: true,
            },
        ],
    });

    if (result?.ok === 0) {
        throw new Error(result.errmsg || `Cannot create index ${indexName}`);
    }
}

let indexesReadyPromise = null;

async function ensurePaymentIndexes() {
    if (indexesReadyPromise) return indexesReadyPromise;

    indexesReadyPromise = (async () => {
        for (const [collection, field] of REQUIRED_INDEXES) {
        let indexes = [];

        try {
            const result = await prisma.$runCommandRaw({
                listIndexes: collection,
            });

            indexes = result?.cursor?.firstBatch || [];
        } catch (error) {
            // Collection chưa tồn tại: tiếp tục tạo unique index.
            if (!isNamespaceNotFound(error)) {
                console.error(
                    `Không thể kiểm tra index ${collection}.${field}:`,
                    error.message
                );

                throw new AppException(
                    "Không thể kiểm tra chỉ mục thanh toán; vui lòng kiểm tra cơ sở dữ liệu",
                    503
                );
            }
        }

        // Đã có unique index hợp lệ.
        if (hasUniqueIndex(indexes, field)) {
            continue;
        }

        // Không tự ý xóa index cũ vì có thể ảnh hưởng dữ liệu.
        if (hasConflictingIndex(indexes, field)) {
            console.error(
                `Index ${collection}.${field} tồn tại nhưng không phải unique index`
            );

            throw new AppException(
                `Chỉ mục ${collection}.${field} không đáp ứng yêu cầu unique`,
                503
            );
        }

        try {
            await createUniqueIndex(collection, field);

            console.log(
                `[Payment Index] Created unique index: ${collection}.${field}`
            );
        } catch (error) {
            console.error(
                `Không thể tạo unique index ${collection}.${field}:`,
                error.message
            );

            throw new AppException(
                `Không thể khởi tạo chỉ mục ${collection}.${field}; hãy kiểm tra dữ liệu trùng lặp và quyền MongoDB`,
                503
            );
        }
    }

        console.log("[Payment Index] All required indexes are ready.");
    })().catch((error) => {
        indexesReadyPromise = null;
        throw error;
    });

    return indexesReadyPromise;
}

module.exports = ensurePaymentIndexes;
const prisma = require("../../../config/prisma");

const BaseService = require("../../public/base.service");
const zoneValidationService = require("./zoneValidation.service");
const zoneBuilderService = require("./zoneBuilder.service");

class OrganizerZoneService extends BaseService {
    validateOrganizer(organizerId) {
        if (!organizerId) {
            this.throwError("Không xác định được tài khoản Ban tổ chức", 401);
        }
    }

    validateId(id, message) {
        if (!zoneValidationService.isValidId(id)) {
            this.throwError(message);
        }
    }

    async findOwnedSeatMap({
        seatMapId,
        organizerId,
        db = prisma,
        allowArchived = false,
    }) {
        this.validateOrganizer(organizerId);
        this.validateId(seatMapId, "ID sơ đồ ghế không hợp lệ");

        const seatMap = await db.seatMap.findFirst({
            where: { id: seatMapId, organizerId },
            select: { id: true, status: true },
        });

        if (!seatMap) {
            this.throwError("Không tìm thấy sơ đồ ghế", 404);
        }

        if (!allowArchived && seatMap.status === "ARCHIVED") {
            this.throwError("Sơ đồ ghế đã lưu trữ, không thể chỉnh sửa");
        }

        return seatMap;
    }

    async getZones({ seatMapId, organizerId }) {
        await this.findOwnedSeatMap({
            seatMapId,
            organizerId,
            allowArchived: true,
        });

        return prisma.zone.findMany({
            where: { seatMapId },
            orderBy: [{ zIndex: "asc" }, { createdAt: "asc" }],
            include: {
                seats: { orderBy: { order: "asc" } },
                _count: { select: { seats: true } },
            },
        });
    }

    async getZoneDetail({ zoneId, organizerId }) {
        this.validateOrganizer(organizerId);
        this.validateId(zoneId, "ID khu vực không hợp lệ");

        const zone = await prisma.zone.findFirst({
            where: {
                id: zoneId,
                seatMap: { organizerId },
            },
            include: {
                seats: { orderBy: { order: "asc" } },
                seatMap: { select: { id: true, name: true } },
            },
        });

        if (!zone) {
            this.throwError("Không tìm thấy khu vực", 404);
        }

        return zone;
    }

    async createZone({ seatMapId, organizerId, zone }) {
        await this.findOwnedSeatMap({ seatMapId, organizerId });
        const existingZones = await prisma.zone.findMany({
            where: { seatMapId },
            select: { name: true, code: true },
        });
        // Mã phải duy nhất trong sơ đồ: giữ mã hợp lệ chưa trùng,
        // thiếu/trùng thì cấp lại theo tên (VD GALAXY -> galaxy2).
        const normalizedZone = zoneValidationService.ensureUniqueZoneCodes([
            ...existingZones,
            zoneValidationService.normalizeZone(zone),
        ]).at(-1);

        try {
            return await prisma.$transaction(async (tx) => {
                const createdZone = await this.createZoneForSeatMap({
                    tx,
                    seatMapId,
                    zone: normalizedZone,
                    zoneIndex: normalizedZone.zIndex,
                });

                await this.syncTicketTypeForZone(tx, seatMapId, createdZone);

                return tx.zone.findUnique({
                    where: { id: createdZone.id },
                    include: { seats: { orderBy: { order: "asc" } } },
                });
            });
        } catch (error) {
            this.handlePrismaError(error);
        }
    }

    async updateZone({ zoneId, organizerId, zone }) {
        this.validateOrganizer(organizerId);
        this.validateId(zoneId, "ID khu vực không hợp lệ");

        const currentZone = await prisma.zone.findFirst({
            where: {
                id: zoneId,
                seatMap: { organizerId },
            },
            include: {
                seatMap: { select: { status: true } },
                seats: {
                    orderBy: { order: "asc" },
                    include: {
                        _count: { select: { tickets: true } },
                    },
                },
                ticketTypes: {
                    include: {
                        _count: {
                            select: { tickets: true, orderItems: true },
                        },
                    },
                },
            },
        });

        if (!currentZone) {
            this.throwError("Không tìm thấy khu vực", 404);
        }

        if (currentZone.seatMap.status === "ARCHIVED") {
            this.throwError("Sơ đồ ghế đã lưu trữ, không thể chỉnh sửa");
        }

        const siblingZones = await prisma.zone.findMany({
            where: { seatMapId: currentZone.seatMapId, id: { not: currentZone.id } },
            select: { name: true, code: true },
        });
        const normalizedZone = zoneValidationService.ensureUniqueZoneCodes([
            ...siblingZones,
            zoneValidationService.normalizeZone({
                ...currentZone,
                ...zone,
                seats: zone?.seats === undefined ? currentZone.seats : zone.seats,
            }),
        ]).at(-1);
        const desiredSeats = zoneBuilderService.buildSeats(normalizedZone);
        const currentSeats = currentZone.seats.map((seat) => ({
            rowLabel: seat.rowLabel,
            seatNumber: seat.seatNumber,
            type: seat.type,
            status: seat.status,
        }));
        const desiredSeatStructure = desiredSeats.map((seat) => ({
            rowLabel: seat.rowLabel,
            seatNumber: seat.seatNumber,
            type: seat.type,
            status: seat.status,
        }));
        const seatsChanged =
            JSON.stringify(currentSeats) !==
            JSON.stringify(desiredSeatStructure);
        const currentSeatLayout = currentZone.seats.map((seat) => ({
            rowLabel: seat.rowLabel,
            seatNumber: seat.seatNumber,
            posX: seat.posX,
            posY: seat.posY,
            order: seat.order,
        }));
        const desiredSeatLayout = desiredSeats.map((seat) => ({
            rowLabel: seat.rowLabel,
            seatNumber: seat.seatNumber,
            posX: seat.posX,
            posY: seat.posY,
            order: seat.order,
        }));
        const seatLayoutChanged =
            JSON.stringify(currentSeatLayout) !==
            JSON.stringify(desiredSeatLayout);

        if (
            normalizedZone.type === "STAGE" &&
            currentZone.ticketTypes.length > 0
        ) {
            this.throwError(
                "Không thể đổi khu vực đã có loại vé thành khu vực sân khấu",
                409
            );
        }

        for (const ticketType of currentZone.ticketTypes) {
            if (normalizedZone.capacity < ticketType.soldQuantity) {
                this.throwError(
                    `Sức chứa không thể thấp hơn số vé đã bán (${ticketType.soldQuantity})`,
                    409
                );
            }
        }

        if (seatsChanged && currentZone.seats.some((seat) => seat._count.tickets > 0)) {
            this.throwError(
                "Không thể thay đổi danh sách ghế đã phát sinh vé",
                409
            );
        }

        try {
            return await prisma.$transaction(async (tx) => {
                const updatedZone = await tx.zone.update({
                    where: { id: currentZone.id },
                    data: zoneBuilderService.buildZoneData(normalizedZone),
                });

                if (seatsChanged) {
                    await tx.seat.deleteMany({
                        where: { zoneId: currentZone.id },
                    });

                    if (desiredSeats.length > 0) {
                        await tx.seat.createMany({
                            data: desiredSeats.map((seat) => ({
                                zoneId: currentZone.id,
                                rowLabel: seat.rowLabel,
                                seatNumber: seat.seatNumber,
                                type: seat.type,
                                status: seat.status,
                                posX: seat.posX,
                                posY: seat.posY,
                                order: seat.order,
                            })),
                        });
                    }
                } else if (seatLayoutChanged) {
                    const desiredByKey = new Map(
                        desiredSeats.map((seat) => [
                            `${seat.rowLabel}|${seat.seatNumber}`,
                            seat,
                        ])
                    );

                    for (const seat of currentZone.seats) {
                        const desired = desiredByKey.get(
                            `${seat.rowLabel}|${seat.seatNumber}`
                        );

                        if (
                            seat.posX !== desired.posX ||
                            seat.posY !== desired.posY ||
                            seat.order !== desired.order
                        ) {
                            await tx.seat.update({
                                where: { id: seat.id },
                                data: {
                                    posX: desired.posX,
                                    posY: desired.posY,
                                    order: desired.order,
                                },
                            });
                        }
                    }
                }

                await this.syncTicketTypeForZone(
                    tx,
                    currentZone.seatMapId,
                    updatedZone
                );

                return tx.zone.findUnique({
                    where: { id: currentZone.id },
                    include: { seats: { orderBy: { order: "asc" } } },
                });
            });
        } catch (error) {
            this.handlePrismaError(error);
        }
    }

    async deleteZone({ zoneId, organizerId }) {
        this.validateOrganizer(organizerId);
        this.validateId(zoneId, "ID khu vực không hợp lệ");

        const zone = await prisma.zone.findFirst({
            where: {
                id: zoneId,
                seatMap: { organizerId },
            },
            include: {
                seatMap: { select: { status: true } },
                seats: {
                    include: {
                        _count: { select: { tickets: true } },
                    },
                },
                ticketTypes: {
                    include: {
                        _count: {
                            select: { tickets: true, orderItems: true },
                        },
                    },
                },
            },
        });

        if (!zone) {
            this.throwError("Không tìm thấy khu vực", 404);
        }

        if (zone.seatMap.status === "ARCHIVED") {
            this.throwError("Sơ đồ ghế đã lưu trữ, không thể chỉnh sửa");
        }

        if (zone.seats.some((seat) => seat._count.tickets > 0)) {
            this.throwError(
                "Không thể xóa khu vực đã có vé gắn với ghế",
                409
            );
        }

        if (
            zone.ticketTypes.some(
                (ticketType) =>
                    ticketType.soldQuantity > 0 ||
                    ticketType._count.tickets > 0 ||
                    ticketType._count.orderItems > 0
            )
        ) {
            this.throwError(
                "Không thể xóa khu vực đã có vé hoặc đơn hàng",
                409
            );
        }

        await prisma.$transaction(async (tx) => {
            await tx.ticketType.deleteMany({
                where: { zoneId: zone.id },
            });
            await tx.zone.delete({ where: { id: zone.id } });
        });

        return { message: "Xóa khu vực thành công" };
    }

    async createZoneForSeatMap({ tx, seatMapId, zone, zoneIndex = 0 }) {
        const normalizedZone = zoneValidationService.normalizeZone(zone);

        return zoneBuilderService.createZoneWithSeats(
            tx,
            seatMapId,
            normalizedZone,
            zoneIndex
        );
    }

    async createZonesForSeatMap({ tx, seatMapId, zones }) {
        const normalizedZones = zoneValidationService.normalizeZones(zones);
        const createdZones = [];

        for (let index = 0; index < normalizedZones.length; index += 1) {
            createdZones.push(
                await this.createZoneForSeatMap({
                    tx,
                    seatMapId,
                    zone: normalizedZones[index],
                    zoneIndex: index,
                })
            );
        }

        return createdZones;
    }

    /**
     * Thay thế toàn bộ zone của sơ đồ.
     */
    async replaceZonesForSeatMap({ tx, seatMapId, zones }) {
        const normalizedZones = zoneValidationService.normalizeZones(zones);
        const existingZones = await tx.zone.findMany({
            where: { seatMapId },
            include: {
                seats: {
                    orderBy: [{ order: "asc" }],
                    include: {
                        _count: { select: { tickets: true } },
                    },
                },
                ticketTypes: {
                    include: {
                        _count: {
                            select: { tickets: true, orderItems: true },
                        },
                    },
                },
            },
        });

        const hasSoldActivity = existingZones.some(
            (zone) =>
                zone.ticketTypes.some(
                    (ticketType) =>
                        ticketType.soldQuantity > 0 ||
                        ticketType._count.tickets > 0 ||
                        ticketType._count.orderItems > 0
                ) ||
                zone.seats.some((seat) => seat._count.tickets > 0)
        );

        // seatAllocation chỉ có seatId dạng ObjectId (không có relation `seat`),
        // nên lọc theo danh sách seatId của các zone hiện có.
        const existingSeatIds = existingZones.flatMap((zone) =>
            zone.seats.map((seat) => seat.id)
        );

        const hasHolds = existingSeatIds.length
            ? await tx.seatAllocation.count({
                  where: { seatId: { in: existingSeatIds } },
              })
            : 0;

        // Trường hợp chưa có vé / giữ chỗ: giữ nguyên luồng tạo lại sạch.
        if (!hasSoldActivity && hasHolds === 0) {
            await tx.ticketType.deleteMany({
                where: { zone: { seatMapId } },
            });
            await tx.seat.deleteMany({ where: { zone: { seatMapId } } });
            await tx.zone.deleteMany({ where: { seatMapId } });

            const createdZones = await this.createZonesForSeatMap({
                tx,
                seatMapId,
                zones: normalizedZones,
            });

            await this.syncEventTicketTypes(tx, { seatMapId });

            return createdZones;
        }

        // Đã có vé / giữ chỗ: cập nhật tại chỗ, bảo vệ ghế đã bán/giữ.
        const protectedKeysByZone = new Map();

        for (const zone of existingZones) {
            const protectedKeys = new Set();

            zone.seats.forEach((seat) => {
                if (seat._count.tickets > 0) {
                    protectedKeys.add(`${seat.rowLabel}|${seat.seatNumber}`);
                }
            });
            protectedKeysByZone.set(zone.id, protectedKeys);
        }

        const allocations = await tx.seatAllocation.findMany({
            where: {
                seatId: { in: existingSeatIds },
            },
            select: { seatId: true },
        });

        const seatById = new Map(
            existingZones
                .flatMap((zone) => zone.seats)
                .map((seat) => [seat.id, seat])
        );

        allocations.forEach((item) => {
            const seat = seatById.get(item.seatId);

            if (!seat) return;
            const key = `${seat.rowLabel}|${seat.seatNumber}`;
            const keys = protectedKeysByZone.get(seat.zoneId);

            if (keys) keys.add(key);
        });

        const usedZoneIds = new Set();
        const resultZones = [];
        const pendingSeatUpdates = [];
        const pendingSeatCreates = [];

        for (let index = 0; index < normalizedZones.length; index += 1) {
            const desired = normalizedZones[index];
            // Tên hiển thị được phép trùng (VD nhiều zone "GALAXY")
            // nên khớp theo `code` duy nhất trước; chỉ fallback theo
            // tên cho zone cũ chưa có mã.
            const normalizeKey = (value) =>
                String(value || "").trim().toLowerCase();
            const matched =
                (desired.code &&
                    existingZones.find(
                        (zone) =>
                            !usedZoneIds.has(zone.id) &&
                            normalizeKey(zone.code) ===
                                normalizeKey(desired.code)
                    )) ||
                existingZones.find(
                    (zone) =>
                        !usedZoneIds.has(zone.id) &&
                        !normalizeKey(zone.code) &&
                        normalizeKey(zone.name) === normalizeKey(desired.name)
                );

            const desiredSeats = zoneBuilderService.buildSeats(desired, index);
            const protectedKeys = matched
                ? protectedKeysByZone.get(matched.id)
                : new Set();
            const desiredKeys = new Set(
                desiredSeats.map(
                    (seat) => `${seat.rowLabel}|${seat.seatNumber}`
                )
            );

            for (const key of protectedKeys) {
                if (!desiredKeys.has(key)) {
                    this.throwError(
                        `Không thể xoá ghế ${key} vì đã có vé hoặc đang được giữ chỗ`,
                        409
                    );
                }
            }

            // Giữ lại Seat.type / Seat.status / id của ghế đã tồn tại
            // (đặc biệt là VIP / WHEELCHAIR và ghế đã bán).
            const existingByKey = new Map(
                (matched?.seats || []).map((seat) => [
                    `${seat.rowLabel}|${seat.seatNumber}`,
                    seat,
                ])
            );

            const seatRows = desiredSeats.map((seat) => {
                const key = `${seat.rowLabel}|${seat.seatNumber}`;
                const kept = existingByKey.get(key);
                const isProtected = protectedKeys.has(key);

                return {
                    ...(kept && (isProtected || kept.type !== "STANDARD")
                        ? { id: kept.id }
                        : {}),
                    rowLabel: seat.rowLabel,
                    seatNumber: seat.seatNumber,
                    type: kept?.type || seat.type,
                    status: kept?.status || seat.status,
                    posX: seat.posX,
                    posY: seat.posY,
                    order: seat.order,
                };
            });

            const zoneData = {
                ...zoneBuilderService.buildZoneData(desired),
                // Không hạ sức chứa thấp hơn số vé đã bán.
                capacity: matched
                    ? Math.max(
                          desired.capacity,
                          matched.ticketTypes.reduce(
                              (sum, t) => sum + t.soldQuantity,
                              0
                          )
                      )
                    : desired.capacity,
            };

            if (matched) {
                usedZoneIds.add(matched.id);

                await tx.zone.update({
                    where: { id: matched.id },
                    data: zoneData,
                });

                const deletable = (matched.seats || []).filter(
                    (seat) =>
                        !protectedKeys.has(
                            `${seat.rowLabel}|${seat.seatNumber}`
                        )
                );

                if (deletable.length > 0) {
                    await tx.seat.deleteMany({
                        where: {
                            id: { in: deletable.map((seat) => seat.id) },
                        },
                    });
                }

                const updates = [];
                const creates = [];

                for (const row of seatRows) {
                    if (row.id) {
                        updates.push({
                            where: { id: row.id },
                            data: {
                                type: row.type,
                                status: row.status,
                                posX: row.posX,
                                posY: row.posY,
                                order: row.order,
                            },
                        });
                    } else {
                        creates.push({
                            zoneId: matched.id,
                            rowLabel: row.rowLabel,
                            seatNumber: row.seatNumber,
                            type: row.type,
                            status: row.status,
                            posX: row.posX,
                            posY: row.posY,
                            order: row.order,
                        });
                    }
                }

                if (updates.length > 0) {
                    pendingSeatUpdates.push(...updates);
                }
                if (creates.length > 0) {
                    pendingSeatCreates.push(...creates);
                }

                resultZones.push(
                    await tx.zone.findUnique({ where: { id: matched.id } })
                );
            } else {
                const desiredSeats = zoneBuilderService.buildSeats(
                    desired,
                    index
                );
                const created = await tx.zone.create({
                    data: {
                        seatMapId,
                        ...zoneBuilderService.buildZoneData(desired),
                    },
                });

                if (desiredSeats.length > 0) {
                    await tx.seat.createMany({
                        data: desiredSeats.map((seat) => ({
                            ...seat,
                            zoneId: created.id,
                        })),
                    });
                }

                resultZones.push(created);
            }
        }

        if (pendingSeatUpdates.length > 0) {
            await Promise.all(
                pendingSeatUpdates.map((item) => tx.seat.update(item))
            );
        }
        if (pendingSeatCreates.length > 0) {
            await tx.seat.createMany({ data: pendingSeatCreates });
        }

        const obsoleteZones = existingZones.filter(
            (zone) => !usedZoneIds.has(zone.id)
        );

        for (const zone of obsoleteZones) {
            const hasActivity =
                zone.ticketTypes.some(
                    (ticketType) =>
                        ticketType.soldQuantity > 0 ||
                        ticketType._count.tickets > 0 ||
                        ticketType._count.orderItems > 0
                ) || protectedKeysByZone.get(zone.id)?.size > 0;

            if (hasActivity) {
                this.throwError(
                    `Không thể xoá khu vực "${zone.name}" vì đã có vé hoặc đang được giữ chỗ`,
                    409
                );
            }

            await tx.ticketType.deleteMany({ where: { zoneId: zone.id } });
            await tx.zone.delete({ where: { id: zone.id } });
        }

        await this.syncEventTicketTypes(tx, { seatMapId });

        return resultZones;
    }

    async syncEventTicketTypes(tx, { seatMapId }) {
        const event = await tx.event.findFirst({
            where: { seatMapId },
            select: {
                id: true,
                saleStartAt: true,
                saleEndAt: true,
            },
        });

        if (event) {
            await this.syncTicketTypesForEvent(tx, {
                eventId: event.id,
                seatMapId,
                saleStartAt: event.saleStartAt,
                saleEndAt: event.saleEndAt,
            });
        }
    }

    async syncTicketTypesForEvent(
        tx,
        { eventId, seatMapId, saleStartAt, saleEndAt }
    ) {
        const zones = seatMapId
            ? await tx.zone.findMany({
                  where: {
                      seatMapId,
                      type: { not: "STAGE" },
                  },
              })
            : [];
        const existingTicketTypes = await tx.ticketType.findMany({
            where: { eventId },
            include: {
                _count: {
                    select: { tickets: true, orderItems: true },
                },
            },
        });
        // Hạng vé tổng quát (zoneId = null) do syncTicketTiers quản lý, không xóa ở đây.
        const zoneBasedTypes = existingTicketTypes.filter(
            (ticketType) => ticketType.zoneId
        );
        const zoneIds = new Set(zones.map((zone) => zone.id));
        const staleTypes = zoneBasedTypes.filter(
            (ticketType) => !zoneIds.has(ticketType.zoneId)
        );

        if (
            staleTypes.some(
                (ticketType) =>
                    ticketType.soldQuantity > 0 ||
                    ticketType._count.tickets > 0 ||
                    ticketType._count.orderItems > 0
            )
        ) {
            this.throwError(
                "Không thể đổi sơ đồ vì loại vé đã có đơn hàng hoặc vé",
                409
            );
        }

        if (staleTypes.length > 0) {
            await tx.ticketType.deleteMany({
                where: {
                    id: { in: staleTypes.map((ticketType) => ticketType.id) },
                },
            });
        }

        const sessions = await tx.eventSession.findMany({
            where: { eventId },
        });
        const updates = [];
        const creates = [];
        const eventTypeIds = new Map();
        const existingByZone = new Map();
        for (const ticketType of existingTicketTypes) {
            if (!existingByZone.has(ticketType.zoneId)) {
                existingByZone.set(ticketType.zoneId, new Map());
            }
            const bySession = existingByZone.get(ticketType.zoneId);
            const sessionId = ticketType.sessionId || null;
            if (!bySession.has(sessionId)) bySession.set(sessionId, ticketType);
        }
        const sessionIds = [null, ...sessions.map((session) => session.id)];

        for (const zone of zones) {
            const data = {
                name: zone.name,
                price: zone.price,
                capacity: zone.capacity,
                saleStartAt: saleStartAt ?? null,
                saleEndAt: saleEndAt ?? null,
            };
            const ids = [];
            const bySession = existingByZone.get(zone.id);
            for (const sessionId of sessionIds) {
                const existing = bySession?.get(sessionId);

                if (existing) {
                    if (zone.capacity < existing.soldQuantity) {
                        this.throwError(
                            `Sức chứa khu vực "${zone.name}" thấp hơn số vé đã bán`,
                            409
                        );
                    }
                    ids.push(existing.id);
                    if (!sessionId) eventTypeIds.set(zone.id, existing.id);
                } else {
                    creates.push({
                        eventId,
                        zoneId: zone.id,
                        ...(sessionId ? { sessionId } : {}),
                        ...data,
                    });
                }
            }
            if (ids.length > 0) updates.push({ ids, data });
        }

        for (const { ids, data } of updates) {
            await tx.ticketType.updateMany({
                where: { id: { in: ids } },
                data,
            });
        }
        if (creates.length > 0) {
            await tx.ticketType.createMany({ data: creates });
        }

        if (zones.length === 0) return [];
        const syncedTypes = await tx.ticketType.findMany({ where: { eventId } });
        return zones.map((zone) => {
            const ticketType = syncedTypes.find((ticketType) =>
                eventTypeIds.has(zone.id)
                    ? ticketType.id === eventTypeIds.get(zone.id)
                    : ticketType.zoneId === zone.id && !ticketType.sessionId
            );
            if (!ticketType) {
                this.throwError("Không thể đồng bộ loại vé cho khu vực", 500);
            }
            return ticketType;
        });
    }

    async syncTicketTypeForZone(tx, seatMapId, zone) {
        const event = await tx.event.findFirst({
            where: {
                seatMapId,
            },
            select: {
                id: true,
                saleStartAt: true,
                saleEndAt: true,
            },
        });

        if (!event) return null;

        if (zone.type === "STAGE") {
            return null;
        }

        const ticketTypes = await tx.ticketType.findMany({
            where: { eventId: event.id, zoneId: zone.id },
        });
        const existing = ticketTypes.find(
            (ticketType) => !ticketType.sessionId
        );

        const data = {
            name: zone.name,
            price: zone.price,
            capacity: zone.capacity,
            saleStartAt: event.saleStartAt,
            saleEndAt: event.saleEndAt,
        };

        let eventTicketType;
        if (existing) {
            if (zone.capacity < existing.soldQuantity) {
                this.throwError(
                    `Sức chứa khu vực "${zone.name}" thấp hơn số vé đã bán`,
                    409
                );
            }

            eventTicketType = await tx.ticketType.update({
                where: { id: existing.id },
                data,
            });
        } else {
            eventTicketType = await tx.ticketType.create({
                data: {
                    eventId: event.id,
                    zoneId: zone.id,
                    ...data,
                },
            });
        }

        const sessions = await tx.eventSession.findMany({
            where: { eventId: event.id },
        });
        for (const session of sessions) {
            const existingSessionType = ticketTypes.find(
                (ticketType) => ticketType.sessionId === session.id
            );
            if (existingSessionType) {
                if (zone.capacity < existingSessionType.soldQuantity) {
                    this.throwError(
                        `Sức chứa khu vực "${zone.name}" thấp hơn số vé đã bán`,
                        409
                    );
                }
                await tx.ticketType.update({
                    where: { id: existingSessionType.id },
                    data,
                });
            } else {
                await tx.ticketType.create({
                    data: {
                        eventId: event.id,
                        sessionId: session.id,
                        zoneId: zone.id,
                        ...data,
                    },
                });
            }
        }

        return eventTicketType;
    }

    handlePrismaError(error) {
        if (error.code === "P2002") {
            this.throwError("Thông tin khu vực hoặc ghế bị trùng.", 409);
        }

        throw error;
    }
}

module.exports = new OrganizerZoneService();
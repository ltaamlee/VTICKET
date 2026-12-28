const { roundVnd } = require("../utils/money");

async function getPlatformFeeRate(prismaClient) {
    const prisma = prismaClient || require("../config/prisma");

    const setting = await prisma.systemSetting.findUnique({
        where: { key: "payment" },
        select: { value: true },
    });

    const rate = Number(setting?.value?.platformFeeRate);

    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
        throw new Error("Invalid platformFeeRate in system settings");
    }

    return rate;
}

function calcPlatformFee(amount, feeRate) {
    const gross = Math.max(0, roundVnd(amount));
    const rate = Number(feeRate);

    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
        throw new Error("Invalid platform fee rate");
    }

    return roundVnd(gross * rate / 100);
}

function splitAmount(amount, feeRate) {
    const gross = Math.max(0, roundVnd(amount));
    const platformFee = calcPlatformFee(gross, feeRate);

    return {
        gross,
        platformFee,
        netAmount: gross - platformFee,
    };
}

module.exports = {
    getPlatformFeeRate,
    calcPlatformFee,
    splitAmount,
};
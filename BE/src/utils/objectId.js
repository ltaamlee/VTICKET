const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function isObjectId(value) {
    return typeof value === "string" && OBJECT_ID_PATTERN.test(value);
}

function createAssertId(ErrorClass) {
    return function assertObjectId(value, label = "ID") {
        if (!isObjectId(value)) {
            throw new ErrorClass(`${label} không hợp lệ`);
        }
        return value;
    };
}

module.exports = { isObjectId, createAssertId, OBJECT_ID_PATTERN };

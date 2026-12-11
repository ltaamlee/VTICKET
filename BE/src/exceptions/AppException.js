class AppException extends Error {
  /**
   * @param {string} message - Thông điệp hiển thị cho người dùng
   * @param {number} statusCode - HTTP status code
   * @param {string} [code] - Mã lỗi nội bộ, giúp tầng trên xử lý theo
   *                          tình huống cụ thể (ví dụ hoàn tiền khi IPN đến
   *                          muộn và vé đã có người khác mua).
   */
  constructor(message, statusCode = 500, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppException;

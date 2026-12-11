const AppException = require('./AppException');

class ConflictException extends AppException {
  /**
   * @param {string} [message] - Thông điệp hiển thị cho người dùng
   * @param {string} [code] - Mã lỗi nội bộ để tầng trên xử lý theo tình huống
   */
  constructor(message = 'Dữ liệu đã tồn tại hoặc xảy ra xung đột', code = null) {
    super(message, 409, code);
  }
}

module.exports = ConflictException;

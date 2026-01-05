class Validators {
  
  static isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static isValidPhone(phone) {
    const phoneRegex = /^[0-9]{10}$/;
    return phoneRegex.test(phone);
  }

  static isValidPassword(password) {
    // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
    return password.length >= 8 &&
           /[A-Z]/.test(password) &&
           /[a-z]/.test(password) &&
           /[0-9]/.test(password);
  }

  static sanitizeInput(input) {
    if (typeof input !== 'string') return input;
    return input.trim().replace(/[<>]/g, '');
  }

  static isValidDate(dateString) {
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date);
  }

  static isValidEnrollmentStatus(status) {
    const validStatuses = ['pending', 'contacted', 'in_process', 'payment_pending', 'confirmed', 'rejected'];
    return validStatuses.includes(status);
  }

  static isValidRole(role) {
    const validRoles = ['admin', 'sales', 'mentor', 'student'];
    return validRoles.includes(role);
  }
}

module.exports = Validators;
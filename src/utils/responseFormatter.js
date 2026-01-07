/**
 * Standardized API Response Formatter
 * Ensures consistent response structure across all endpoints
 */

class ResponseFormatter {
  /**
   * Success response
   */
  static success(data, message = 'Success', statusCode = 200) {
    return {
      success: true,
      message,
      data,
      statusCode
    };
  }

  /**
   * Error response
   */
  static error(message, statusCode = 500, errors = null, requestId = null) {
    const response = {
      success: false,
      message,
      statusCode
    };

    if (requestId) {
      response.requestId = requestId;
    }

    if (errors) {
      response.errors = errors;
    }

    return response;
  }

  /**
   * Paginated response
   */
  static paginated(data, pagination, message = 'Success') {
    return {
      success: true,
      message,
      data,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: pagination.total,
        totalPages: pagination.totalPages,
        hasNextPage: pagination.hasNextPage,
        hasPrevPage: pagination.hasPrevPage
      }
    };
  }

  /**
   * Created response (201)
   */
  static created(data, message = 'Resource created successfully') {
    return this.success(data, message, 201);
  }

  /**
   * No content response (204)
   */
  static noContent() {
    return null; // Express will send 204 automatically
  }

  /**
   * Not found response
   */
  static notFound(resource = 'Resource', requestId = null) {
    return this.error(`${resource} not found`, 404, null, requestId);
  }

  /**
   * Unauthorized response
   */
  static unauthorized(message = 'Authentication required', requestId = null) {
    return this.error(message, 401, null, requestId);
  }

  /**
   * Forbidden response
   */
  static forbidden(message = 'Access denied. Insufficient permissions.', requestId = null) {
    return this.error(message, 403, null, requestId);
  }

  /**
   * Validation error response
   */
  static validationError(errors, requestId = null) {
    return this.error('Validation failed', 400, errors, requestId);
  }
}

module.exports = ResponseFormatter;


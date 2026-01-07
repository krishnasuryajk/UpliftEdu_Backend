const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');
const env = require('./env');
const logger = require('./logger');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'UpliftEdu Backend API',
      version: '1.0.0',
      description: 'Education Management System Backend API Documentation',
      contact: {
        name: 'API Support',
        email: 'support@upliftedu.com'
      },
      license: {
        name: 'ISC',
        url: 'https://opensource.org/licenses/ISC'
      }
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: 'Development server'
      },
      {
        url: 'https://api.upliftedu.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string',
              example: 'Error message'
            },
            requestId: {
              type: 'string',
              example: '550e8400-e29b-41d4-a716-446655440000'
            }
          }
        },
        ValidationError: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string',
              example: 'Validation failed'
            },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: {
                    type: 'string',
                    example: 'email'
                  },
                  message: {
                    type: 'string',
                    example: 'Invalid email format'
                  },
                  value: {
                    type: 'string',
                    example: 'invalid-email'
                  }
                }
              }
            }
          }
        },
        User: {
          type: 'object',
          properties: {
            userId: {
              type: 'integer',
              example: 1
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com'
            },
            role: {
              type: 'string',
              enum: ['admin', 'sales', 'mentor', 'student'],
              example: 'student'
            },
            profile: {
              type: 'object',
              description: 'Profile data based on role'
            }
          }
        },
        LoginResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string',
              example: 'Login successful'
            },
            data: {
              type: 'object',
              properties: {
                accessToken: {
                  type: 'string',
                  example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
                },
                refreshToken: {
                  type: 'string',
                  example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
                },
                user: {
                  $ref: '#/components/schemas/User'
                }
              }
            }
          }
        },
        Chapter: {
          type: 'object',
          properties: {
            chapter_id: {
              type: 'integer',
              example: 1
            },
            course_id: {
              type: 'integer',
              example: 1
            },
            chapter_number: {
              type: 'integer',
              example: 1,
              description: 'Chapter number within the course (unique per course)'
            },
            chapter_title: {
              type: 'string',
              example: 'Introduction to Web Development',
              minLength: 3,
              maxLength: 255
            },
            description: {
              type: 'string',
              example: 'Overview of web technologies, HTML basics, CSS fundamentals',
              maxLength: 2000
            },
            duration_hours: {
              type: 'number',
              format: 'float',
              example: 2.5,
              description: 'Estimated duration in hours'
            },
            order_sequence: {
              type: 'integer',
              example: 1,
              description: 'Display order of chapters (unique per course)'
            },
            is_active: {
              type: 'boolean',
              example: true
            },
            course_name: {
              type: 'string',
              example: 'Full Stack Development'
            },
            course_code: {
              type: 'string',
              example: 'FSD001'
            },
            created_at: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-06T00:00:00.000Z'
            },
            updated_at: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-06T00:00:00.000Z'
            }
          }
        },
        CreateChapterRequest: {
          type: 'object',
          required: ['chapter_number', 'chapter_title'],
          properties: {
            chapter_number: {
              type: 'integer',
              minimum: 1,
              example: 1,
              description: 'Chapter number (must be unique per course)'
            },
            chapter_title: {
              type: 'string',
              minLength: 3,
              maxLength: 255,
              example: 'Introduction to Web Development'
            },
            description: {
              type: 'string',
              maxLength: 2000,
              example: 'Overview of web technologies, HTML basics, CSS fundamentals'
            },
            duration_hours: {
              type: 'number',
              format: 'float',
              minimum: 0,
              example: 2.5
            },
            order_sequence: {
              type: 'integer',
              minimum: 0,
              example: 1,
              description: 'Display order (defaults to chapter_number if not provided)'
            }
          }
        },
        UpdateChapterRequest: {
          type: 'object',
          properties: {
            chapter_number: {
              type: 'integer',
              minimum: 1,
              example: 1
            },
            chapter_title: {
              type: 'string',
              minLength: 3,
              maxLength: 255,
              example: 'Updated Chapter Title'
            },
            description: {
              type: 'string',
              maxLength: 2000,
              example: 'Updated description'
            },
            duration_hours: {
              type: 'number',
              format: 'float',
              minimum: 0,
              example: 3.0
            },
            order_sequence: {
              type: 'integer',
              minimum: 0,
              example: 1
            },
            is_active: {
              type: 'boolean',
              example: true
            }
          }
        },
        ReorderChaptersRequest: {
          type: 'object',
          required: ['chapters'],
          properties: {
            chapters: {
              type: 'array',
              minItems: 1,
              items: {
                type: 'object',
                required: ['chapter_id', 'order_sequence'],
                properties: {
                  chapter_id: {
                    type: 'integer',
                    minimum: 1,
                    example: 1
                  },
                  order_sequence: {
                    type: 'integer',
                    minimum: 0,
                    example: 1
                  }
                }
              }
            }
          }
        },
        ChapterListResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object',
              properties: {
                course: {
                  type: 'object',
                  properties: {
                    course_id: {
                      type: 'integer',
                      example: 1
                    },
                    course_name: {
                      type: 'string',
                      example: 'Full Stack Development'
                    },
                    course_code: {
                      type: 'string',
                      example: 'FSD001'
                    }
                  }
                },
                chapters: {
                  type: 'array',
                  items: {
                    $ref: '#/components/schemas/Chapter'
                  }
                },
                total_chapters: {
                  type: 'integer',
                  example: 5
                }
              }
            }
          }
        },
        Notification: {
          type: 'object',
          properties: {
            notification_id: {
              type: 'integer',
              example: 1
            },
            user_id: {
              type: 'integer',
              example: 1
            },
            title: {
              type: 'string',
              example: 'New Class Session Scheduled'
            },
            message: {
              type: 'string',
              example: 'A new class "JavaScript Basics" has been scheduled for 2024-01-20 at 10:00:00'
            },
            type: {
              type: 'string',
              enum: ['info', 'warning', 'success', 'error', 'session_created', 'live_link_posted'],
              example: 'session_created'
            },
            entity_type: {
              type: 'string',
              example: 'class_session'
            },
            entity_id: {
              type: 'integer',
              example: 1
            },
            is_read: {
              type: 'boolean',
              example: false
            },
            read_at: {
              type: 'string',
              format: 'date-time',
              nullable: true
            },
            created_at: {
              type: 'string',
              format: 'date-time'
            }
          }
        }
      }
    },
    tags: [
      {
        name: 'Authentication',
        description: 'Authentication and authorization endpoints'
      },
      {
        name: 'Public',
        description: 'Public endpoints (no authentication required)'
      },
      {
        name: 'Sales',
        description: 'Sales team endpoints'
      },
      {
        name: 'Admin',
        description: 'Admin endpoints'
      },
      {
        name: 'Student',
        description: 'Student endpoints'
      },
      {
        name: 'Mentor',
        description: 'Mentor endpoints'
      },
      {
        name: 'Common',
        description: 'Common endpoints available to all authenticated users'
      }
    ]
  },
  apis: [
    path.join(__dirname, '../routes/*.js'),
    path.join(__dirname, '../controllers/*.js')
  ]
};

const swaggerSpec = swaggerJsdoc(options);

// Debug: Log what paths were found
if (process.env.NODE_ENV !== 'production') {
  const paths = Object.keys(swaggerSpec.paths || {});
  const adminPaths = paths.filter(p => p.includes('/admin'));
  if (adminPaths.length > 0) {
    logger.info(`Swagger: Found ${adminPaths.length} admin endpoints`);
  } else {
    logger.warn('Swagger: No admin endpoints found in spec');
  }
}

module.exports = swaggerSpec;

